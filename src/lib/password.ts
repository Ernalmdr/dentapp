/** Same limit as `minPasswordLength` in src/lib/server/auth.ts. */
export const MIN_PASSWORD_LENGTH = 8;

/** Only the first rule is enforced; the others make a password stronger. */
export const PASSWORD_RULES: { label: string; required?: boolean; test: (password: string) => boolean }[] = [
  { label: `En Az ${MIN_PASSWORD_LENGTH} Karakter`, required: true, test: (p) => p.length >= MIN_PASSWORD_LENGTH },
  { label: "Büyük ve Küçük Harf", test: (p) => /\p{Ll}/u.test(p) && /\p{Lu}/u.test(p) },
  { label: "En Az Bir Rakam", test: (p) => /\d/.test(p) },
  { label: "En Az Bir Özel Karakter (!, ?, # …)", test: (p) => /[^\p{L}\d\s]/u.test(p) },
];

/** Strength from 0 (empty) to 4: the number of rules met, but always weak while it is too short. */
export function passwordScore(password: string): number {
  if (!password) return 0;
  if (password.length < MIN_PASSWORD_LENGTH) return 1;
  return PASSWORD_RULES.filter((rule) => rule.test(password)).length;
}
