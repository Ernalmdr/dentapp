/** The medicine list of the Reçete page: built-in names plus the ones the clinic adds. */

export const MEDICINE_CATEGORIES = ["Antibiyotik", "Ağrı Kesici", "Gargara", "Diğer"] as const;

export interface Medicine {
  /** Name, strength and pack, as printed on the prescription. */
  name: string;
  category: (typeof MEDICINE_CATEGORIES)[number];
  /** Filled in when it is added to a prescription; the dentist can change both. */
  usage?: string;
  description?: string;
}

const antibiotic = (name: string): Medicine => ({ name, category: "Antibiyotik" });
const painkiller = (name: string): Medicine => ({ name, category: "Ağrı Kesici" });
const other = (name: string): Medicine => ({ name, category: "Diğer" });

export const BUILT_IN_MEDICINES: readonly Medicine[] = [
  painkiller("Advil Liquigel 200 mg 20 kapsül"),
  other("Atofel 5 gr jel"),
  other("Aklovir %5 Krem 10 gr."),
  antibiotic("Aksef 500 mg 14 tb."),
  antibiotic("Aksef 500 mg 20 tb."),
  antibiotic("Aksef 750 mg İm enj. toz içeren 1 flakon"),
  other("Allerset 10 mg film kaplı tablet (20 tablet)"),
  antibiotic("Amoksina 1000 mg 14 tablet"),
  antibiotic("Augmentin BID 1000 mg 14 tablet"),
  painkiller("Cataflam 50 mg 20 draje"),
  painkiller("Dikloron 75 mg 2 ml 3 ampül"),
  painkiller("Dolorex 400 mg 20 tablet"),
  antibiotic("Flagyl 500 mg 20 film tablet"),
  painkiller("İbufen 400 mg 30 tablet"),
  painkiller("Majezik 100 mg 30 film tablet"),
  other("Metpamid 10 mg 30 tablet"),
  painkiller("Nurofen 400 mg 20 kapsül"),
  painkiller("Oki 100 mg granül"),
  painkiller("Parol 500 mg 20 tablet"),
  painkiller("Voltaren 75 mg 3 ml 5 ampül"),
];

export const sameMedicine = (a: string, b: string): boolean => a.trim().toLocaleLowerCase("tr-TR") === b.trim().toLocaleLowerCase("tr-TR");
