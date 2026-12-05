export interface DeviceInfo {
  device: "Telefon" | "Tablet" | "Bilgisayar";
  browser: string;
}

const BROWSERS: [RegExp, string][] = [
  [/Edg\//, "Edge"],
  [/OPR\/|Opera/, "Opera"],
  [/Firefox\//, "Firefox"],
  [/Chrome\/|CriOS\//, "Chrome"],
  [/Safari\//, "Safari"],
];

/** Turns a session's user agent into the short labels shown in Ayarlar > Güvenlik. */
export function describeUserAgent(userAgent: string | null | undefined): DeviceInfo {
  const ua = userAgent ?? "";
  const device = /iPad|Tablet/.test(ua) ? "Tablet" : /Mobile|Android|iPhone/.test(ua) ? "Telefon" : "Bilgisayar";
  const browser = BROWSERS.find(([pattern]) => pattern.test(ua))?.[1] ?? "Bilinmeyen tarayıcı";
  return { device, browser };
}
