"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DEPARTMENTS } from "@/lib/geofence";

export default function SignupPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    fullName: "",
    employeeNumber: "",
    department: "Production",
    isColomboDeliverySales: false,
    phone: "",
    email: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed.");
        setLoading(false);
        return;
      }

      if (data.devPreview) {
        sessionStorage.setItem("idl_dev_preview", JSON.stringify(data.devPreview));
      }
      router.push(`/verify?employeeId=${data.employeeId}`);
    } catch {
      setError("Network error while creating profile.");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="mb-6">
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
            ID Lanka (Pvt) Ltd
          </span>
          <h1 className="text-2xl font-bold mt-1">Employee Attendance Profile</h1>
          <p className="text-sm text-slate-400 mt-1">
            Register your official profile. This device will be locked strictly to your employee ID after verification.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-950/70 border border-red-700 text-red-200 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Full Name</label>
            <input
              required
              type="text"
              placeholder="e.g. Kasun Perera"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2.5 text-sm focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Employee Number</label>
            <input
              required
              type="text"
              placeholder="e.g. IDL-1042"
              value={form.employeeNumber}
              onChange={(e) => setForm({ ...form, employeeNumber: e.target.value })}
              className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2.5 text-sm uppercase focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Department</label>
            <select
              value={form.department}
              onChange={(e) =>
                setForm({
                  ...form,
                  department: e.target.value,
                  isColomboDeliverySales:
                    e.target.value === "Sales" ? form.isColomboDeliverySales : false,
                })
              }
              className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2.5 text-sm focus:outline-none focus:border-emerald-500"
            >
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          {form.department === "Sales" && (
            <label className="flex items-center gap-3 p-3 rounded-lg bg-blue-950/40 border border-blue-800 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isColomboDeliverySales}
                onChange={(e) =>
                  setForm({ ...form, isColomboDeliverySales: e.target.checked })
                }
                className="h-4 w-4 accent-blue-500"
              />
              <span className="text-sm text-blue-200">
                Colombo Delivery / Outstation Sales Route Employee
              </span>
            </label>
          )}

          <div>
            <label className="block text-sm font-medium mb-1">Mobile Number</label>
            <input
              required
              type="tel"
              placeholder="0771234567"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2.5 text-sm focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Email Address</label>
            <input
              required
              type="email"
              placeholder="name@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2.5 text-sm focus:outline-none focus:border-emerald-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 font-semibold text-white transition disabled:opacity-50"
          >
            {loading ? "Sending Verification..." : "Create Profile & Send Verification"}
          </button>
        </form>
      </div>
    </main>
  );
}
