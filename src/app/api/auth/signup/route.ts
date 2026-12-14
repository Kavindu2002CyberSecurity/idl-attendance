import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { DEPARTMENTS } from "@/lib/geofence";
import {
  normalizeSriLankaPhone,
  sendVerificationNotifications,
} from "@/lib/notifications";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const fullName = String(body.fullName || "").trim();
    const employeeNumber = String(body.employeeNumber || "")
      .trim()
      .toUpperCase();
    const department = String(body.department || "").trim();
    const isColomboDeliverySales = Boolean(body.isColomboDeliverySales);
    const email = String(body.email || "")
      .trim()
      .toLowerCase();
    const normalizedPhone = normalizeSriLankaPhone(String(body.phone || ""));

    if (!fullName || !employeeNumber || !email || !normalizedPhone) {
      return NextResponse.json(
        { error: "All fields are required with a valid Sri Lankan mobile number (+94 / 07X)." },
        { status: 400 }
      );
    }

    if (!DEPARTMENTS.includes(department as (typeof DEPARTMENTS)[number])) {
      return NextResponse.json(
        { error: "Invalid department selected." },
        { status: 400 }
      );
    }

    const existing = await prisma.employee.findFirst({
      where: {
        OR: [{ employeeNumber }, { email }, { phone: normalizedPhone }],
      },
    });

    if (existing) {
      if (existing.isActive) {
        return NextResponse.json(
          { error: "An active profile already exists for this Employee Number, Email, or Phone." },
          { status: 409 }
        );
      }
      const emailVerifyToken = crypto.randomBytes(24).toString("hex");
      const phoneOtpCode = String(Math.floor(100000 + Math.random() * 900000));
      const updated = await prisma.employee.update({
        where: { id: existing.id },
        data: {
          fullName,
          department,
          isColomboDeliverySales: department === "Sales" ? isColomboDeliverySales : false,
          emailVerifyToken,
          phoneOtpCode,
          otpExpiresAt: new Date(Date.now() + 15 * 60 * 1000),
        },
      });

      const notify = await sendVerificationNotifications({
        fullName: updated.fullName,
        email: updated.email,
        phone: updated.phone,
        emailVerifyToken,
        phoneOtpCode,
      });

      return NextResponse.json({
        employeeId: updated.id,
        email: updated.email,
        phone: updated.phone,
        devPreview: notify.devPreview,
      });
    }

    const emailVerifyToken = crypto.randomBytes(24).toString("hex");
    const phoneOtpCode = String(Math.floor(100000 + Math.random() * 900000));

    const employee = await prisma.employee.create({
      data: {
        fullName,
        employeeNumber,
        department,
        isColomboDeliverySales: department === "Sales" ? isColomboDeliverySales : false,
        email,
        phone: normalizedPhone,
        emailVerifyToken,
        phoneOtpCode,
        otpExpiresAt: new Date(Date.now() + 15 * 60 * 1000),
      },
    });

    const notify = await sendVerificationNotifications({
      fullName: employee.fullName,
      email: employee.email,
      phone: employee.phone,
      emailVerifyToken,
      phoneOtpCode,
    });

    return NextResponse.json({
      employeeId: employee.id,
      email: employee.email,
      phone: employee.phone,
      devPreview: notify.devPreview,
    });
  } catch (err) {
    console.error("Signup error:", err);
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}
