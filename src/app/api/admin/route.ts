import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSriLankaDateString } from "@/lib/geofence";

function checkPasscode(req: Request) {
  const code = req.headers.get("x-admin-passcode");
  return code && code === (process.env.ADMIN_PASSCODE || "IDL2026ADMIN");
}

export async function GET(req: Request) {
  if (!checkPasscode(req)) {
    return NextResponse.json({ error: "Invalid admin passcode." }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const date = searchParams.get("date") || getSriLankaDateString();
  const department = searchParams.get("department") || "ALL";

  const records = await prisma.attendanceRecord.findMany({
    where: {
      attendanceDate: date,
      ...(department !== "ALL" && department !== "COLOMBO_DELIVERY"
        ? { employee: { department } }
        : {}),
      ...(department === "COLOMBO_DELIVERY"
        ? { employee: { isColomboDeliverySales: true } }
        : {}),
    },
    include: { employee: true },
    orderBy: { inTime: "desc" },
  });

  const employees = await prisma.employee.findMany({
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ date, records, employees });
}

export async function POST(req: Request) {
  if (!checkPasscode(req)) {
    return NextResponse.json({ error: "Invalid admin passcode." }, { status: 401 });
  }

  const { action, employeeId } = await req.json();
  if (action === "UNBIND_DEVICE" && employeeId) {
    await prisma.employee.update({
      where: { id: employeeId },
      data: { deviceFingerprint: null },
    });
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
