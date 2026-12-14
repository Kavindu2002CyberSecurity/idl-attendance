import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "IDL Attendance — ID Lanka (Pvt) Ltd",
  description: "Employee IN/OUT attendance and outstation/Colombo delivery tracking",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
