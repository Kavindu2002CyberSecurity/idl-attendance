import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getBoundEmployee } from "@/lib/session";
import { evaluateGateAccess, getSriLankaDateString } from "@/lib/geofence";

export async function POST(req: Request) {
  try {
    const employee = await getBoundEmployee();
    if (!employee) {
      return NextResponse.json(
        { error: "Device not bound to a verified employee profile." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const latitude = Number(body.latitude);
    const longitude = Number(body.longitude);
    const deliveryBookPhotoOutUrl = String(body.deliveryBookPhotoOutUrl || "").trim();

    if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
      return NextResponse.json(
        { error: "Live GPS coordinates are required for OUT attendance." },
        { status: 400 }
      );
    }

    const gateCheck = evaluateGateAccess({
      latitude,
      longitude,
      department: employee.department,
      isColomboDeliverySales: employee.isColomboDeliverySales,
    });

    if (!gateCheck.allowed) {
      return NextResponse.json(
        {
          error: `Access Restricted: You are ${gateCheck.distanceMeters}m away from the IDL Main Gate. You must be inside IDL Main Gate to mark OUT attendance.`,
        },
        { status: 403 }
      );
    }

    const today = getSriLankaDateString();
    const existing = await prisma.attendanceRecord.findUnique({
      where: {
        employeeId_attendanceDate: {
          employeeId: employee.id,
          attendanceDate: today,
        },
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "No IN attendance found for today." },
        { status: 400 }
      );
    }

    if (existing.status === "COMPLETED" || existing.outTime) {
      return NextResponse.json(
        { error: "Today's OUT attendance is already completed and locked." },
        { status: 409 }
      );
    }

    const updated = await prisma.attendanceRecord.update({
      where: { id: existing.id },
      data: {
        outTime: new Date(),
        outLatitude: latitude,
        outLongitude: longitude,
        outLocationLabel: gateCheck.isInsideGate
          ? `IDL Main Gate (${gateCheck.distanceMeters}m)`
          : `Outstation GPS (${latitude.toFixed(5)}, ${longitude.toFixed(5)})`,
        deliveryBookPhotoOutUrl: deliveryBookPhotoOutUrl || existing.deliveryBookPhotoOutUrl,
        status: "COMPLETED",
      },
    });

    return NextResponse.json({ record: updated });
  } catch (err) {
    console.error("Check-out error:", err);
    return NextResponse.json({ error: "Failed to mark OUT attendance." }, { status: 500 });
  }
}
