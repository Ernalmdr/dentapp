import { describe, expect, it } from "vitest";
import { describeTooth, toothViews, toothWorkOf, type ChartFinding, type ChartTreatment } from "../odontogram";
import { surfaceCode, surfaceName, toothName } from "../teeth";
import { DEFAULT_TREATMENTS } from "../treatment-catalog";

describe("toothWorkOf", () => {
  it("knows the look of every per-tooth treatment in the default catalog", () => {
    const works = Object.fromEntries(DEFAULT_TREATMENTS.map((t) => [t.name, toothWorkOf(t.name)]));
    expect(works).toEqual({
      "Diş Çekimi (Tek Köklü)": "cekim",
      "Komplikasyonlu Diş Çekimi": "cekim",
      "Gömülü Diş Operasyonu (Yarı Kemik)": "cekim",
      "Gömülü Diş Operasyonu (Kemik Retansiyonlu)": "cekim",
      "Kemik Grefti ve Membran Uygulaması": null,
      "Apikal Rezeksiyon (Kök Ucu Cerrahi)": "kokUcu",
      "Kanal Tedavisi (Tek Kanal)": "kanal",
      "Kanal Tedavisi (İki Kanal)": "kanal",
      "Kanal Tedavisi (Üç ve Fazla Kanal)": "kanal",
      "Kanal Yenileme (Retreatment)": "kanal",
      "Kompozit Dolgu (Tek Yüzlü)": "dolgu",
      "Kompozit Dolgu (İki Yüzlü)": "dolgu",
      "Kompozit Dolgu (Üç Yüzlü - MOD)": "dolgu",
      "Kuafaj (Direkt / İndirekt Pulpa Koruma)": null,
      "Zirkonyum Kron Kaplama (Üye Başı)": "kron",
      "Tam Seramik (E-max) Kron Kaplama": "kron",
      "Porselen Lamine (Veneer)": "lamine",
      "Total / Parsiyel Protez (Tek Çene)": null,
      "Diş Taşı Temizliği (Detertraj)": null,
      "Subgingival Küretaj (Dört Kadran)": null,
      "Gingivektomi & Gingivoplasti": null,
      "Ofis Tipi Diş Beyazlatma (Bleaching)": null,
      "Ev Tipi Beyazlatma (Plak ve Jel)": null,
      "Kompozit Bonding (Estetik Tasarım)": "dolgu",
    });
  });

  it("is not misled by names that only look alike", () => {
    expect(toothWorkOf("İMPLANT Uygulaması")).toBe("implant");
    expect(toothWorkOf("İmplant Üstü Zirkonyum Kron")).toBe("kron");
    expect(toothWorkOf("Panoramik Röntgen Çekimi")).toBeNull();
    expect(toothWorkOf("Kron Boyu Uzatma")).toBeNull();
    expect(toothWorkOf("Kronik Periodontitis Tedavisi")).toBeNull();
    expect(toothWorkOf("Kron Sökümü")).toBeNull();
  });
});

describe("toothViews", () => {
  const treatment = (name: string, over: Partial<ChartTreatment> = {}): ChartTreatment => ({
    toothNo: 36,
    name,
    status: "Tamamlandı",
    createdAt: "2026-12-01T09:00:00Z",
    completedAt: "2026-12-10T09:00:00Z",
    ...over,
  });
  const finding = (over: Partial<ChartFinding>): ChartFinding => ({
    toothNo: 36,
    surface: null,
    finding: "Çürük",
    foundOn: "2026-12-01",
    ...over,
  });
  const labels = (treatments: ChartTreatment[], findings: ChartFinding[] = []) => {
    const view = toothViews(treatments, findings).get(36);
    return view ? describeTooth(view) : [];
  };

  it("keeps unfinished work apart from completed work", () => {
    expect(labels([treatment("Diş Çekimi", { status: "Planlandı" })])).toEqual(["Çekim (Planlanan)"]);
    expect(labels([treatment("Kanal Tedavisi", { status: "Devam Ediyor" })])).toEqual(["Kanal Tedavisi (Planlanan)"]);
    expect(labels([treatment("Kanal Tedavisi", { status: "İptal" })])).toEqual([]);
    expect(labels([treatment("Kanal Tedavisi"), treatment("Zirkonyum Kron", { status: "Onaylandı" })])).toEqual([
      "Kanal Tedavisi",
      "Kron (Planlanan)",
    ]);
  });

  it("draws a filling on its surfaces and lets it cover the decay found before", () => {
    const decay = [finding({ surface: "M" }), finding({ surface: "D" })];
    const view = toothViews([treatment("Kompozit Dolgu", { surfaces: ["M", "O"] })], decay).get(36)!;
    expect([...view.filled]).toEqual(["M", "O"]);
    expect([...view.decay]).toEqual(["D"]);
  });

  it("draws a filling without recorded surfaces on the chewing surface", () => {
    expect([...toothViews([treatment("Kompozit Dolgu")], []).get(36)!.filled]).toEqual(["O"]);
  });

  it("shows decay found after the filling", () => {
    const view = toothViews([treatment("Kompozit Dolgu", { surfaces: ["O"] })], [finding({ surface: "O", foundOn: "2026-12-20" })]).get(36)!;
    expect([...view.decay]).toEqual(["O"]);
  });

  it("clears earlier work with an extraction, and fills the gap with an implant", () => {
    const work = [treatment("Kanal Tedavisi"), treatment("Diş Çekimi", { completedAt: "2026-12-12T09:00:00Z" })];
    expect(labels(work)).toEqual(["Eksik Diş"]);
    const implant = treatment("İmplant", { completedAt: "2026-12-15T09:00:00Z" });
    expect(labels([...work, implant])).toEqual(["İmplant"]);
    expect(labels([...work, implant, treatment("Zirkonyum Kron", { completedAt: "2026-12-18T09:00:00Z" })])).toEqual(["İmplant", "Kron"]);
  });

  it("takes a crown on an implant as proof of the implant", () => {
    expect(labels([treatment("İmplant Üstü Kron")], [finding({ finding: "Eksik" })])).toEqual(["İmplant", "Kron"]);
  });

  it("ignores removed findings and marks treatments it cannot draw", () => {
    expect(labels([], [finding({ surface: "O", removedAt: "2026-12-02T10:00:00Z" })])).toEqual([]);
    expect(labels([treatment("Kuafaj")])).toEqual(["Diğer İşlem"]);
  });
});

describe("tooth names", () => {
  it("names teeth and surfaces by their place in the mouth", () => {
    expect(toothName(46)).toBe("Sağ Alt 1. Molar");
    expect(toothName(61)).toBe("Sol Üst Santral Süt Kesici");
    expect(surfaceName(11, "O")).toBe("İnsizal");
    expect(surfaceName(26, "L")).toBe("Palatinal");
    expect(surfaceCode(["D", "O", "M"])).toBe("MOD");
  });
});
