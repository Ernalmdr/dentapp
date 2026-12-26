import "server-only";

// SMS through Netgsm's REST v2 API, with the clinic's own account.
// Request and answer formats follow Netgsm's own SDK (npm @netgsm/sms).

const BASE_URL = "https://api.netgsm.com.tr/sms/rest/v2";
const TIMEOUT_MS = 20_000;
/** Reminders carry no advertising, so the İYS permission list is not checked. */
const NO_IYS_CHECK = "0";

export interface NetgsmCredentials {
  username: string;
  password: string;
}

export interface SmsMessage {
  /** "5XXXXXXXXX" */
  to: string;
  text: string;
}

const UNREACHABLE = "Netgsm'e ulaşılamadı.";
/** Netgsm's answer codes a clinic can do something about. */
const ERRORS: Record<string, string> = {
  "20": "Mesaj metni çok uzun ya da geçersiz.",
  "30": "Netgsm kullanıcı bilgileri hatalı ya da API izni yok.",
  "40": "Gönderici adı Netgsm hesabında tanımlı değil.",
  "80": "Netgsm gönderim sınırı aşıldı.",
};
const errorText = (code: string) => ERRORS[code] ?? `Netgsm isteği kabul etmedi (kod: ${code}).`;

/** `error` is null on success. `answered` is false when Netgsm's answer never arrived, so it may still have acted. */
interface Answer {
  error: string | null;
  answered: boolean;
  data: { code?: string; msgheader?: string[]; msgheaders?: string[] };
}

async function call({ username, password }: NetgsmCredentials, path: string, body?: object): Promise<Answer> {
  try {
    const res = await fetch(`${BASE_URL}/${path}`, {
      method: body ? "POST" : "GET",
      headers: { authorization: `Basic ${Buffer.from(`${username}:${password}`).toString("base64")}`, "content-type": "application/json" },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const data = (await res.json()) as Answer["data"];
    // Without a code (e.g. a gateway error page) it is not known what Netgsm did.
    if (!data.code) return { error: UNREACHABLE, answered: false, data: {} };
    return { error: data.code === "00" ? null : errorText(data.code), answered: true, data };
  } catch (err) {
    // The error only: the request holds patients' numbers and the password.
    console.error("[sms] Netgsm request failed:", err instanceof Error ? err.message : err);
    return { error: UNREACHABLE, answered: false, data: {} };
  }
}

/** Queues all messages in one request: Netgsm takes them all or refuses them all. */
export async function sendSms(credentials: NetgsmCredentials, header: string, messages: SmsMessage[]): Promise<Pick<Answer, "error" | "answered">> {
  const { error, answered } = await call(credentials, "send", {
    msgheader: header,
    encoding: "TR",
    iysfilter: NO_IYS_CHECK,
    messages: messages.map((m) => ({ no: m.to, msg: m.text })),
  });
  return { error, answered };
}

/** The account's approved sender names; also shows whether the credentials work, without sending anything. */
export async function listHeaders(credentials: NetgsmCredentials): Promise<{ headers: string[]; error: string | null; answered: boolean }> {
  const { data, error, answered } = await call(credentials, "msgheader");
  return { headers: data.msgheaders ?? data.msgheader ?? [], error, answered };
}
