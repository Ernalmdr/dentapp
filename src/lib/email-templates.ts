// E-mail bodies (HTML + plain text). Pure functions, so they can be tested without sending.
import { Html, badge, button, details, emailLayout, fallbackLink, greenBox, html, link, note, paragraph, softBox, strong, warning } from "./email-layout";
import { NOTIFICATION_EVENTS, PREFERENCE_LABELS, type NotificationKind } from "./notifications";

/** Replaces {name} placeholders; unknown ones are left as they are. */
export const fillTemplate = (template: string, vars: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (match, key: string) => vars[key] ?? match);

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

/** Plain text version: the non-empty parts, separated by blank lines. */
const plain = (...parts: (string | undefined)[]) => parts.filter(Boolean).join("\n\n");
const plainRows = (rows: [string, string][]) => rows.map(([label, value]) => `${label}: ${value}`).join("\n");

export function invitationEmail(p: { clinicName: string; inviterName: string; roleLabel: string; link: string; expiresAt: string }): RenderedEmail {
  const rows: [string, string][] = [
    ["Klinik", p.clinicName],
    ["Davet Eden", p.inviterName],
    ["Rol", p.roleLabel],
    ["Son Geçerlilik", p.expiresAt],
  ];
  const footer = "Bu daveti beklemiyorsanız e-postayı yok sayabilirsiniz; hesabınızda bir değişiklik olmaz. Davet bağlantısını kimseyle paylaşmayın.";
  return {
    subject: `${p.clinicName} sizi DentaSphere ekibine davet etti`,
    html: emailLayout({
      title: "Klinik Ekibine Davet Edildiniz",
      clinicName: p.clinicName,
      body: [
        paragraph(html`Merhaba, ${strong(p.inviterName)} sizi ${strong(p.clinicName)} ekibine DentaSphere üzerinden davet etti.`),
        details(rows),
        button("Daveti Kabul Et", p.link),
        fallbackLink(p.link),
      ],
      footer,
    }),
    text: plain(`${p.inviterName}, sizi ${p.clinicName} ekibine davet etti.`, plainRows(rows), `Daveti kabul edin: ${p.link}`, footer),
  };
}

export interface AppointmentReminder {
  clinicName: string;
  /** The clinic's own reminder text, already filled in. */
  message: string;
  /** "16.12.2026, Çarşamba" */
  date: string;
  time: string;
  dentist: string;
  /** Left out until the clinic has entered its own details. */
  clinicPhone?: string;
  clinicAddress?: string;
  clinicPlace?: string;
}

