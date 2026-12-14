import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { DEVICE_COOKIE, EMP_COOKIE } from "@/lib/session";

export async function POST(req: Request) {
  try {
    const { employeeId, otpCode, clientFingerprint } = await req.json();

    if (!employeeId || !otpCode) {
      return NextResponse.json(
        { error: "Employee ID and 6-digit SMS code are required." },
        { status: 400 }
      );
    }

    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
    });

    if (!employee) {
      return NextResponse.json({ error: "Profile not found." }, { status: 404 });
    }

    if (!employee.emailVerified) {
      return NextResponse.json(
        { error: "Please click the verification link in your email first." },
        { status: 400 }
      );
    }

    if (
      !employee.phoneOtpCode ||
      employee.phoneOtpCode !== String(otpCode).trim() ||
      (employee.otpExpiresAt && employee.otpExpiresAt < new Date())
    ) {
      return NextResponse.json(
        { error: "Invalid or expired SMS verification code." },
        { status: 400 }
      );
    }

    const fingerprint =
      employee.deviceFingerprint ||
      `${clientFingerprint || "dev"}-${crypto.randomBytes(16).toString("hex")}`;

    const updated = await prisma.employee.update({
      where: { id: employee.id },
      data: {
        phoneVerified: true,
        phoneOtpCode: null,
        otpExpiresAt: null,
        isActive: true,
        deviceFingerprint: fingerprint,
      },
    });

    const res = NextResponse.json({
      success: true,
      employee: {
        id: updated.id,
        fullName: updated.fullName,
        employeeNumber: updated.employeeNumber,
        department: updated.department,
      },
      deviceFingerprint: fingerprint,
    });

    res.cookies.set(EMP_COOKIE, updated.id, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });

    res.cookies.set(DEVICE_COOKIE, fingerprint, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });

    return res;
  } catch (err) {
    console.error("Phone verify error:", err);
    return NextResponse.json({ error: "Verification failed." }, { status: 500 });
  }
}
