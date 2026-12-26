// DentaSphere's own legal pages (/gizlilik, /kullanim-kosullari). Drafts pending a lawyer's review
// and the company's founding: bracketed fields are filled in then (see docs/ertelenen-kararlar.md).

export interface LegalSection {
  heading: string;
  paragraphs: string[];
}

export interface LegalText {
  title: string;
  updated: string;
  intro: string;
  sections: LegalSection[];
}

/** The company behind DentaSphere. Not founded yet: the pages show these placeholders. */
const COMPANY = {
  name: "[DentaSphere şirket unvanı]",
  address: "[adres]",
  mersis: "[MERSİS no]",
  email: "[iletişim e-postası]",
};

const companyLine = `${COMPANY.name}, ${COMPANY.address}, MERSİS: ${COMPANY.mersis}, e-posta: ${COMPANY.email}`;

/** Infrastructure providers (sub-processors), as in the data processing agreement's annex 2. */
const PROVIDERS = [
  "Vercel Inc. (uygulama barındırma ve dosya deposu; AB bölgesi, ABD şirketi)",
  "Neon / Databricks (veritabanı; Frankfurt, Almanya)",
  "Brevo / Sendinblue SAS (e-posta gönderimi; Fransa)",
  "Netgsm (SMS hatırlatması; yalnızca klinik kendi hesabını bağlarsa; Türkiye)",
];

export const PRIVACY_POLICY: LegalText = {
  title: "Gizlilik Politikası",
  updated: "10.12.2026",
  intro:
    "Bu politika, DentaSphere'in veri sorumlusu olduğu kişisel verileri, yani uygulamayı kullanan klinik çalışanlarının hesap verilerini ve kliniklerin ticari bilgilerini anlatır. Hastaların verileri bu politikanın konusu değildir: hasta verilerinin veri sorumlusu kliniktir, DentaSphere bu verileri yalnızca kliniğin talimatıyla ve veri işleme sözleşmesindeki amaçla işler. Hastalar, kliniğin aydınlatma metnine başvurmalıdır.",
  sections: [
    { heading: "Veri Sorumlusu", paragraphs: [companyLine] },
    {
      heading: "İşlenen Veriler",
      paragraphs: [
        "Klinik kullanıcılarının adı, e-posta adresi ve rolü; şifre özeti (şifrenin kendisi saklanmaz); iki adımlı doğrulama bilgileri; oturum ve erişim kayıtları (IP adresi, tarayıcı, zaman); kliniğin ticari ve fatura bilgileri; destek yazışmaları.",
      ],
    },
    {
      heading: "Amaçlar ve Hukuki Sebepler",
      paragraphs: [
        "Hesabın açılması ve güvenliği, hizmetin sunulması ve faturalandırılması, kötüye kullanımın önlenmesi ve yasal yükümlülüklerin yerine getirilmesi. Hukuki sebepler: sözleşmenin kurulması ve ifası, hukuki yükümlülük, bir hakkın tesisi, kullanılması veya korunması ve meşru menfaat (KVKK m.5/2 c, ç, e, f).",
      ],
    },
    {
      heading: "Aktarım",
      paragraphs: [
        "Veriler yalnızca hizmetin sunulması için aşağıdaki altyapı sağlayıcılarıyla ve yasal zorunlulukta yetkili kurumlarla paylaşılır. Reklam veya analiz amacıyla üçüncü kişilerle paylaşılmaz. Yurt dışındaki sağlayıcılara aktarım, Kurul'un standart sözleşmesine dayanır (KVKK m.9).",
        ...PROVIDERS,
      ],
    },
    {
      heading: "Çerezler",
      paragraphs: ["Yalnızca oturum ve güvenlik için zorunlu çerezler kullanılır. Reklam, analiz ve takip çerezi kullanılmaz."],
    },
    {
      heading: "Saklama Süresi",
      paragraphs: [
        "Hesap verileri hesap açık kaldıkça, erişim kayıtları 2 yıl, fatura kayıtları vergi mevzuatındaki süre boyunca saklanır. Süresi dolan veriler silinir veya anonim hale getirilir.",
      ],
    },
    {
      heading: "Haklarınız",
      paragraphs: [
        `KVKK m.11 kapsamında verilerinizin işlenip işlenmediğini öğrenme, bilgi talep etme, düzeltilmesini veya silinmesini isteme ve diğer haklarınızı kullanmak için ${COMPANY.email} adresine başvurabilirsiniz. Başvurular en geç 30 gün içinde ücretsiz yanıtlanır.`,
      ],
    },
  ],
};

