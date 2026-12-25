import { foldSearch } from "../search-text";

// Takes identifiers out of text before it goes to a model. This lowers the risk but does not make the text
// anonymous: a relative's name or an unusual story can still point to the patient.

const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/g;
const TC_NO = /(?<!\d)[1-9]\d{10}(?!\d)/g;
const PHONE = /(?<!\d)(?:\+?90[\s-]?|0)?\(?[2-5]\d{2}\)?[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}(?!\d)/g;

/** A name this long is also found with a suffix written without an apostrophe ("Mahirin"). */
const MIN_STEM = 4;
const MAX_SUFFIX = 4;

/** `names`: words to hide, such as the patient's first and last names. */
export function redact(text: string, names: string[]): string {
  const hidden = new Set(names.flatMap((n) => foldSearch(n).split(/\s+/)).filter((n) => n.length > 1));
  const isName = (word: string) => {
    const folded = foldSearch(word);
    if (hidden.has(folded)) return true;
    return [...hidden].some((n) => n.length >= MIN_STEM && folded.startsWith(n) && folded.length - n.length <= MAX_SUFFIX);
  };
  return text
    .replace(EMAIL, "[e-posta]")
    .replace(TC_NO, "[kimlik no]")
    .replace(PHONE, "[telefon]")
    .replace(/\p{L}+/gu, (word) => (isName(word) ? "[ad]" : word));
}
