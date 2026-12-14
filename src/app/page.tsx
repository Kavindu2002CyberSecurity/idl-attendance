"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { calculateDistanceMeters } from "@/lib/geofence";

interface EmployeeProfile {
  id: string;
  fullName: string;
  employeeNumber: string;
  department: string;
  isColomboDeliverySales: boolean;
}

interface AttendanceRecord {
  id: string;
  attendanceDate: string;
  inTime: string;
  outTime: string | null;
  inLocationLabel: string | null;
  outLocationLabel: string | null;
  isOutstation: boolean;
  deliveryOfficerName: string | null;
  status: string;
}

const GATE_LAT = Number(process.env.NEXT_PUBLIC_IDL_GATE_LAT || 7.4863);
const GATE_LNG = Number(process.env.NEXT_PUBLIC_IDL_GATE_LNG || 80.3623);
const GATE_RADIUS = Number(process.env.NEXT_PUBLIC_IDL_GATE_RADIUS || 150);

export default function EmployeeAttendanceHome() {
  const router = useRouter();
  const [employee, setEmployee] = useState<EmployeeProfile | null>(null);
  const [todayRecord, setTodayRecord] = useState<AttendanceRecord | null>(null);
  const [todayDate, setTodayDate] = useState("");
  const [nowClock, setNowClock] = useState("");

  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsError, setGpsError] = useState("");
  const [distanceMeters, setDistanceMeters] = useState<number | null>(null);

  const [deliveryOfficerName, setDeliveryOfficerName] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>("");

  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState("");
  const [loadingSession, setLoadingSession] = useState(true);

  const loadSession = useCallback(async () => {
    const res = await fetch("/api/auth/session");
    if (!res.ok) {
      router.replace("/signup");
      return;
    }
    const data = await res.json();
    setEmployee(data.employee);
    setTodayRecord(data.todayRecord);
    setTodayDate(data.today);
    setLoadingSession(false);
  }, [router]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  useEffect(() => {
    const timer = setInterval(() => {
      setNowClock(
        new Date().toLocaleTimeString("en-LK", {
          timeZone: "Asia/Colombo",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!("geolocation" in navigator)) {
      setGpsError("GPS is not supported on this device.");
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setCoords({ lat, lng });
        setGpsError("");
        setDistanceMeters(calculateDistanceMeters(lat, lng, GATE_LAT, GATE_LNG));
      },
      (err) => {
        setGpsError(`Location permission required (${err.message}). Enable GPS to continue.`);
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  if (loadingSession || !employee) {
    return (
      <main className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center">
        Verifying device lock...
      </main>
    );
  }

  const isInsideGate = distanceMeters !== null && distanceMeters <= GATE_RADIUS;
  const isSalesOrColombo =
    employee.department === "Sales" || employee.isColomboDeliverySales;
  const isOutstationMode = !isInsideGate && isSalesOrColombo;
  const canAccessAttendance = coords !== null && (isInsideGate || isSalesOrColombo);

  async function uploadPhotoIfNeeded(): Promise<string> {
    if (!photoFile) return "";
    const fd = new FormData();
    fd.append("file", photoFile);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Photo upload failed.");
    return data.url;
  }

  async function handleCheckIn() {
    if (!coords) return;
    setActionError("");
    setSubmitting(true);

    try {
      let uploadedUrl = "";
      if (isOutstationMode) {
        if (!deliveryOfficerName.trim()) {
          throw new Error("Please enter the Delivery Officer Name.");
        }
        if (!photoFile) {
          throw new Error("Please capture a photo of the Delivery Officer Book.");
        }
        uploadedUrl = await uploadPhotoIfNeeded();
      }

      const res = await fetch("/api/attendance/check-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          latitude: coords.lat,
          longitude: coords.lng,
          deliveryOfficerName,
          deliveryBookPhotoInUrl: uploadedUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Check-in failed.");
      setTodayRecord(data.record);
      setPhotoFile(null);
      setPhotoPreview("");
    } catch (e: unknown) {
      setActionError(e instanceof Error ? e.message : "Error marking IN attendance.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCheckOut() {
    if (!coords) return;
    setActionError("");
    setSubmitting(true);

    try {
      const uploadedUrl = photoFile ? await uploadPhotoIfNeeded() : "";
      const res = await fetch("/api/attendance/check-out", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          latitude: coords.lat,
          longitude: coords.lng,
          deliveryBookPhotoOutUrl: uploadedUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Check-out failed.");
      setTodayRecord(data.record);
    } catch (e: unknown) {
      setActionError(e instanceof Error ? e.message : "Error marking OUT attendance.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              ID Lanka (Pvt) Ltd • Device Locked
            </span>
            <h1 className="text-xl font-bold mt-0.5">{employee.fullName}</h1>
            <p className="text-sm text-slate-400">
              {employee.employeeNumber} • {employee.department}
              {employee.isColomboDeliverySales ? " (Colombo Delivery)" : ""}
            </p>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-400">{todayDate}</div>
            <div className="text-base font-mono font-bold text-slate-100">
              {nowClock || "--:--:--"}
            </div>
          </div>
        </div>

        {gpsError ? (
          <div className="p-3 rounded-xl bg-red-950/70 border border-red-700 text-red-200 text-sm">
            {gpsError}
          </div>
        ) : coords === null ? (
          <div className="p-3 rounded-xl bg-slate-800 text-slate-300 text-sm">
            Acquiring GPS coordinates...
          </div>
        ) : isInsideGate ? (
          <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-700 text-emerald-200 text-sm">
            <strong>Inside IDL Main Gate</strong> ({distanceMeters}m from gate) — Ready to mark attendance.
          </div>
        ) : isSalesOrColombo ? (
          <div className="p-3 rounded-xl bg-blue-950/60 border border-blue-700 text-blue-200 text-sm">
            <strong>Outstation / Colombo Delivery Mode</strong> ({distanceMeters}m from IDL) — Live GPS, Delivery Officer Name & Delivery Book photo required.
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-red-950/80 border border-red-700 text-red-200 text-sm space-y-1">
            <p className="font-bold">Access Restricted — Outside IDL Main Gate</p>
            <p>
              You are currently <strong>{distanceMeters}m</strong> away from the IDL Main Gate. You can only access attendance after entering the IDL Main Gate.
            </p>
          </div>
        )}

        {actionError && (
          <div className="p-3 rounded-xl bg-red-950/80 border border-red-700 text-red-200 text-sm">
            {actionError}
          </div>
        )}

        {canAccessAttendance && (
          <div className="space-y-4">
            {!todayRecord && (
              <>
                {isOutstationMode && (
                  <div className="space-y-3 p-4 rounded-xl bg-slate-800/70 border border-slate-700">
                    <div>
                      <label className="block text-xs font-semibold uppercase text-slate-300 mb-1">
                        Delivery Officer Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Enter Delivery Officer full name"
                        value={deliveryOfficerName}
                        onChange={(e) => setDeliveryOfficerName(e.target.value)}
                        className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase text-slate-300 mb-1">
                        Photo of Delivery Officer Book *
                      </label>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={(e) => {
                          const file = e.target.files?.[0] || null;
                          setPhotoFile(file);
                          if (file) setPhotoPreview(URL.createObjectURL(file));
                        }}
                        className="w-full text-xs text-slate-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-blue-600 file:text-white"
                      />
                      {photoPreview && (
                        <img
                          src={photoPreview}
                          alt="Delivery book preview"
                          className="mt-2 h-32 w-full object-cover rounded-lg border border-slate-700"
                        />
                      )}
                    </div>
                  </div>
                )}

                <button
                  onClick={handleCheckIn}
                  disabled={submitting}
                  className="w-full py-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-bold text-lg text-white shadow-lg transition disabled:opacity-50"
                >
                  {submitting ? "Recording IN..." : "MARK IN ATTENDANCE"}
                </button>
              </>
            )}

            {todayRecord && todayRecord.status === "CHECKED_IN" && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-slate-800 border border-slate-700 text-sm space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-400">IN Time:</span>
                    <span className="font-mono font-bold text-emerald-400">
                      {new Date(todayRecord.inTime).toLocaleTimeString("en-LK", {
                        timeZone: "Asia/Colombo",
                      })}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">IN Location:</span>
                    <span>{todayRecord.inLocationLabel}</span>
                  </div>
                  {todayRecord.deliveryOfficerName && (
                    <div className="flex justify-between">
                      <span className="text-slate-400">Delivery Officer:</span>
                      <span>{todayRecord.deliveryOfficerName}</span>
                    </div>
                  )}
                </div>

                {isOutstationMode && (
                  <div className="p-3 rounded-xl bg-slate-800/70 border border-slate-700">
                    <label className="block text-xs font-semibold uppercase text-slate-300 mb-1">
                      Closing Delivery Officer Book Photo (Optional)
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                      className="w-full text-xs text-slate-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-blue-600 file:text-white"
                    />
                  </div>
                )}

                <button
                  onClick={handleCheckOut}
                  disabled={submitting}
                  className="w-full py-4 rounded-xl bg-rose-600 hover:bg-rose-500 font-bold text-lg text-white shadow-lg transition disabled:opacity-50"
                >
                  {submitting ? "Recording OUT..." : "MARK OUT ATTENDANCE"}
                </button>
              </div>
            )}

            {todayRecord && todayRecord.status === "COMPLETED" && (
              <div className="p-4 rounded-xl bg-emerald-950/50 border border-emerald-700 text-sm space-y-2">
                <p className="font-bold text-emerald-300 text-base">
                  Today&apos;s Attendance Completed
                </p>
                <p className="text-slate-300">
                  IN:{" "}
                  <strong>
                    {new Date(todayRecord.inTime).toLocaleTimeString("en-LK", {
                      timeZone: "Asia/Colombo",
                    })}
                  </strong>{" "}
                  • OUT:{" "}
                  <strong>
                    {todayRecord.outTime
                      ? new Date(todayRecord.outTime).toLocaleTimeString("en-LK", {
                          timeZone: "Asia/Colombo",
                        })
                      : "-"}
                  </strong>
                </p>
                <p className="text-xs text-slate-400">
                  Both IN and OUT entries are locked for {todayDate}.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
