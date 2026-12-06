import "server-only";

// Transactional e-mail through Brevo's HTTP API (free tier: 300 e-mails/day,
// one verified sender, no domain needed). Without BREVO_API_KEY and
// EMAIL_FROM (local, CI, previews) nothing is sent and callers carry on.

export interface Email {
  to: { email: string; name?: string };
  subject: string;
  html: string;
  text: string;
  /** Where replies go, e.g. the clinic's own address. */
  replyTo?: { email: string; name?: string };
  /** Brevo tags, for filtering in its dashboard. */
  tags?: string[];
}

export const emailEnabled = () => Boolean(process.env.BREVO_API_KEY && process.env.EMAIL_FROM);

/** Sends one e-mail. Never throws: returns false when not configured or Brevo refuses, and logs why. */
export async function sendEmail(email: Email): Promise<boolean> {
  if (!emailEnabled()) {
    console.info("[email] BREVO_API_KEY/EMAIL_FROM not set, e-mail skipped:", email.subject);
    return false;
  }
  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": process.env.BREVO_API_KEY!, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        sender: { email: process.env.EMAIL_FROM, name: process.env.EMAIL_FROM_NAME || "DentaSphere" },
        to: [email.to],
        subject: email.subject,
        htmlContent: email.html,
        textContent: email.text,
        replyTo: email.replyTo,
        tags: email.tags,
      }),
    });
    if (!res.ok) {
      console.error("[email] Brevo refused:", res.status, await res.text().catch(() => ""));
      return false;
    }
    return true;
  } catch (err) {
    console.error("[email] Brevo request failed:", err);
    return false;
  }
}

/** Public base URL of the app, for links in e-mails. */
export function appUrl(request?: Request): string {
  if (request) return new URL(request.url).origin;
  if (process.env.BETTER_AUTH_URL) return process.env.BETTER_AUTH_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}
