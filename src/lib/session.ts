import { cookies } from "next/headers";
import { prisma } from "./prisma";

export const EMP_COOKIE = "idl_emp_id";
export const DEVICE_COOKIE = "idl_device_fp";

export async function getBoundEmployee() {
  const cookieStore = await cookies();
  const employeeId = cookieStore.get(EMP_COOKIE)?.value;
  const deviceFp = cookieStore.get(DEVICE_COOKIE)?.value;

  if (!employeeId || !deviceFp) return null;

  const employee = await prisma.employee.findUnique({
    where: { id: employeeId },
  });

  if (!employee || !employee.isActive) return null;
  if (!employee.deviceFingerprint || employee.deviceFingerprint !== deviceFp) {
    return null;
  }

  return employee;
}