export const TERMS_OF_USE: LegalText = {
  title: "Kullanım Koşulları",
  updated: "10.12.2026",
  intro: `Bu koşullar, ${COMPANY.name} ("DentaSphere") ile DentaSphere klinik yönetim yazılımını kullanan klinik ("Klinik") ve çalışanları arasındaki kullanım kurallarını belirler. Hesap açan veya uygulamayı kullanan herkes bu koşulları kabul etmiş sayılır.`,
  sections: [
    {
      heading: "Hesaplar ve Güvenlik",
      paragraphs: [
        "Klinik, hesap açtığı çalışanlarından ve onlara verdiği yetkilerden sorumludur. Hesaplar kişiye özeldir, paylaşılmaz. İki adımlı doğrulama tüm hesaplarda zorunludur. Yetkisiz erişimden şüphelenen kullanıcı şifresini değiştirir ve DentaSphere'e gecikmeden haber verir.",
      ],
    },
    {
      heading: "Hasta Verileri",
      paragraphs: [
        "Uygulamaya girilen hasta verilerinin veri sorumlusu Klinik'tir; hastaları aydınlatmak ve gereken rızaları almak Klinik'in yükümlülüğüdür. DentaSphere bu verileri veri işleyen olarak, yalnızca hizmeti sunmak için ve taraflar arasındaki veri işleme sözleşmesine göre işler; kendi amacı için kullanmaz, satmaz.",
      ],
    },
    {
      heading: "Hizmetin Kapsamı",
      paragraphs: [
        "DentaSphere randevu, hasta kaydı, finans ve stok işlerinde yardımcı bir yazılımdır. Teşhis ve tedavi kararları hekime aittir. Uygulamadan yazdırılan belgeler resmi e-Fatura, e-Arşiv, e-Reçete veya e-Rapor yerine geçmez; Sağlık Bakanlığı sistemlerine bildirim yükümlülükleri Klinik'e aittir.",
        "Herkese açık demo hesabı yalnızca tanıtım içindir; demo hesabına gerçek hasta verisi girilmemelidir.",
      ],
    },
    {
      heading: "Kabul Edilemez Kullanım",
      paragraphs: [
        "Uygulama hukuka aykırı amaçla, başka bir kliniğin verisine erişmeye çalışarak, güvenlik önlemlerini aşmaya veya hizmeti aşırı yükleyerek kullanılamaz. Bu durumda DentaSphere ilgili hesabı askıya alabilir.",
      ],
    },
    {
      heading: "Abonelik Sonu ve Veriler",
      paragraphs: [
        "Abonelik sona erdiğinde Klinik 30 gün içinde verilerini dışa aktarabilir. Bu süreden sonra veriler 30 gün içinde silinir ve yedeklerden en geç [90] günde düşer. Hasta kayıtlarının yasal saklama yükümlülüğü Klinik'e aittir.",
      ],
    },
    {
      heading: "Sorumluluk",
      paragraphs: ["[Avukat belirleyecek: hizmet seviyesi, sorumluluk sınırı ve sigorta.]"],
    },
    {
      heading: "Değişiklikler",
      paragraphs: ["Bu koşullardaki önemli değişiklikler yürürlüğe girmeden en az 30 gün önce kliniklere e-postayla bildirilir."],
    },
    {
      heading: "Uygulanacak Hukuk",
      paragraphs: ["[Avukat belirleyecek: uygulanacak hukuk ve yetkili mahkeme.] İletişim: " + companyLine],
    },
  ],
};
