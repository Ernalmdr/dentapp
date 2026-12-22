import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields, organizationClient, twoFactorClient } from "better-auth/client/plugins";
import type { auth } from "@/lib/server/auth";
import { ac, roles } from "@/lib/permissions";
import type { TwoFactorStatus } from "@/lib/two-factor";

export const authClient = createAuthClient({
  plugins: [inferAdditionalFields<typeof auth>(), organizationClient({ ac, roles }), twoFactorClient()],
});

/** The signed-in user's 2FA method (src/lib/server/two-factor-method.ts). */
export const fetchTwoFactorStatus = () => unwrap(authClient.$fetch<TwoFactorStatus>("/two-factor/status"));

/** Moves the signed-in user from the authenticator app to e-mailed codes. */
export const switchToEmailCodes = (password: string, code: string) =>
  authClient.$fetch<{ status: boolean }, { code?: string; message?: string }>("/two-factor/switch-to-email", { method: "POST", body: { password, code } });

// Better Auth returns English messages; show Turkish ones for the cases users can trigger.
const ERROR_MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "E-posta veya şifre hatalı.",
  USER_ALREADY_EXISTS: "Bu e-posta ile kayıtlı bir hesap zaten var.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Bu e-posta ile kayıtlı bir hesap zaten var.",
  INVALID_EMAIL: "Geçerli bir e-posta adresi girin.",
  INVALID_PASSWORD: "Mevcut şifre hatalı.",
  PASSWORD_TOO_SHORT: "Şifre en az 8 karakter olmalı.",
  PASSWORD_TOO_LONG: "Şifre çok uzun.",
  SESSION_EXPIRED: "Güvenlik için tekrar giriş yapın.",
  INVALID_CODE: "Kod hatalı. Lütfen kontrol edip tekrar deneyin.",
  INVALID_TWO_FACTOR_COOKIE: "Doğrulama süresi doldu. Lütfen yeniden giriş yapın.",
  INVALID_BACKUP_CODE: "Yedek kod hatalı ya da daha önce kullanılmış.",
  TWO_FACTOR_NOT_ENABLED: "Önce iki adımlı doğrulamayı kurun.",
  BACKUP_CODES_NOT_ENABLED: "Bu hesap için yedek kod oluşturulmamış. E-postanıza gelen kodu kullanın.",
  OTP_HAS_EXPIRED: "Kodun süresi doldu. Yeni kod isteyin.",
  TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE: "Çok fazla hatalı deneme. Yeni kod isteyin.",
  EMAIL_NOT_VERIFIED: "E-posta adresiniz henüz doğrulanmadı. Size yeni bir doğrulama bağlantısı gönderdik.",
  TOKEN_EXPIRED: "Bağlantının süresi dolmuş. Yeni bir bağlantı isteyin.",
  INVALID_TOKEN: "Bağlantının süresi dolmuş ya da daha önce kullanılmış. Yeni bir bağlantı isteyin.",
};

const TOO_MANY_REQUESTS = "Çok fazla deneme yapıldı. Lütfen birkaç dakika sonra tekrar deneyin.";

/** Turkish text for a Better Auth client error. */
export function authErrorText(error: { code?: string; message?: string; status?: number }, fallback: string): string {
  if (error.status === 429) return TOO_MANY_REQUESTS;
  return (error.code && ERROR_MESSAGES[error.code]) || error.message || fallback;
}

/** Client call option: tells how many seconds to wait when the server answers "too many requests". */
export const onRateLimited = (wait: (seconds: number) => void) => ({
  onError: ({ response }: { response: Response }) => {
    if (response.status === 429) wait(Number(response.headers.get("X-Retry-After")) || 60);
  },
});

/** Returns the data of a Better Auth client call, or throws its error so pages can show it. */
export async function unwrap<T>(
  request: Promise<{ data: T | null; error: { code?: string; message?: string; status?: number } | null }>,
): Promise<T> {
  const { data, error } = await request;
  if (error) throw new Error(authErrorText(error, "İşlem başarısız."));
  return data as T;
}
