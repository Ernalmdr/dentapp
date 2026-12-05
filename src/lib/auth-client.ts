import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields, organizationClient } from "better-auth/client/plugins";
import type { auth } from "@/lib/server/auth";
import { ac, roles } from "@/lib/permissions";

export const authClient = createAuthClient({
  plugins: [inferAdditionalFields<typeof auth>(), organizationClient({ ac, roles })],
});

/** Turkish text for the Better Auth errors that users can trigger from the settings pages. */
const ERROR_MESSAGES: Record<string, string> = {
  INVALID_PASSWORD: "Mevcut şifre hatalı.",
  PASSWORD_TOO_SHORT: "Yeni şifre en az 8 karakter olmalı.",
  PASSWORD_TOO_LONG: "Yeni şifre çok uzun.",
  SESSION_EXPIRED: "Güvenlik için tekrar giriş yapın.",
};

/** Returns the data of a Better Auth client call, or throws its error so pages can show it. */
export async function unwrap<T>(
  request: Promise<{ data: T | null; error: { code?: string; message?: string } | null }>,
): Promise<T> {
  const { data, error } = await request;
  if (error) throw new Error((error.code && ERROR_MESSAGES[error.code]) || error.message || "İşlem başarısız.");
  return data as T;
}
