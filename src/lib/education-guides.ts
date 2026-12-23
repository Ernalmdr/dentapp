import type { PrintDocumentData } from "@/components/modals/ModalContext";

export const GUIDE_CATEGORIES = ["Cerrahi Sonrası", "Ağız Bakımı", "Ortodonti", "Pedodonti", "Estetik"] as const;

export interface EducationGuide {
  id: string;
  title: string;
  category: (typeof GUIDE_CATEGORIES)[number];
  targetAudience: string;
  summary: string;
  importantRules: string[];
  steps: { title: string; desc: string }[];
  warningNote?: string;
}

export const EDUCATION_GUIDES: readonly EducationGuide[] = [
  {
    id: "g-1",
    title: "Dental İmplant Sonrası İlk 48 Saat Bakım Rehberi",
    category: "Cerrahi Sonrası",
    targetAudience: "İmplant Cerrahisi Olan Hastalar",
    summary: "Cerrahi bölgenin pıhtı stabilitesini korumak, ödemi kontrol altına almak ve enfeksiyon riskini önlemek için kritik ilk 48 saat yönergeleri.",
    importantRules: [
      "İlk 24 saat kesinlikle tükürmeyin ve ağzınızı çalkalamayın.",
      "Operasyon bölgesine 15 dk aralıklarla dışarıdan soğuk buz kompresi yapın.",
      "İlk 3 gün çok sıcak, sert veya taneli gıdalardan uzak durun.",
    ],
    steps: [
      { title: "1. Tampon ve Pıhtılaşma", desc: "Cerrahi sonrası yerleştirilen steril gazlı bezi 30-45 dakika sıkıca ısırın. Sızıntı şeklindeki pembe kanama normaldir." },
      { title: "2. Beslenme ve Sıvı Tüketimi", desc: "Anestezi etkisi tamamen geçene kadar çiğneme yapmayın. Ilık ve yumuşak çorba, püre, yoğurt tüketin. Pipet kullanmayın." },
      { title: "3. İlaç ve Ağrı Yönetimi", desc: "Hekiminizin reçete ettiği antibiyotik ve anti-enflamatuar ağrı kesicileri saatine uygun eksiksiz kullanın." },
      { title: "4. Hijyen ve Fırçalama", desc: "Operasyon bölgesi hariç diğer dişlerinizi yumuşak fırça ile temizleyin. 24 saat sonra hekimin önerdiği gargara ile pasif çalkalama yapın." }
    ],
    warningNote: "Aşırı zonklayıcı ağrı, durmayan kanama veya 38°C üstü ateş durumunda derhal kliniğimizi arayınız.",
  },
  {
    id: "g-2",
    title: "Doğru Diş Fırçalama ve Arayüz Temizliği Standardı",
    category: "Ağız Bakımı",
    targetAudience: "Tüm Yetişkin ve Genç Hastalar",
    summary: "Plak ve tartar oluşumunu engelleyen 45 derecelik modifiye Bass fırçalama tekniği, diş ipi ve arayüz fırçası kullanım prensipleri.",
    importantRules: [
      "Günde en az 2 kez, minimum 2 dakika süreyle fırçalayın.",
      "Fırçayı diş etine 45 derece açıyla yerleştirip süpürme hareketi yapın.",
      "Diş ipi veya arayüz fırçasını fırçalamadan önce mutlaka uygulayın.",
    ],
    steps: [
      { title: "1. Açı ve Tutuş", desc: "Yumuşak veya orta kıllı fırçanızı diş ile diş etinin birleştiği hatta 45° eğimle yerleştirin." },
      { title: "2. Dairesel ve Süpürme Hareketi", desc: "Kırmızıdan beyaza (diş etinden dişe doğru) dairesel ve süpürme vibrasyonlarıyla her bölgeye 10 saniye ayırın." },
      { title: "3. Çiğneme Yüzeyleri", desc: "Azı dişlerinin çiğneyici girintilerini ileri-geri hareketlerle fırçalayarak gıda artıklarını uzaklaştırın." },
      { title: "4. Dil Temizliği", desc: "Ağız kokusunu önlemek için dil yüzeyini arkadan öne doğru özel dil sıyırıcı veya fırça yardımıyla nazikçe temizleyin." }
    ],
    warningNote: "Sert fırçalamak diş minesini aşındırır ve diş eti çekilmesine yol açar; basınç uygulamayın.",
  },
  {
    id: "g-3",
    title: "Ortodontik Braket ve Şeffaf Plak (Aligner) Kullanım Kuralları",
    category: "Ortodonti",
    targetAudience: "Braket veya Şeffaf Plak Kullananlar",
    summary: "Braket kopmalarını önleme, şeffaf plakların günde 20-22 saat kesintisiz kullanımı ve aparey hijyeni kılavuzu.",
    importantRules: [
      "Şeffaf plakları sadece yemek yerken ve sıcak içecek içerken çıkarın.",
      "Sert kabuklu fındık, zeytin çekirdeği ve yapışkan sakız kesinlikle yasaktır.",
      "Her yemek sonrası plakları takmadan önce dişlerinizi mutlaka fırçalayın.",
    ],
    steps: [
      { title: "1. Plak Takma & Çıkarma", desc: "Plakları önce ön dişlerden oturtup parmaklarınızla azılara doğru bastırın. Asla ısırarak yerine oturtmayın." },
      { title: "2. Günlük Süre Disiplini", desc: "Tedavinin planlanan sürede bitmesi için günde minimum 21-22 saat ağızda kalmalıdır." },
      { title: "3. Braket Acil Durumları", desc: "Tel batması veya braket batmasında hekiminizin verdiği ortodontik koruyucu mumu ilgili bölgeye yapıştırın." },
      { title: "4. Plak Temizliği", desc: "Plakları ılık su ve sıvı sabunla fırçalayarak temizleyin. Sıcak su plakların formunu bozar." }
    ],
    warningNote: "Kopan braketler diş hareketini durdurur ve tedavi süresini uzatır, kopma anında kliniğe haber verin.",
  },
  {
    id: "g-4",
    title: "20 Yaş (Gömülü Diş) Çekimi Sonrası Beslenme ve İyileşme",
    category: "Cerrahi Sonrası",
    targetAudience: "Çene Cerrahisi & Çekim Hastaları",
    summary: "Çekim boşluğunda alveolar osteit (kuru soket) oluşmasını engelleyen pıhtı koruma stratejileri ve menü önerileri.",
    importantRules: [
      "İlk 48 saat sigara ve alkol tüketimi kesinlikle yasaktır.",
      "Tükürme refleksi çekim yuvasındaki pıhtıyı söker, pıhtı yoksa kuru soket olur.",
      "Yemekleri operasyonun yapılmadığı karşı çene tarafıyla çiğneyin.",
    ],
    steps: [
      { title: "1. İlk Gün Beslenme", desc: "Oda sıcaklığında yoğurt, puding, blenderize çorba, muz püresi ve bol su tüketin." },
      { title: "2. Çene Egzersizi", desc: "Kas spazmını (trismus) önlemek için ertesi günden itibaren hafif ağız açma-kapama egzersizleri yapın." },
      { title: "3. Dikişlerin Alınması", desc: "Emilmeyen dikişler cerrahiden 7-10 gün sonra randevunuzda alınacaktır." }
    ],
    warningNote: "Çekimden 3-4 gün sonra aniden başlayan şiddetli kulak/baş ağrısı kuru soket belirtisi olabilir, hekime başvurun.",
  },
  {
    id: "g-5",
    title: "Ofis Tipi Diş Beyazlatma (Bleaching) Sonrası Beyaz Diyet",
    category: "Estetik",
    targetAudience: "Bleaching & Estetik Gülüş Hastaları",
    summary: "Beyazlatma sonrasında açık kalan mine prizmalarını renklendirici gıdalardan korumak için 7 günlük kritik 'Beyaz Diyet' rehberi.",
    importantRules: [
      "İlk 72 saat çay, kahve, kırmızı şarap, kola, salçalı yemekler yasaktır.",
      "Sigara dumanı beyazlayan mine yüzeyini hızla sarartır; en az 1 hafta ara verin.",
      "Aşırı soğuk veya aşırı sıcak içeceklerden hassasiyet nedeniyle kaçının.",
    ],
    steps: [
      { title: "1. İzin Verilen Beyaz Besinler", desc: "Süt, beyaz peynir, tavuk göğsü, pirinç pilavı, karnabahar, muz, sade makarna tüketebilirsiniz." },
      { title: "2. Hassasiyet Tedbiri", desc: "İşlem sonrası ilk 2 gün hafif sızlama doğaldır; hekiminizin önerdiği hassasiyet giderici macun kullanın." },
      { title: "3. Parlaklığın Korunması", desc: "Düzenli 6 aylık profesyonel temizlik beyazlığın kalıcılığını 2-3 yıl boyunca destekler." }
    ],
    warningNote: "Renkli meyveler (vişne, nar, böğürtlen) ve köri/zerdeçal gibi baharatlar beyazlatmayı nötrler.",
  },
  {
    id: "g-6",
    title: "Çocuklarda İlk Diş Hekimi Muayenesi ve Flor Koruma",
    category: "Pedodonti",
    targetAudience: "0-12 Yaş Çocuk Anneleri ve Babaları",
    summary: "Biberon çürüklerinin önlenmesi, parmak emme alışkanlığının bırakılması ve koruyucu fissür örtücü / flor vernik uygulamaları.",
    importantRules: [
      "İlk süt dişi sürdükten sonra (6-12 ay) ilk dental kontrol yapılmalıdır.",
      "Gece biberonla süt veya şekerli su verilerek uyutulmamalıdır.",
      "6 yaşına kadar çocukların diş fırçalaması ebeveyn gözetiminde olmalıdır.",
    ],
    steps: [
      { title: "1. Fırça ve Macun Seçimi", desc: "Yaşa uygun florürlü çocuk diş macunundan pirinç tanesi (0-3 yaş) veya bezelye tanesi (3+ yaş) kadar sürün." },
      { title: "2. Fissür Örtücü Uygulaması", desc: "6 yaşında çıkan 1. azı dişlerinin girintileri çürükten koruyucu şeffaf vernikle ağrısız olarak kapatılır." },
      { title: "3. Travma Önlemleri", desc: "Oyun sırasında diş darbe alır veya yerinden çıkarsa dişi süt veya serum içinde saklayıp 1 saatte kliniğe ulaştırın." }
    ],
    warningNote: "Süt dişleri 'nasılsa değişecek' denilerek ihmal edilmemelidir; alttaki daimi dişin kılavuzudur.",
  },
];

