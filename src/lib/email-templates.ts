// E-mail bodies (HTML + plain text). Pure functions, so they can be tested without sending.

export const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Replaces {name} placeholders; unknown ones are left as they are. */
export const fillTemplate = (template: string, vars: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (match, key: string) => vars[key] ?? match);

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

/** A plain card layout that renders the same in common mail clients. */
function layout(title: string, paragraphs: string[], button?: { label: string; href: string }, footer?: string): string {
  const body = paragraphs.map((p) => `<p style="margin:0 0 14px;line-height:1.5">${escapeHtml(p)}</p>`).join("");
  const cta = button
    ? `<p style="margin:22px 0"><a href="${escapeHtml(button.href)}" style="background:#1F3327;color:#fff;text-decoration:none;padding:11px 20px;border-radius:10px;font-weight:600;display:inline-block">${escapeHtml(button.label)}</a></p>`
    : "";
  const foot = footer ? `<p style="margin:24px 0 0;font-size:12px;color:#5F665F">${escapeHtml(footer)}</p>` : "";
  return `<!doctype html><html lang="tr"><body style="margin:0;background:#F3F0EA;font-family:Arial,Helvetica,sans-serif;color:#1C211E"><div style="max-width:520px;margin:0 auto;padding:28px 16px"><div style="background:#FBFAF7;border:1px solid #E6E1D8;border-radius:16px;padding:28px"><h1 style="margin:0 0 18px;font-size:20px;font-family:Georgia,serif">${escapeHtml(title)}</h1>${body}${cta}${foot}</div></div></body></html>`;
}

export function invitationEmail(p: { clinicName: string; inviterName: string; roleLabel: string; link: string; expiresAt: string }): RenderedEmail {
  const lines = [
    `${p.inviterName}, sizi ${p.clinicName} ekibine ${p.roleLabel} olarak davet etti.`,
    `Daveti kabul etmek için aşağıdaki bağlantıyı açın. Hesabınız yoksa aynı sayfadan oluşturabilirsiniz. Davet ${p.expiresAt} tarihine kadar geçerlidir.`,
  ];
  const footer = "Bu daveti beklemiyorsanız e-postayı yok sayabilirsiniz.";
  return {
    subject: `${p.clinicName} sizi DentaSphere'e davet etti`,
    html: layout("Klinik Daveti", lines, { label: "Daveti Görüntüle", href: p.link }, footer),
    text: `${lines.join("\n\n")}\n\n${p.link}\n\n${footer}`,
  };
}

export function appointmentReminderEmail(p: { clinicName: string; message: string; clinicPhone?: string }): RenderedEmail {
  const footer = p.clinicPhone ? `Randevunuzu değiştirmek için ${p.clinicName}: ${p.clinicPhone}` : p.clinicName;
  return {
    subject: `Randevu hatırlatması · ${p.clinicName}`,
    html: layout("Randevu Hatırlatması", [p.message], undefined, footer),
    text: `${p.message}\n\n${footer}`,
  };
}

/** A bell notification sent as e-mail to a clinic member. */
export function notificationEmail(p: { clinicName: string; title: string; body: string; link?: string }): RenderedEmail {
  const footer = `${p.clinicName} · Bildirim ayarlarını Ayarlar > Bildirimler'den değiştirebilirsiniz.`;
  return {
    subject: `${p.title} · ${p.clinicName}`,
    html: layout(p.title, [p.body], p.link ? { label: "DentaSphere'de Aç", href: p.link } : undefined, footer),
    text: `${p.body}${p.link ? `\n\n${p.link}` : ""}\n\n${footer}`,
  };
}

/** Today's appointments for clinic members, one line per appointment. */
export function dailySummaryEmail(p: { clinicName: string; date: string; lines: string[]; link: string }): RenderedEmail {
  const intro = p.lines.length ? `Bugün (${p.date}) ${p.lines.length} randevu var:` : `Bugün (${p.date}) randevu yok.`;
  const footer = `${p.clinicName} · Bildirim ayarlarını Ayarlar > Bildirimler'den değiştirebilirsiniz.`;
  return {
    subject: `Günlük randevu özeti · ${p.date} · ${p.clinicName}`,
    html: layout("Günlük Randevu Özeti", [intro, ...p.lines], { label: "Takvimi Aç", href: p.link }, footer),
    text: `${intro}\n${p.lines.join("\n")}\n\n${p.link}\n\n${footer}`,
  };
}

export function passwordResetEmail(p: { name: string; link: string; validMinutes: number }): RenderedEmail {
  const lines = [
    `Merhaba ${p.name},`,
    `DentaSphere hesabınız için şifre sıfırlama isteği aldık. Yeni şifrenizi belirlemek için aşağıdaki bağlantıyı açın. Bağlantı ${p.validMinutes} dakika geçerlidir ve bir kez kullanılabilir.`,
  ];
  const footer = "Bu isteği siz yapmadıysanız e-postayı yok sayın; şifreniz değişmez.";
  return {
    subject: "DentaSphere şifre sıfırlama",
    html: layout("Şifre Sıfırlama", lines, { label: "Yeni Şifre Belirle", href: p.link }, footer),
    text: `${lines.join("\n\n")}\n\n${p.link}\n\n${footer}`,
  };
}

export function twoFactorCodeEmail(p: { name: string; code: string; validMinutes: number }): RenderedEmail {
  const lines = [`Merhaba ${p.name},`, `DentaSphere giriş kodunuz: ${p.code}`, `Kod ${p.validMinutes} dakika geçerlidir. Kimseyle paylaşmayın; DentaSphere ekibi bu kodu asla sormaz.`];
  const footer = "Giriş yapmaya çalışan siz değilseniz şifrenizi hemen değiştirin.";
  return {
    subject: `DentaSphere giriş kodu: ${p.code}`,
    html: layout("Giriş Kodu", lines, undefined, footer),
    text: `${lines.join("\n\n")}\n\n${footer}`,
  };
}

export function emailVerificationEmail(p: { name: string; link: string; validHours: number }): RenderedEmail {
  const lines = [
    `Merhaba ${p.name},`,
    `DentaSphere hesabınızı etkinleştirmek için e-posta adresinizi doğrulayın. Bağlantı ${p.validHours} saat geçerlidir.`,
  ];
  const footer = "Bu hesabı siz açmadıysanız e-postayı yok sayın; doğrulanmayan hesapla giriş yapılamaz.";
  return {
    subject: "DentaSphere e-posta doğrulama",
    html: layout("E-posta Doğrulama", lines, { label: "E-postamı Doğrula", href: p.link }, footer),
    text: `${lines.join("\n\n")}\n\n${p.link}\n\n${footer}`,
  };
}
