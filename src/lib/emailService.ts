import type { Language } from "@/types/vortex";

export function isEmailDeliveryConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

/**
 * Sends a clean branded verification email using Resend (Free tier: 3,000 emails/mo)
 * when RESEND_API_KEY is configured in environment variables.
 * In local dev without RESEND_API_KEY, logs the link so verification can be tested immediately.
 */
export async function sendVerificationEmail(params: {
  to: string;
  name: string;
  verifyUrl: string;
  language?: Language;
}): Promise<{ sent: boolean; mode: "resend" | "dev-link" }> {
  const { to, name, verifyUrl, language = "en" } = params;
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from =
    process.env.EMAIL_FROM?.trim() || "VortexPlan <onboarding@resend.dev>";

  const subject =
    language === "ar"
      ? "تأكيد بريدك الإلكتروني في VortexPlan"
      : language === "tr"
      ? "VortexPlan E-posta Doğrulama"
      : "Verify your VortexPlan email address";

  const heading =
    language === "ar"
      ? `أهلاً ${name}، أكّد بريدك الإلكتروني`
      : language === "tr"
      ? `Merhaba ${name}, e-postanı doğrula`
      : `Welcome ${name}, verify your email`;

  const bodyCopy =
    language === "ar"
      ? "اضغط على الزر بالأسفل لتفعيل حسابك في VortexPlan والبدء بتنظيم وقتك داخل الدوامة."
      : language === "tr"
      ? "VortexPlan hesabını etkinleştirmek ve zamanını planlamaya başlamak için aşağıdaki butona tıkla."
      : "Click the button below to verify your email address and activate your VortexPlan account.";

  const btnLabel =
    language === "ar"
      ? "تأكيد البريد الإلكتروني"
      : language === "tr"
      ? "E-postamı Doğrula"
      : "Verify Email Address";

  const html = `
  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#0e0e10; color:#f6f5f2; padding:32px; border-radius:16px; max-width:520px; margin:0 auto;" dir="${language === "ar" ? "rtl" : "ltr"}">
    <h2 style="margin:0 0 12px; font-size:20px; color:#ffffff;">VortexPlan</h2>
    <h3 style="margin:0 0 12px; font-size:17px; color:#f6f5f2;">${heading}</h3>
    <p style="margin:0 0 24px; font-size:14px; line-height:1.6; color:#b8b5ad;">${bodyCopy}</p>
    <a href="${verifyUrl}" style="display:inline-block; background:#ff4d2d; color:#ffffff; text-decoration:none; font-weight:600; font-size:14px; padding:12px 24px; border-radius:999px;">
      ${btnLabel}
    </a>
    <p style="margin:24px 0 0; font-size:12px; color:#86837c; word-break:break-all;">
      ${verifyUrl}
    </p>
  </div>`;

  if (!apiKey) {
    console.info(
      `\n[VortexPlan Email Verification — Local Dev Mode]\nTo: ${to}\nLink: ${verifyUrl}\n`
    );
    return { sent: false, mode: "dev-link" };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject,
        html,
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      console.error("Resend email delivery error:", res.status, err.slice(0, 240));
      return { sent: false, mode: "dev-link" };
    }

    return { sent: true, mode: "resend" };
  } catch (err) {
    console.error("Resend fetch failed:", err);
    return { sent: false, mode: "dev-link" };
  }
}