/** The patient leaflet of a guide. */
export const guidePrintData = (guide: EducationGuide): Omit<PrintDocumentData, "isOpen"> => ({
  type: "info",
  title: guide.title,
  patientName: "",
  date: new Date().toLocaleDateString("tr-TR"),
  extraInfo: { "Kategori": guide.category, "Hedef Kitle": guide.targetAudience },
  paragraphs: [guide.summary],
  items: [
    ...guide.importantRules.map((rule, i) => ({ name: `Önemli Kural ${i + 1}`, detail: rule })),
    ...guide.steps.map((step) => ({ name: step.title, detail: step.desc })),
    ...(guide.warningNote ? [{ name: "Acil Uyarı Notu", detail: guide.warningNote }] : []),
  ],
});

/** The guide as a chat message: greeting, rules, steps and the warning. */
export function guideMessage(guide: EducationGuide, patientName: string, clinicName: string): string {
  return [
    `Sayın ${patientName},`,
    `${guide.title}\n${guide.summary}`,
    ...(guide.importantRules.length ? [`Önemli kurallar:\n${guide.importantRules.map((r) => `• ${r}`).join("\n")}`] : []),
    ...(guide.steps.length ? [guide.steps.map((s) => `${s.title}\n${s.desc}`).join("\n\n")] : []),
    ...(guide.warningNote ? [`Dikkat: ${guide.warningNote}`] : []),
    `Geçmiş olsun dileklerimizle,\n${clinicName}`,
  ].join("\n\n");
}
