// Building blocks of the e-mails: table based, at most 600px wide, system fonts, with a dark version for
// clients that support it. Colors are inline hex because mail clients know neither our CSS nor its variables.

export const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Markup that is already safe to put in an e-mail. */
export class Html {
  constructor(readonly value: string) {}
}

const toHtml = (value: unknown): string =>
  value instanceof Html ? value.value : Array.isArray(value) ? value.map(toHtml).join("") : value ? escapeHtml(String(value)) : "";

/** Template tag: every interpolated text is escaped; Html parts are kept. */
export const html = (strings: TemplateStringsArray, ...values: unknown[]) =>
  new Html(strings.reduce((out, part, i) => out + part + (i < values.length ? toHtml(values[i]) : ""), ""));

const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const SERIF = "Georgia,'Times New Roman',serif";

const DARK_CSS = `
:root{color-scheme:light dark;supported-color-schemes:light dark}
@media (max-width:480px){.pad{padding-left:20px!important;padding-right:20px!important}.h{font-size:26px!important}.big{font-size:34px!important}}
@media (prefers-color-scheme:dark){
.page{background:#0E1511!important}.card{background:#15221B!important;border-color:#243B2F!important}
.mark{background:#ECF3EE!important}.soft{background:#1D3328!important}
.line{border-color:#243B2F!important}.t1{color:#ECF3EE!important}.t2{color:#A2B5A8!important}
.link{color:#7CC9A6!important}.btn{background:#DDEBD8!important;color:#121815!important}
.ok{background:#1A3324!important}.okt{color:#7CC9A6!important}.warn{background:#362A14!important;color:#FCD34D!important}}`;

export const strong = (text: string) => html`<strong class="t1" style="color:#1C211E;font-weight:600">${text}</strong>`;

export const paragraph = (content: Html | string) =>
  html`<p class="t1" style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#3F4540">${content}</p>`;

export const note = (content: Html | string) =>
  html`<p class="t2" style="margin:0 0 18px;font-size:13px;line-height:1.6;color:#5F665F">${content}</p>`;

export const link = (href: string, label: string) =>
  html`<a class="link" href="${href}" style="color:#2F5A3D;text-decoration:underline">${label}</a>`;

export const button = (label: string, href: string) =>
  html`<p style="margin:0 0 20px"><a class="btn" href="${href}" style="display:block;background:#1F3327;color:#FFFFFF;text-decoration:none;padding:15px 20px;border-radius:12px;font-size:15px;font-weight:700;text-align:center">${label}</a></p>`;

/** The bare address under a button, for clients that block buttons. */
export const fallbackLink = (href: string) => note(html`Düğme çalışmıyorsa bu bağlantıyı tarayıcınıza yapıştırın:<br><span style="word-break:break-all">${link(href, href)}</span>`);

export const badge = (label: string) =>
  html`<p style="margin:0 0 12px"><span class="warn" style="display:inline-block;background:#F3EADB;color:#7A5320;border-radius:999px;padding:4px 12px;font-size:12px;font-weight:600">${label}</span></p>`;

const box = (className: string, style: string, content: Html) =>
  html`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;border-collapse:separate"><tr><td class="${className}" style="${style};border-radius:12px">${content}</td></tr></table>`;

export const warning = (title: string, text: string) =>
  box("warn", "background:#F3EADB;color:#7A5320;padding:16px 18px;font-size:13px;line-height:1.6", html`<strong>${title}</strong> ${text}`);

interface Fact {
  /** Small line above the value. */
  label?: string;
  value: string;
  /** Under the value. */
  sub?: string;
}

/** What the e-mail is about, readable at a glance: one large value on green. "quiet" is grey, for "nothing today". */
export const factBox = ({ label, value, sub }: Fact, tone: "green" | "quiet" = "green") => {
  const quiet = tone === "quiet";
  return box(
    quiet ? "soft" : "ok",
    `background:${quiet ? "#F3F0EA" : "#E2EEDD"};padding:22px 24px`,
    html`${label && html`<div class="${quiet ? "t2" : "okt"}" style="margin-bottom:8px;font-size:13px;font-weight:700;color:${quiet ? "#5F665F" : "#2C6A3B"}">${label}</div>`}<div class="t1 big" style="font-family:${new Html(SERIF)};font-size:${quiet ? "30px" : "42px"};line-height:1.08;color:#1C211E">${value}</div>${sub && html`<div class="t1" style="margin-top:8px;font-size:16px;font-weight:${quiet ? "400" : "700"};color:#1C211E">${sub}</div>`}`,
  );
};

