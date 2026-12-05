// Treatment catalog types and the default TDB 2026 list every new clinic starts with.

export const TREATMENT_CATEGORIES = [
  "Cerrahi",
  "Endodonti",
  "Restoratif",
  "Protez",
  "Periodontoloji",
  "Estetik",
] as const;

export const CURRENCIES = ["TRY", "USD", "EUR", "GBP"] as const;

export type TreatmentCategory = (typeof TREATMENT_CATEGORIES)[number];

export interface TreatmentItem {
  id: string;
  name: string;
  category: TreatmentCategory;
  tdbCode: string;
  /** Price in lira (the API stores kuruş). */
  price: number;
  currency: string;
  durationMinutes?: number;
  vatPercent?: number;
  description?: string;
}

// Currency defaults to TRY.
export const DEFAULT_TREATMENTS: Omit<TreatmentItem, "id" | "currency">[] = [
  // Cerrahi
  { name: "Diş Çekimi (Tek Köklü)", category: "Cerrahi", tdbCode: "TDB-1001", price: 650, durationMinutes: 20 },
  { name: "Komplikasyonlu Diş Çekimi", category: "Cerrahi", tdbCode: "TDB-1002", price: 1200, durationMinutes: 35 },
  { name: "Gömülü Diş Operasyonu (Yarı Kemik)", category: "Cerrahi", tdbCode: "TDB-1003", price: 2400, durationMinutes: 45 },
  { name: "Gömülü Diş Operasyonu (Kemik Retansiyonlu)", category: "Cerrahi", tdbCode: "TDB-1004", price: 3800, durationMinutes: 60 },
  { name: "Kemik Grefti ve Membran Uygulaması", category: "Cerrahi", tdbCode: "TDB-1005", price: 5500, durationMinutes: 50 },
  { name: "Apikal Rezeksiyon (Kök Ucu Cerrahi)", category: "Cerrahi", tdbCode: "TDB-1006", price: 3200, durationMinutes: 45 },

  // Endodonti
  { name: "Kanal Tedavisi (Tek Kanal)", category: "Endodonti", tdbCode: "TDB-2001", price: 2200, durationMinutes: 40 },
  { name: "Kanal Tedavisi (İki Kanal)", category: "Endodonti", tdbCode: "TDB-2002", price: 3400, durationMinutes: 50 },
  { name: "Kanal Tedavisi (Üç ve Fazla Kanal)", category: "Endodonti", tdbCode: "TDB-2003", price: 4800, durationMinutes: 60 },
  { name: "Kanal Yenileme (Retreatment)", category: "Endodonti", tdbCode: "TDB-2004", price: 5400, durationMinutes: 75 },

  // Restoratif
  { name: "Kompozit Dolgu (Tek Yüzlü)", category: "Restoratif", tdbCode: "TDB-3001", price: 1100, durationMinutes: 30 },
  { name: "Kompozit Dolgu (İki Yüzlü)", category: "Restoratif", tdbCode: "TDB-3002", price: 1500, durationMinutes: 40 },
  { name: "Kompozit Dolgu (Üç Yüzlü - MOD)", category: "Restoratif", tdbCode: "TDB-3003", price: 1950, durationMinutes: 50 },
  { name: "Kuafaj (Direkt / İndirekt Pulpa Koruma)", category: "Restoratif", tdbCode: "TDB-3004", price: 650, durationMinutes: 20 },

  // Protez
  { name: "Zirkonyum Kron Kaplama (Üye Başı)", category: "Protez", tdbCode: "TDB-4001", price: 6500, durationMinutes: 45 },
  { name: "Tam Seramik (E-max) Kron Kaplama", category: "Protez", tdbCode: "TDB-4002", price: 7800, durationMinutes: 45 },
  { name: "Porselen Lamine (Veneer)", category: "Protez", tdbCode: "TDB-4003", price: 8500, durationMinutes: 60 },
  { name: "Total / Parsiyel Protez (Tek Çene)", category: "Protez", tdbCode: "TDB-4004", price: 16500, durationMinutes: 60 },

  // Periodontoloji
  { name: "Diş Taşı Temizliği (Detertraj)", category: "Periodontoloji", tdbCode: "TDB-5001", price: 1200, durationMinutes: 30 },
  { name: "Subgingival Küretaj (Dört Kadran)", category: "Periodontoloji", tdbCode: "TDB-5002", price: 4200, durationMinutes: 60 },
  { name: "Gingivektomi & Gingivoplasti", category: "Periodontoloji", tdbCode: "TDB-5003", price: 2800, durationMinutes: 40 },

  // Estetik
  { name: "Ofis Tipi Diş Beyazlatma (Bleaching)", category: "Estetik", tdbCode: "TDB-6001", price: 5500, durationMinutes: 60 },
  { name: "Ev Tipi Beyazlatma (Plak ve Jel)", category: "Estetik", tdbCode: "TDB-6002", price: 3200, durationMinutes: 20 },
  { name: "Kompozit Bonding (Estetik Tasarım)", category: "Estetik", tdbCode: "TDB-6003", price: 2900, durationMinutes: 45 },
];
