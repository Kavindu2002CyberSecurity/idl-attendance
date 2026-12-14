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
    const deliveryOfficerName = String(body.deliveryOfficerName || "").trim();
    const deliveryBookPhotoInUrl = String(body.deliveryBookPhotoInUrl || "").trim();

    if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
      return NextResponse.json(
        { error: "Live GPS coordinates are required." },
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
          error: `Access Restricted: You are ${gateCheck.distanceMeters}m away from the IDL Main Gate (Allowed: ${gateCheck.allowedRadius}m). Enter the IDL Main Gate to mark attendance.`,
        },
        { status: 403 }
      );
    }

    if (gateCheck.isOutstationVisit) {
      if (!deliveryOfficerName) {
        return NextResponse.json(
          { error: "Delivery Officer Name is required for outstation / Colombo delivery attendance." },
          { status: 400 }
        );
      }
      if (!deliveryBookPhotoInUrl) {
        return NextResponse.json(
          { error: "Photo of the Delivery Officer Book is required." },
          { status: 400 }
        );
      }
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

    if (existing) {
      return NextResponse.json(
        { error: "You have already marked IN attendance for today." },
        { status: 409 }
      );
    }

    const now = new Date();
    const record = await prisma.attendanceRecord.create({
      data: {
        employeeId: employee.id,
        attendanceDate: today,
        inTime: now,
        inLatitude: latitude,
        inLongitude: longitude,
        inLocationLabel: gateCheck.isInsideGate
          ? `IDL Main Gate (${gateCheck.distanceMeters}m)`
          : `Outstation GPS (${latitude.toFixed(5)}, ${longitude.toFixed(5)})`,
        isOutstation: gateCheck.isOutstationVisit,
        deliveryOfficerName: gateCheck.isOutstationVisit ? deliveryOfficerName : null,
        deliveryBookPhotoInUrl: gateCheck.isOutstationVisit ? deliveryBookPhotoInUrl : null,
        status: "CHECKED_IN",
      },
    });

    return NextResponse.json({ record });
  } catch (err) {
    console.error("Check-in error:", err);
    return NextResponse.json({ error: "Failed to mark IN attendance." }, { status: 500 });
  }
}
