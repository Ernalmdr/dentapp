/** Unique, URL-safe clinic slug; the clinic name itself stays editable. */
export const clinicSlug = (name: string) =>
  `${name
    .toLocaleLowerCase("tr")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ı/g, "i")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40)}-${crypto.randomUUID().slice(0, 6)}`;