/** A sign-in code, in the text font and spaced out so it is easy to copy by eye. */
export const codeBox = (label: string, code: string, validity: Html) =>
  box(
    "soft",
    "background:#F3F0EA;padding:22px 24px",
    html`<div class="t2" style="font-size:13px;font-weight:700;color:#5F665F">${label}</div><div class="t1" style="margin:10px 0;font-size:40px;line-height:1.1;font-weight:700;letter-spacing:.08em;color:#1C211E">${code}</div><div class="t2" style="font-size:13px;color:#5F665F">${validity}</div>`,
  );

/** Label/value rows. */
export const details = (rows: [label: string, value: string][]) =>
  html`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 22px;font-size:14px;line-height:1.5">${rows.map(
    ([label, value]) =>
      html`<tr><td class="line t2" style="border-bottom:1px solid #E6E1D8;padding:11px 12px 11px 0;color:#5F665F;white-space:nowrap;vertical-align:top">${label}</td><td class="line t1" align="right" style="border-bottom:1px solid #E6E1D8;padding:11px 0;color:#1C211E;font-weight:600">${value}</td></tr>`,
  )}</table>`;

// The logo is drawn with two table cells, so it shows even where images are blocked.
const half = html`<td class="mark" width="11" height="18" style="width:11px;height:18px;background:#1F3327;border-radius:2px 9px 9px 2px;font-size:0;line-height:0">&nbsp;</td>`;
const logo = html`<table role="presentation" cellpadding="0" cellspacing="0"><tr>${half}<td width="2" style="width:2px;font-size:0">&nbsp;</td>${half}<td class="t1" style="padding-left:10px;font-size:15px;font-weight:700;color:#1C211E">DentaSphere</td></tr></table>`;

const headerRow = (left: Html, right?: string) =>
  html`<tr><td class="line pad" style="padding:18px 32px;border-bottom:1px solid #E6E1D8"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td>${left}</td><td class="t2" align="right" style="padding-left:16px;font-size:13px;color:#5F665F">${right}</td></tr></table></td></tr>`;

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toLocaleUpperCase("tr-TR"))
    .join("");

/** For patients: the clinic comes first, DentaSphere only appears in the footer. */
const clinicHeader = (name: string, place?: string) =>
  headerRow(
    html`<table role="presentation" cellpadding="0" cellspacing="0"><tr><td width="34" height="34" align="center" style="width:34px;height:34px;background:#2F5A3D;color:#FFFFFF;border-radius:8px;font-family:${new Html(SERIF)};font-size:15px">${initials(name)}</td><td class="t1" style="padding-left:12px;font-size:15px;font-weight:700;color:#1C211E">${name}</td></tr></table>`,
    place,
  );

interface EmailLayout {
  title: string;
  /** Above the title: the kind of notification, or the fact the e-mail is about. */
  kicker?: Html;
  body: Html[];
  /** Why the recipient got it. */
  footer: Html | string;
  /** Clinic named beside the logo. */
  clinicName?: string;
  /** Puts the clinic's own header on top (patient e-mails). */
  sender?: { name: string; place?: string };
}

export function emailLayout({ title, kicker, body, footer, clinicName, sender }: EmailLayout): string {
  const signature = sender ? `Bu e-posta ${sender.name} tarafından DentaSphere aracılığıyla gönderildi.` : "© 2026 DentaSphere, klinik yönetim platformu";
  return html`<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>${title}</title><style>${new Html(DARK_CSS)}</style></head><body class="page" style="margin:0;padding:0;background:#F3F0EA"><table class="page" role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F3F0EA;font-family:${new Html(SANS)}"><tr><td align="center" style="padding:28px 12px"><table class="card" role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#FFFFFF;border:1px solid #E6E1D8;border-radius:16px;border-collapse:separate;text-align:left">${
    sender ? clinicHeader(sender.name, sender.place) : headerRow(logo, clinicName)
  }<tr><td class="pad" style="padding:30px 32px 14px">${kicker}<h1 class="t1 h" style="margin:0 0 12px;font-family:${new Html(SERIF)};font-size:30px;line-height:1.2;font-weight:400;color:#1C211E">${title}</h1>${body}</td></tr></table><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;text-align:left"><tr><td class="t2" style="padding:20px 6px 0;font-size:12px;line-height:1.6;color:#5F665F">${footer}<br><br>${signature}</td></tr></table></td></tr></table></body></html>`.value;
}
