export function normalizeSriLankaPhone(raw: string): string | null {
  const cleaned = raw.replace(/[\s\-()]/g, "");
  if (/^07\d{8}$/.test(cleaned)) return `+94${cleaned.slice(1)}`;
  if (/^\+947\d{8}$/.test(cleaned)) return cleaned;
  if (/^947\d{8}$/.test(cleaned)) return `+${cleaned}`;
  return null;
}

export async function sendVerificationNotifications(params: {
  fullName: string;
  email: string;
  phone: string;
  emailVerifyToken: string;
  phoneOtpCode: string;
}) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const verifyLink = `${appUrl}/api/auth/verify-email?token=${params.emailVerifyToken}`;

  if (process.env.RESEND_API_KEY) {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "IDL Attendance <onboarding@resend.dev>",
        to: params.email,
        subject: "Verify your ID Lanka (IDL) Attendance Profile",
        html: `<p>Hello ${params.fullName},</p><p>Click below to verify your IDL employee profile:</p><p><a href="${verifyLink}">${verifyLink}</a></p>`,
      }),
    });
  } else {
    console.log(`[DEV EMAIL LINK] To ${params.email}: ${verifyLink}`);
  }

  if (process.env.NOTIFY_LK_USER_ID && process.env.NOTIFY_LK_API_KEY) {
    const to = params.phone.replace("+", "");
    const message = `IDL Attendance OTP: ${params.phoneOtpCode}. Valid for 15 minutes.`;
    const url = `https://app.notify.lk/api/v1/send?user_id=${process.env.NOTIFY_LK_USER_ID}&api_key=${process.env.NOTIFY_LK_API_KEY}&sender_id=${process.env.NOTIFY_LK_SENDER_ID || "NotifyDEMO"}&to=${to}&message=${encodeURIComponent(message)}`;
    await fetch(url);
  } else {
    console.log(`[DEV SMS OTP] To ${params.phone}: ${params.phoneOtpCode}`);
  }

  return {
    devPreview:
      !process.env.RESEND_API_KEY && !process.env.NOTIFY_LK_API_KEY
        ? { verifyLink, phoneOtpCode: params.phoneOtpCode }
        : undefined,
  };
}
