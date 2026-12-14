"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function VerifyContent() {
  const router = useRouter();
  const params = useSearchParams();
  const employeeId = params.get("employeeId") || "";
  const emailDone = params.get("emailDone") === "1";

  const [otpCode, setOtpCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [devPreview, setDevPreview] = useState<{
    verifyLink?: string;
    phoneOtpCode?: string;
  } | null>(null);

  useEffect(() => {
    const raw = sessionStorage.getItem("idl_dev_preview");
    if (raw) setDevPreview(JSON.parse(raw));
  }, []);

  async function handleVerifyPhone(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const clientFingerprint = `${navigator.userAgent.slice(0, 20)}-${screen.width}x${screen.height}`;

    try {
      const res = await fetch("/api/auth/verify-phone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeId, otpCode, clientFingerprint }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Verification failed.");
        setLoading(false);
        return;
      }

      localStorage.setItem("idl_device_fp", data.deviceFingerprint);
      sessionStorage.removeItem("idl_dev_preview");
      router.push("/");
    } catch {
      setError("Verification request failed.");
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
      <h1 className="text-xl font-bold">Verify Email & Mobile Number</h1>
      <p className="text-sm text-slate-400 mt-1">
        Complete both steps below to activate and lock this phone to your IDL employee profile.
      </p>

      <div className="mt-4 p-3 rounded-lg bg-slate-800/80 border border-slate-700 text-sm">
        <p className="font-semibold text-emerald-400">
          Step 1: Email Verification {emailDone ? "✓ Verified" : "(Pending)"}
        </p>
        <p className="text-slate-300 mt-1">
          {emailDone
            ? "Your email has been verified. Enter your SMS code below."
            : "Open the verification link sent to your email address first."}
        </p>
        {devPreview?.verifyLink && !emailDone && (
          <a
            href={devPreview.verifyLink}
            className="inline-block mt-2 text-xs underline text-amber-300"
          >
            [Dev Mode] Click here to simulate Email Link
          </a>
        )}
      </div>

      {devPreview?.phoneOtpCode && (
        <div className="mt-3 p-2.5 rounded-lg bg-amber-950/60 border border-amber-700 text-xs text-amber-200">
          [Dev Mode] SMS OTP Code: <strong>{devPreview.phoneOtpCode}</strong>
        </div>
      )}

      {error && (
        <div className="mt-4 p-3 rounded-lg bg-red-950/70 border border-red-700 text-red-200 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleVerifyPhone} className="mt-4 space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">
            Step 2: Enter 6-Digit SMS Verification Code
          </label>
          <input
            required
            maxLength={6}
            type="text"
            placeholder="123456"
            value={otpCode}
            onChange={(e) => setOtpCode(e.target.value)}
            className="w-full tracking-widest text-center text-lg rounded-lg bg-slate-800 border border-slate-700 px-3 py-2.5 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 font-semibold text-white transition disabled:opacity-50"
        >
          {loading ? "Activating Device..." : "Verify & Lock My Attendance App"}
        </button>
      </form>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <Suspense fallback={<div className="text-slate-400">Loading verification...</div>}>
        <VerifyContent />
      </Suspense>
    </main>
  );
}
