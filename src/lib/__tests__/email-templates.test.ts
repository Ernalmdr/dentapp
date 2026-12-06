import { describe, expect, it } from "vitest";
import { appointmentReminderEmail, escapeHtml, fillTemplate, invitationEmail } from "../email-templates";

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
    const mail = appointmentReminderEmail({ clinicName: "A & B", message: "<script>" });
    expect(mail.html).not.toContain("<script>");
    expect(mail.html).toContain("A &amp; B");
    expect(mail.text).toContain("<script>");
  });

  it("puts the invitation link in both bodies", () => {
    const mail = invitationEmail({ clinicName: "Klinik", inviterName: "Dr. X", roleLabel: "Hekim", link: "https://x.test/davet/1", expiresAt: "13.12.2026" });
    expect(mail.subject).toContain("Klinik");
    expect(mail.html).toContain('href="https://x.test/davet/1"');
    expect(mail.text).toContain("https://x.test/davet/1");
  });
});
