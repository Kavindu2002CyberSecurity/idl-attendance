import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const token = searchParams.get("token");
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  if (!token) {
    return NextResponse.redirect(`${appUrl}/verify?error=missing_token`);
  }

  const employee = await prisma.employee.findUnique({
    where: { emailVerifyToken: token },
  });

  if (!employee) {
    return NextResponse.redirect(`${appUrl}/verify?error=invalid_token`);
  }

  const isActive = employee.phoneVerified;

  await prisma.employee.update({
    where: { id: employee.id },
    data: {
      emailVerified: true,
      emailVerifyToken: null,
      isActive,
    },
  });

  return NextResponse.redirect(
    `${appUrl}/verify?employeeId=${employee.id}&emailDone=1`
  );
}
