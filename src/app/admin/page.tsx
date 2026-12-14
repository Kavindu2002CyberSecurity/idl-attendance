"use client";

import { useState } from "react";
import { DEPARTMENTS, getSriLankaDateString } from "@/lib/geofence";

interface AdminAttendanceRow {
  id: string;
  attendanceDate: string;
  inTime: string;
  outTime: string | null;
  inLatitude: number;
  inLongitude: number;
  outLatitude: number | null;
  outLongitude: number | null;
  isOutstation: boolean;
  deliveryOfficerName: string | null;
  deliveryBookPhotoInUrl: string | null;
  deliveryBookPhotoOutUrl: string | null;
  status: string;
  employee: {
    id: string;
    employeeNumber: string;
    fullName: string;
    department: string;
    isColomboDeliverySales: boolean;
    phone: string;
  };
}

interface AdminEmployeeRow {
  id: string;
  employeeNumber: string;
  fullName: string;
  department: string;
  isColomboDeliverySales: boolean;
  phone: string;
  email: string;
  isActive: boolean;
  deviceFingerprint: string | null;
}

export default function AdminDashboardPage() {
  const [passcode, setPasscode] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [date, setDate] = useState(getSriLankaDateString());
  const [department, setDepartment] = useState("ALL");
  const [records, setRecords] = useState<AdminAttendanceRow[]>([]);
  const [employees, setEmployees] = useState<AdminEmployeeRow[]>([]);
  const [error, setError] = useState("");

  async function fetchAdminData(selectedDate = date, selectedDept = department) {
    setError("");
    const res = await fetch(
      `/api/admin?date=${selectedDate}&department=${encodeURIComponent(selectedDept)}`,
      { headers: { "x-admin-passcode": passcode } }
    );
    if (!res.ok) {
      setError("Invalid HR / Supervisor Passcode.");
      return;
    }
    const data = await res.json();
    setRecords(data.records);
    setEmployees(data.employees);
    setUnlocked(true);
  }

  async function unbindDevice(employeeId: string) {
    await fetch("/api/admin", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-admin-passcode": passcode,
      },
      body: JSON.stringify({ action: "UNBIND_DEVICE", employeeId }),
    });
    fetchAdminData();
  }

  function exportCsv() {
    const header = [
      "Date",
      "Employee Number",
      "Full Name",
      "Department",
      "Colombo Delivery",
      "IN Time",
      "OUT Time",
      "Outstation",
      "Delivery Officer",
      "IN GPS",
      "OUT GPS",
    ];
    const rows = records.map((r) => [
      r.attendanceDate,
      r.employee.employeeNumber,
      `"${r.employee.fullName}"`,
      r.employee.department,
      r.employee.isColomboDeliverySales ? "Yes" : "No",
      new Date(r.inTime).toLocaleTimeString("en-LK", { timeZone: "Asia/Colombo" }),
      r.outTime
        ? new Date(r.outTime).toLocaleTimeString("en-LK", { timeZone: "Asia/Colombo" })
        : "",
      r.isOutstation ? "Yes" : "No",
      `"${r.deliveryOfficerName || ""}"`,
      `${r.inLatitude},${r.inLongitude}`,
      r.outLatitude ? `${r.outLatitude},${r.outLongitude}` : "",
    ]);

    const csv = [header.join(","), ...rows.map((row) => row.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `IDL-Attendance-${date}.csv`;
    a.click();
  }

  if (!unlocked) {
    return (
      <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchAdminData();
          }}
          className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4"
        >
          <h1 className="text-xl font-bold">IDL HR & Supervisor Portal</h1>
          {error && <p className="text-sm text-red-400">{error}</p>}
          <input
            type="password"
            placeholder="Enter Admin Passcode"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2.5 text-sm"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-emerald-600 font-semibold"
          >
            Unlock Dashboard
          </button>
        </form>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-6 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold">ID Lanka Attendance & Field Tracking</h1>
          <p className="text-sm text-slate-400">
            Daily gate logs, outstation Sales routes, Delivery Officer books & device locks
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <input
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              fetchAdminData(e.target.value, department);
            }}
            className="rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-sm"
          />
          <select
            value={department}
            onChange={(e) => {
              setDepartment(e.target.value);
              fetchAdminData(date, e.target.value);
            }}
            className="rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-sm"
          >
            <option value="ALL">All Departments</option>
            <option value="COLOMBO_DELIVERY">Colombo Delivery Sales</option>
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <button
            onClick={exportCsv}
            className="px-4 py-2 rounded-lg bg-emerald-600 text-sm font-semibold"
          >
            Export CSV
          </button>
        </div>
      </div>

      <div className="overflow-x-auto bg-slate-900 border border-slate-800 rounded-xl">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-800 text-slate-300">
            <tr>
              <th className="p-3">Emp ID</th>
              <th className="p-3">Name</th>
              <th className="p-3">Department</th>
              <th className="p-3">IN / OUT</th>
              <th className="p-3">Location / GPS</th>
              <th className="p-3">Delivery Officer</th>
              <th className="p-3">Book Photo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {records.map((r) => (
              <tr key={r.id}>
                <td className="p-3 font-mono">{r.employee.employeeNumber}</td>
                <td className="p-3">{r.employee.fullName}</td>
                <td className="p-3">
                  {r.employee.department}
                  {r.employee.isColomboDeliverySales && (
                    <span className="ml-2 text-xs px-2 py-0.5 rounded bg-blue-900 text-blue-200">
                      Colombo Delivery
                    </span>
                  )}
                </td>
                <td className="p-3 font-mono">
                  IN: {new Date(r.inTime).toLocaleTimeString("en-LK", { timeZone: "Asia/Colombo" })}
                  <br />
                  OUT:{" "}
                  {r.outTime
                    ? new Date(r.outTime).toLocaleTimeString("en-LK", { timeZone: "Asia/Colombo" })
                    : "Active"}
                </td>
                <td className="p-3">
                  <a
                    href={`https://maps.google.com/?q=${r.inLatitude},${r.inLongitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-emerald-400 underline text-xs"
                  >
                    IN Map ({r.isOutstation ? "Outstation" : "IDL Gate"})
                  </a>
                  {r.outLatitude && (
                    <div>
                      <a
                        href={`https://maps.google.com/?q=${r.outLatitude},${r.outLongitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-400 underline text-xs"
                      >
                        OUT Map
                      </a>
                    </div>
                  )}
                </td>
                <td className="p-3">{r.deliveryOfficerName || "-"}</td>
                <td className="p-3">
                  {r.deliveryBookPhotoInUrl ? (
                    <a
                      href={r.deliveryBookPhotoInUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-amber-300 underline text-xs"
                    >
                      View Book Photo
                    </a>
                  ) : (
                    "-"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
        <h2 className="text-lg font-bold mb-3">Registered Employees & Device Locks</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-800 text-slate-300">
              <tr>
                <th className="p-3">Emp ID</th>
                <th className="p-3">Name</th>
                <th className="p-3">Dept</th>
                <th className="p-3">Phone</th>
                <th className="p-3">Status</th>
                <th className="p-3">Device Lock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {employees.map((emp) => (
                <tr key={emp.id}>
                  <td className="p-3 font-mono">{emp.employeeNumber}</td>
                  <td className="p-3">{emp.fullName}</td>
                  <td className="p-3">{emp.department}</td>
                  <td className="p-3">{emp.phone}</td>
                  <td className="p-3">
                    {emp.isActive ? (
                      <span className="text-emerald-400">Verified</span>
                    ) : (
                      <span className="text-amber-400">Pending Verification</span>
                    )}
                  </td>
                  <td className="p-3">
                    {emp.deviceFingerprint ? (
                      <button
                        onClick={() => unbindDevice(emp.id)}
                        className="px-3 py-1 rounded bg-rose-700 hover:bg-rose-600 text-xs"
                      >
                        Unbind Device
                      </button>
                    ) : (
                      <span className="text-slate-500 text-xs">Unbound</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