export function appointmentReminderEmail(p: AppointmentReminder): RenderedEmail {
  const rows: [string, string][] = [["Hekim", p.dentist]];
  if (p.clinicAddress) rows.push(["Adres", p.clinicAddress]);
  if (p.clinicPhone) rows.push(["Telefon", p.clinicPhone]);
  const change = "Randevunuzu değiştirmek veya iptal etmek için lütfen kliniği arayın.";
  const directions = p.clinicAddress && `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.clinicName} ${p.clinicAddress}`)}`;
  const footer = `Bu hatırlatma, ${p.clinicName} kliniğindeki randevunuz nedeniyle gönderildi.`;
  return {
    subject: `Randevu hatırlatması: ${p.date}, ${p.time} · ${p.clinicName}`,
    html: emailLayout({
      title: "Randevunuzu Hatırlatırız",
      sender: { name: p.clinicName, place: p.clinicPlace },
      body: [
        paragraph(p.message),
        greenBox(
          html`<div class="okt" style="font-size:12px;font-weight:600;color:#2C6A3B">Randevu Tarihi</div><div class="t1" style="margin:6px 0 2px;font-size:21px;color:#1C211E">${p.date}</div><div class="t1" style="font-size:16px;font-weight:600;color:#1C211E">Saat ${p.time}</div>`,
        ),
        details(rows),
        ...(p.clinicPhone ? [button("Kliniği Ara", `tel:${p.clinicPhone.replace(/[^\d+]/g, "")}`)] : []),
        note(html`${change} ${directions && link(directions, "Yol tarifi al")}`),
      ],
      footer,
    }),
    text: plain(p.message, `Randevu: ${p.date}, saat ${p.time}`, plainRows(rows), change, footer),
  };
}

const KIND_LABELS: Record<NotificationKind, string> = {
  appointment: "Randevu",
  "appointment-moved": "Randevu",
  "appointment-cancelled": "Randevu",
  payment: "Ödeme",
  overdue: "Ödeme",
  stock: "Stok",
  image: "Görüntü",
  summary: "Randevu",
};

/** Why a clinic member gets a notification e-mail, and where to turn it off. */
function preferenceFooter(kind: NotificationKind, settingsLink: string): { html: Html; text: string } {
  const preference = PREFERENCE_LABELS[NOTIFICATION_EVENTS[kind].preferenceId];
  return {
    html: html`Bu e-postayı, klinik bildirim ayarlarında ${strong(preference)} için e-posta açık olduğu için aldınız. ${link(settingsLink, "Ayarlar")} sayfasının Bildirimler bölümünden değiştirebilirsiniz.`,
    text: `Bu e-postayı "${preference}" için e-posta açık olduğu için aldınız. Ayarlar > Bildirimler bölümünden değiştirebilirsiniz: ${settingsLink}`,
  };
}

/** A bell notification sent as e-mail to a clinic member. */
export function notificationEmail(p: { kind: NotificationKind; clinicName: string; title: string; body: string; link?: string; settingsLink: string }): RenderedEmail {
  const footer = preferenceFooter(p.kind, p.settingsLink);
  return {
    // No patient names here: subjects show on locked phones.
    subject: `${p.title} · ${p.clinicName}`,
    html: emailLayout({
      title: p.title,
      kicker: badge(KIND_LABELS[p.kind]),
      clinicName: p.clinicName,
      body: [paragraph(p.body), ...(p.link ? [button("Uygulamada Aç", p.link)] : [])],
      footer: footer.html,
    }),
    text: plain(p.body, p.link, `${p.clinicName}\n${footer.text}`),
  };
}

export interface SummaryAppointment {
  time: string;
  patientName: string;
  treatment: string;
  dentist: string;
}

const summaryTable = (appointments: SummaryAppointment[]) => {
  const head = (label: string, align = "left") =>
    html`<th class="line t2" align="${align}" style="padding:8px 6px;border-bottom:1px solid #E6E1D8;font-size:11px;font-weight:600;color:#5F665F">${label}</th>`;
  return html`<table width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 22px;font-size:13px;line-height:1.45"><tr>${head("Saat")}${head("Hasta")}${head("İşlem", "right")}</tr>${appointments.map(
    (a) =>
      html`<tr><td class="line t1" style="padding:11px 6px;border-bottom:1px solid #E6E1D8;font-weight:600;color:#1C211E">${a.time}</td><td class="line t1" style="padding:11px 6px;border-bottom:1px solid #E6E1D8;color:#1C211E">${a.patientName}<br><span class="t2" style="font-size:12px;color:#5F665F">${a.dentist}</span></td><td class="line t1" align="right" style="padding:11px 6px;border-bottom:1px solid #E6E1D8;color:#3F4540">${a.treatment}</td></tr>`,
  )}</table>`;
};

/** Today's appointments for clinic members. `day` is the date with its weekday. */
export function dailySummaryEmail(p: { clinicName: string; date: string; day: string; appointments: SummaryAppointment[]; link: string; settingsLink: string }): RenderedEmail {
  const { appointments } = p;
  const dentists = new Set(appointments.map((a) => a.dentist)).size;
  const footer = preferenceFooter("summary", p.settingsLink);
  const empty = `Takvimde ${p.date} tarihine kayıtlı randevu bulunmuyor.`;
  return {
    subject: appointments.length ? `${p.date} randevu özeti: ${appointments.length} randevu` : `${p.date} için randevu yok`,
    html: emailLayout({
      title: "Günlük Randevu Özeti",
      clinicName: p.clinicName,
      body: [
        paragraph(html`${strong(p.day)} için ${p.clinicName} randevuları.`),
        ...(appointments.length
          ? [
              greenBox(
                html`<span class="t1" style="font-size:24px;color:#1C211E">${appointments.length}</span> <span class="okt" style="font-size:13px;font-weight:600;color:#2C6A3B">randevu | ${dentists} hekim</span>`,
              ),
              summaryTable(appointments),
            ]
          : [softBox(html`<div class="t1" style="font-size:17px;color:#1C211E">Bugün için randevu yok</div><div class="t2" style="margin-top:6px;font-size:13px;color:#5F665F">${empty}</div>`)]),
        button("Takvimi Aç", p.link),
      ],
      footer: footer.html,
    }),
    text: plain(
      appointments.length ? `${p.day}: ${appointments.length} randevu` : empty,
      appointments.map((a) => `${a.time} · ${a.patientName} · ${a.treatment} · ${a.dentist}`).join("\n"),
      p.link,
      `${p.clinicName}\n${footer.text}`,
    ),
  };
}

export function passwordResetEmail(p: { email: string; link: string; validMinutes: number }): RenderedEmail {
  const footer = "Güvenliğiniz için bu bağlantıyı kimseyle paylaşmayın. DentaSphere bağlantıyı yalnızca hesabınıza kayıtlı e-posta adresine gönderir.";
  const ignore = "bu e-postayı yok sayın; şifreniz değişmez.";
  return {
    subject: "DentaSphere şifre sıfırlama bağlantınız",
    html: emailLayout({
      title: "Şifre Sıfırlama İsteği",
      body: [
        paragraph(html`${strong(p.email)} hesabı için şifre sıfırlama isteği aldık. Yeni şifre belirlemek için aşağıdaki düğmeyi kullanın.`),
        button("Şifreyi Sıfırla", p.link),
        note(html`Bağlantı ${strong(`${p.validMinutes} dakika`)} geçerlidir ve yalnızca bir kez kullanılabilir.`),
        fallbackLink(p.link),
        warning("Bu isteği siz yapmadıysanız", ignore),
      ],
      footer,
    }),
    text: plain(
      `${p.email} hesabı için şifre sıfırlama isteği aldık. Yeni şifre belirlemek için bağlantıyı açın:`,
      p.link,
      `Bağlantı ${p.validMinutes} dakika geçerlidir ve yalnızca bir kez kullanılabilir.`,
      `Bu isteği siz yapmadıysanız ${ignore}`,
      footer,
    ),
  };
}

export function twoFactorCodeEmail(p: { code: string; validMinutes: number }): RenderedEmail {
  const code = p.code.replace(/^(\d{3})(\d{3})$/, "$1 $2");
  const warn = "Bu kodu telefonla, mesajla veya e-postayla isteyen biri olursa paylaşmayın. Giriş yapmaya çalışan siz değilseniz şifrenizi değiştirin.";
  const footer = "Bu kod, hesabınıza yapılan bir giriş isteği üzerine oluşturuldu ve yalnızca bir kez kullanılabilir.";
  return {
    subject: `DentaSphere doğrulama kodunuz: ${code}`,
    html: emailLayout({
      title: "Giriş Doğrulama Kodu",
      body: [
        paragraph("DentaSphere'e giriş yapmak için aşağıdaki kodu doğrulama ekranına girin."),
        softBox(
          html`<div class="t2" style="font-size:12px;font-weight:600;color:#5F665F">Doğrulama Kodunuz</div><div class="t1" style="margin:10px 0;font-size:38px;line-height:1.1;font-weight:700;color:#1C211E">${code}</div><div class="t2" style="font-size:13px;color:#5F665F">Kod ${strong(`${p.validMinutes} dakika`)} geçerlidir.</div>`,
        ),
        warning("Kodu kimseyle paylaşmayın.", warn),
      ],
      footer,
    }),
    text: plain(`DentaSphere doğrulama kodunuz: ${code}`, `Kod ${p.validMinutes} dakika geçerlidir.`, `Kodu kimseyle paylaşmayın. ${warn}`, footer),
  };
}

export function emailVerificationEmail(p: { name: string; link: string; validHours: number }): RenderedEmail {
  const intro = "DentaSphere hesabınızı etkinleştirmek için e-posta adresinizi doğrulayın.";
  const footer = "Bu hesabı siz açmadıysanız e-postayı yok sayın; doğrulanmayan hesapla giriş yapılamaz.";
  return {
    subject: "DentaSphere e-posta adresinizi doğrulayın",
    html: emailLayout({
      title: "E-posta Adresinizi Doğrulayın",
      body: [
        paragraph(html`Merhaba ${strong(p.name)}, ${intro}`),
        button("E-postamı Doğrula", p.link),
        note(html`Bağlantı ${strong(`${p.validHours} saat`)} geçerlidir.`),
        fallbackLink(p.link),
      ],
      footer,
    }),
    text: plain(`Merhaba ${p.name},`, intro, p.link, `Bağlantı ${p.validHours} saat geçerlidir.`, footer),
  };
}
