import type { PrintDocumentData } from "@/components/modals/ModalContext";

export interface ChecklistTask {
  id: string;
  text: string;
  completed: boolean;
  role: "Klinik Asistanı" | "Sterilizasyon Sorumlusu" | "Tedavi Hekimi" | "Tüm Ekip";
}

export interface AssistantProtocol {
  id: string;
  title: string;
  category: "Sterilizasyon" | "Cerrahi Hazırlık" | "Endodonti" | "Klinik Açılış/Kapanış" | "Acil Yönetim";
  role: "Klinik Asistanı" | "Sterilizasyon Sorumlusu" | "Tedavi Hekimi" | "Tüm Ekip";
  estimatedTime: string;
  priority: "Kritik" | "Yüksek" | "Standart";
  description: string;
  checklist: ChecklistTask[];
  sterileInstruments: string[];
  safetyWarnings: string[];
}

export const ASSISTANT_PROTOCOLS: readonly AssistantProtocol[] = [
  {
    id: "prot-1",
    title: "Günlük Ünit Açılış & Dezenfeksiyon Kontrolü",
    category: "Klinik Açılış/Kapanış",
    role: "Klinik Asistanı",
    estimatedTime: "15 dk",
    priority: "Kritik",
    description: "Klinik mesaisi başlamadan önce ünit su hatlarının tahliyesi, emme sistemleri, reflektör ve yüzey dezenfeksiyonu protokolü.",
    checklist: [
      { id: "c1-1", text: "Ana su ve hava kompresör vanasını açın; ünit su basıncını (2.2 - 2.5 bar) kontrol edin.", completed: true, role: "Klinik Asistanı" },
      { id: "c1-2", text: "Türbin ve mikromotor su hatlarını 2 dakika boyunca lavaboya boşaltarak flush yapın.", completed: true, role: "Klinik Asistanı" },
      { id: "c1-3", text: "Cerrahi aspiratör filtresini kontrol edin; dezenfektanlı solüsyon çekin.", completed: true, role: "Klinik Asistanı" },
      { id: "c1-4", text: "Reflektör tutamaklarına ve tabla tutamaklarına tek kullanımlık bariyer kılıfları takın.", completed: false, role: "Klinik Asistanı" },
      { id: "c1-5", text: "Yüzey dezenfektanı ile hasta koltuğu ve hekim taburesini silin.", completed: false, role: "Klinik Asistanı" },
    ],
    sterileInstruments: ["Tek kullanımlık bariyer rulosu", "Yüzey dezenfeksiyon mendili", "Aspiratör dezenfektanı"],
    safetyWarnings: [
      "Su hatlarında biofilm oluşumunu engellemek için her sabah mutlaka 2 dk flush yapılmalıdır.",
      "Elektronik ekranlara direkt sprey sıkmayınız, mendile sıkarak siliniz.",
    ],
  },
  {
    id: "prot-2",
    title: "Otoklav & B Sınıfı Sterilizasyon Standart Protokolü",
    category: "Sterilizasyon",
    role: "Sterilizasyon Sorumlusu",
    estimatedTime: "45 dk",
    priority: "Kritik",
    description: "Aletlerin ultrasonik banyodan geçirilmesi, kurutulması, poşetlenmesi, Bowie-Dick testi ve 134°C B sınıfı otoklav döngüsü.",
    checklist: [
      { id: "c2-1", text: "Aletleri enzimatik solüsyonda 10 dk bekletip ultrasonik banyoda temizleyin.", completed: true, role: "Sterilizasyon Sorumlusu" },
      { id: "c2-2", text: "Aletleri durulayıp hava tabancası ile tamamen kurutun (nem paslanmaya yol açar).", completed: true, role: "Sterilizasyon Sorumlusu" },
      { id: "c2-3", text: "Her poşete indikatör şeridi koyun, termal yapıştırma ile hava sızdırmaz kapatın.", completed: true, role: "Sterilizasyon Sorumlusu" },
      { id: "c2-4", text: "Günün ilk döngüsünden önce Bowie-Dick / Helix buhar penetrasyon testini yapın.", completed: true, role: "Sterilizasyon Sorumlusu" },
      { id: "c2-5", text: "134°C Prion/Hassas programını başlatın; döngü bittiğinde veri fişini dijital arşive işleyin.", completed: false, role: "Sterilizasyon Sorumlusu" },
    ],
    sterileInstruments: ["B-Sınıfı Otoklav", "Termal Poşetleme Cihazı", "Helix Test Kiti", "Enzimatik Yıkama Solüsyonu"],
    safetyWarnings: [
      "Poşetleri üst üste yığmayınız, aralarında buhar sirkülasyonu için 1 cm mesafe bırakınız.",
      "Nemli çıkan poşetler kontamine kabul edilir ve döngü tekrarlanmalıdır.",
    ],
  },
  {
    id: "prot-3",
    title: "İmplant Cerrahisi Steril Masa ve Drapaj Hazırlığı",
    category: "Cerrahi Hazırlık",
    role: "Klinik Asistanı",
    estimatedTime: "20 dk",
    priority: "Kritik",
    description: "İmplant cerrahisi öncesinde hekim ve hasta steril drapajı, fizyodispenser kalibrasyonu ve cerrahi set dizilimi.",
    checklist: [
      { id: "c3-1", text: "Cerrahi masayı dezenfekte edip steril yeşil örtü ile çift kat drapeleyin.", completed: true, role: "Klinik Asistanı" },
      { id: "c3-2", text: "Fizyodispenser serum hortumunu steril teknisyene dokunmadan aseptik teknikle takın.", completed: false, role: "Klinik Asistanı" },
      { id: "c3-3", text: "İmplant cerrahi kasetini açın; frezlerin aşınma ve keskinlik durumunu gözden geçirin.", completed: false, role: "Klinik Asistanı" },
      { id: "c3-4", text: "Hastaya klorheksidinli (%0.2) gargara yaptırıp cerrahi delikli steril örtü ile örtün.", completed: false, role: "Klinik Asistanı" },
      { id: "c3-5", text: "İstenen çap ve boydaki implant kutularını açmadan tabla yanına hazır edin.", completed: false, role: "Klinik Asistanı" },
    ],
    sterileInstruments: ["Fizyodispenser ve Angldurva", "Steril Cerrahi Önlükler & Eldivenler", "Cerrahi Aspiratör Uçları", "Greft Çanağı & Pres"],
    safetyWarnings: [
      "Steril masa hazırlandıktan sonra asistan asla maskesiz ve eldivensiz alana yaklaşamaz.",
      "İmplant tüpünü sadece hekim steril pensetle almalıdır; titanyum yüzeye el değmemelidir.",
    ],
  },
  {
    id: "prot-4",
    title: "Kanal Tedavisi (Endodonti) Tepsi ve Kofferdam Protokolü",
    category: "Endodonti",
    role: "Klinik Asistanı",
    estimatedTime: "10 dk",
    priority: "Yüksek",
    description: "Kanal eğeleri (NiTi rotary), apeks bulucu, sodyum hipoklorit (NaOCl) irrigasyon enjektörleri ve lastik örtü (rubber dam) hazırlığı.",
    checklist: [
      { id: "c4-1", text: "Diş numarasına uygun rubber dam klempi, delme pensi ve taşıyıcı forsepsi hazırlayın.", completed: true, role: "Klinik Asistanı" },
      { id: "c4-2", text: "Endomotor tork ve devir ayarlarını kullanılacak NiTi eğe sistemine göre ayarlayın.", completed: true, role: "Klinik Asistanı" },
      { id: "c4-3", text: "%5.25 NaOCl ve %17 EDTA irrigasyon enjektörlerine side-vented uçlar takıp etiketleyin.", completed: true, role: "Klinik Asistanı" },
      { id: "c4-4", text: "Apeks bulucunun dudak kancasını ve eğe tutucusunu steril paketten çıkarın.", completed: false, role: "Klinik Asistanı" },
      { id: "c4-5", text: "Guta-perka ve kağıt konları (paper point) steril petri kabına dizin.", completed: false, role: "Klinik Asistanı" },
    ],
    sterileInstruments: ["Rubber Dam Kiti", "Endomotor", "Apeks Bulucu", "Rotary NiTi Eğeler"],
    safetyWarnings: [
      "NaOCl enjektörlerini asla normal serum veya anestezi enjektörleriyle karıştırmayınız; renkli bantla kodlayınız.",
      "Kofferdam olmadan kanal tedavisi çapraz enfeksiyon ve alet aspirasyonu riski taşır.",
    ],
  },
  {
    id: "prot-5",
    title: "Medikal Acil Durum & Mavi Kod Çantası Kontrolü",
    category: "Acil Yönetim",
    role: "Tüm Ekip",
    estimatedTime: "10 dk",
    priority: "Kritik",
    description: "Klinik içi senkop, alerjik reaksiyon, anafilaksi veya hipoglisemi durumlarında kullanılan acil ilaç çantası ve oksijen tüpü haftalık denetimi.",
    checklist: [
      { id: "c5-1", text: "Medikal oksijen tüpünün manometre basıncını (min 100 bar) ve maske hortumlarını kontrol edin.", completed: true, role: "Tüm Ekip" },
      { id: "c5-2", text: "Adrenalin (Epinefrin 1 mg/ml) ampullerin son kullanma tarihlerini kontrol edin.", completed: true, role: "Tüm Ekip" },
      { id: "c5-3", text: "Antihistaminik (Avil) ve kortikosteroid (Dekort) ampullerini tam sayıda teyit edin.", completed: true, role: "Tüm Ekip" },
      { id: "c5-4", text: "Otomatik Eksternal Defibrilatör (OED / AED) batarya ve elektrot ped durumunu test edin.", completed: true, role: "Tüm Ekip" },
      { id: "c5-5", text: "Glukometre (şeker ölçüm cihazı) striptest ve lansetlerini hazır bulundurun.", completed: true, role: "Tüm Ekip" },
    ],
    sterileInstruments: ["Oksijen Tüpü ve Ambü", "OED Defibrilatör", "Acil İlaç Kiti", "Tansiyon Aleti & Pulse Oksimetre"],
    safetyWarnings: [
      "Acil ilaç çantasının anahtarı daima asistan bankosunun altındaki sabit kutuda kilitli olmadan durmalıdır.",
      "Herhangi bir ilaç kullanıldığında 24 saat içinde yerine yenisi konmalıdır.",
    ],
  },
];

/** The printed checklist of a protocol. */
export const protocolPrintData = (protocol: AssistantProtocol): Omit<PrintDocumentData, "isOpen"> => ({
  type: "info",
  title: protocol.title,
  patientName: "",
  date: new Date().toLocaleDateString("tr-TR"),
  extraInfo: {
    "Kategori": protocol.category,
    "Sorumlu Rol": protocol.role,
    "Öncelik": protocol.priority,
    "Tahmini Süre": protocol.estimatedTime,
  },
  paragraphs: [protocol.description],
  items: [
    { name: "Gerekli Alet ve Ekipman", detail: protocol.sterileInstruments.join(", ") },
    ...protocol.checklist.map((task, i) => ({ name: `Adım ${i + 1}`, detail: task.text })),
    ...protocol.safetyWarnings.map((warning) => ({ name: "Güvenlik Uyarısı", detail: warning })),
  ],
});
