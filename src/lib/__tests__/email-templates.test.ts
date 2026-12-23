import { describe, expect, it } from "vitest";
import { appointmentReminderEmail, fillTemplate, invitationEmail, passwordResetEmail, emailVerificationEmail } from "../email-templates";
import { escapeHtml, html } from "../email-layout";

describe("fillTemplate", () => {
  it("fills known placeholders and keeps unknown ones", () => {
    expect(fillTemplate("Sayın {hasta_adi}, {tarih} {saat} {x}", { hasta_adi: "Ayşe", tarih: "07.12.2026", saat: "10:30" })).toBe(
      "Sayın Ayşe, 07.12.2026 10:30 {x}",
    );
  });
});

describe("e-mail bodies", () => {
  it("escapes user text in HTML", () => {
    expect(escapeHtml(`<b>"x" & 'y'</b>`)).toBe("&lt;b&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/b&gt;");
    expect(html`<p>${"<i>"}${html`<b>${"&"}</b>`}</p>`.value).toBe("<p>&lt;i&gt;<b>&amp;</b></p>");
    const mail = appointmentReminderEmail({ clinicName: "A & B", message: "<script>", date: "16.12.2026, Çarşamba", time: "11:15", dentist: "Dr. X" });
    expect(mail.html).not.toContain("<script>");
    expect(mail.html).toContain("A &amp; B");
    expect(mail.text).toContain("<script>");
  });

  it("shows the clinic's phone and address in a reminder only when they are known", () => {
    const reminder = { clinicName: "Klinik", message: "Merhaba", date: "16.12.2026, Çarşamba", time: "11:15", dentist: "Dr. X" };
    expect(appointmentReminderEmail(reminder).html).not.toContain("Kliniği Ara");
    const full = appointmentReminderEmail({ ...reminder, clinicPhone: "0216 123 45 67", clinicAddress: "Bağdat Cad. No: 1" });
    expect(full.html).toContain('href="tel:02161234567"');
    expect(full.text).toContain("Adres: Bağdat Cad. No: 1");
  });

  it("puts the invitation link in both bodies", () => {
    const mail = invitationEmail({ clinicName: "Klinik", inviterName: "Dr. X", roleLabel: "Hekim", link: "https://x.test/davet/1", expiresAt: "13.12.2026" });
    expect(mail.subject).toContain("Klinik");
    expect(mail.html).toContain('href="https://x.test/davet/1"');
    expect(mail.text).toContain("https://x.test/davet/1");
  });
});

describe("passwordResetEmail", () => {
  it("links to the reset page and states how long the link is valid", () => {
    const mail = passwordResetEmail({ email: "ayse<b>@x.test", link: "https://app.test/sifre-sifirla?token=abc", validMinutes: 30 });
    expect(mail.text).toContain("https://app.test/sifre-sifirla?token=abc");
    expect(mail.text).toContain("30 dakika");
    expect(mail.html).toContain("ayse&lt;b&gt;@x.test");
    expect(mail.html).not.toContain("<b>");
  });
});

describe("emailVerificationEmail", () => {
  it("links to the verification URL, escapes the name and states the validity", () => {
    const mail = emailVerificationEmail({ name: "Ayşe <b>", link: "https://app.test/api/auth/verify-email?token=a&b=c", validHours: 24 });
    expect(mail.html).toContain("https://app.test/api/auth/verify-email?token=a&amp;b=c");
    expect(mail.html).toContain("Ayşe &lt;b&gt;");
    expect(mail.text).toContain("24 saat");
  });
});
