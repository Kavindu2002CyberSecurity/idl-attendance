import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { getBoundEmployee } from "@/lib/session";

export async function POST(req: Request) {
  try {
    const employee = await getBoundEmployee();
    if (!employee) {
      return NextResponse.json({ error: "Unauthorized device." }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "Photo file is required." }, { status: 400 });
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "Only image files are allowed." }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const ext = file.name.split(".").pop() || "jpg";
    const fileName = `${employee.employeeNumber}-${Date.now()}-${crypto
      .randomBytes(4)
      .toString("hex")}.${ext}`;

    const uploadDir = path.join(process.cwd(), "public", "uploads", "delivery-books");
    await mkdir(uploadDir, { recursive: true });
    await writeFile(path.join(uploadDir, fileName), buffer);

    return NextResponse.json({
      url: `/uploads/delivery-books/${fileName}`,
    });
  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json({ error: "Photo upload failed." }, { status: 500 });
  }
}
