import { NextResponse } from "next/server";
import { getBoundEmployee } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { getSriLankaDateString } from "@/lib/geofence";

export async function GET() {
  const employee = await getBoundEmployee();
  if (!employee) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  const today = getSriLankaDateString();
  const todayRecord = await prisma.attendanceRecord.findUnique({
    where: {
      employeeId_attendanceDate: {
        employeeId: employee.id,
        attendanceDate: today,
      },
    },
  });

  return NextResponse.json({
    authenticated: true,
    employee: {
      id: employee.id,
      fullName: employee.fullName,
      employeeNumber: employee.employeeNumber,
      department: employee.department,
      isColomboDeliverySales: employee.isColomboDeliverySales,
      phone: employee.phone,
    },
    today,
    todayRecord,
  });
}
