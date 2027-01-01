// Content of the "Yardım ve Yenilikler" page. Add an entry to UPDATES (newest first) when a change users will notice goes live.

export type UpdateType = "Yeni" | "İyileştirme" | "Düzeltme";

export interface Update {
  type: UpdateType;
  title: string;
  description: string;
  href?: string;
}

export interface UpdateGroup {
  /** ISO date the changes went live. */
  date: string;
  items: Update[];
}

export const UPDATES: UpdateGroup[] = [
  {
    date: "2027-01-02",
    items: [
      {
        type: "Yeni",
        title: "Online Randevu Talebi",
        description: "Hastalarınız paylaştığınız bağlantıdan boş saatlerinizi görüp randevu talep edebilir. Talep Randevular sayfasında onayınızı bekler, onaylayınca takvime eklenir. SMS hesabınız bağlıysa hastaya kendiliğinden haber gider. Ayarlar > Randevu Ayarları bölümünden açılır, başta kapalıdır.",
        href: "/ayarlar?tab=randevu",
      },
    ],
  },
  {
    date: "2026-12-29",
    items: [
      {
        type: "Yeni",
        title: "Sağlık Formunu SMS ile Gönderme",
        description: "Hasta kartındaki menüden ya da Anamnez sekmesinden hastaya form bağlantısı gönderin. Hasta formu SMS'le gelen kodla açıp telefonunda doldurur; klinikteyse ekrandaki karekodu telefonuyla okutması yeter, cevaplar siz gözden geçirince anamneze eklenir. Ayarlar > Randevu Ayarları'ndan açarsanız, anamnezi boş hastalara randevudan bir gün önce kendiliğinden gider. Kliniğin SMS hesabı bağlı olmalıdır.",
      },
      {
        type: "İyileştirme",
        title: "Hakediş Sayfası İsteğe Bağlı",
        description: "Hakediş sayfası artık başta kapalı. Hekimlerine yüzdeyle ödeme yapan klinikler Ayarlar > Fatura ve Ödeme bölümünden açabilir. Oran girmiş kliniklerde açık kalır.",
        href: "/ayarlar?tab=fatura",
      },
    ],
  },
  {
    date: "2026-12-27",
    items: [
      {
        type: "Yeni",
        title: "Hekim Hakedişi",
        description: "Hekimlere ay ay ödenecek tutar Hakediş sayfasında hesaplanır. Yönetici herkesi, hekim yalnızca kendini görür. Hesap kuralı Ayarlar > Fatura ve Ödeme bölümünden seçilir.",
        href: "/hakedis",
      },
      {
        type: "İyileştirme",
        title: "Tahsilatta Hekim Seçimi",
        description: "Birden çok hekimi olan klinikte tahsilat girerken hekim seçmek zorunlu oldu. Böylece ödeme yanlış hekime yazılmaz.",
      },
      {
        type: "Yeni",
        title: "Laboratuvar İş Takibi",
        description: "Dış laboratuvara giden kron, köprü ve protezleri kaydedin; her gidiş gelişi, beklenen tarihi ve hastanın randevusuna yetişip yetişmeyeceğini görün.",
        href: "/laboratuvar",
      },
      {
        type: "Yeni",
        title: "Para İadesi ve Geçmiş Tarihli Tahsilat",
        description: "Hastanın Hesap sekmesinden para iadesi girip makbuzunu yazdırabilirsiniz. İade; bakiyeden, kasadan ve raporlardan düşer. Tahsilatın tarihini de artık kendiniz seçebilirsiniz.",
      },
      {
        type: "Yeni",
        title: "Gelmedi Durumu",
        description: "Gelmeyen hastanın randevusunu Gelmedi olarak işaretleyebilirsiniz. Yalnızca Devam Ediyor ya da Tamamlandı işaretli randevular geliş sayılır.",
        href: "/randevular",
      },
      {
        type: "Yeni",
        title: "Pasaportla Hasta Kaydı",
        description: "T.C. kimlik numarası olmayan hastayı pasaport numarasıyla kaydedebilirsiniz. Hatalı yazılan T.C. kimlik numarası kaydedilmeden uyarı verilir.",
        href: "/hastalar",
      },
      {
        type: "İyileştirme",
        title: "Randevuyu Hasta Kartına Bağlama",
        description: "Kayıtlı olmayan bir kişinin randevusunu, randevu detayından kayıtlı bir hastaya bağlayabilir ya da oradan yeni hasta kartı açabilirsiniz.",
        href: "/randevular",
      },
    ],
  },
  {
    date: "2026-12-26",
    items: [
      {
        type: "Yeni",
        title: "Röntgen Bilgisayarı Bağlantısı",
        description: "Klinikteki röntgen bilgisayarına kurulan küçük bir program, filmleri kendiliğinden gönderir. Gelen filmler, siz hastayı onaylayana kadar Görüntüler sayfasında bekler.",
        href: "/ayarlar?tab=rontgen",
      },
    ],
  },
  {
    date: "2026-12-25",
    items: [
      {
        type: "Yeni",
        title: "Stok Hareket Geçmişi",
        description: "Stoktaki her giriş, çıkış ve düzeltme gün gün listelenir. Ürüne, türe ve döneme göre süzebilir, listeyi dosya olarak indirebilirsiniz.",
        href: "/stok",
      },
      {
        type: "İyileştirme",
        title: "Yenilenen Tasarım",
        description: "Giriş ekranları, ayarlar, raporlar, belgeler, anamnez, e-postalar ve yazdırılan belgeler yeni düzene geçti. Bilgileriniz ve işlemleriniz aynı kaldı.",
      },
    ],
  },
  {
    date: "2026-12-22",
    items: [
      {
        type: "Yeni",
        title: "Hasta Tabletinde Anamnez",
        description: "Hasta, bekleme salonunda karekodu okutup sağlık formunu kendisi doldurabilir. Cevaplar siz gözden geçirip kaydedince anamneze eklenir.",
      },
      {
        type: "Yeni",
        title: "Anamnez Sekmesi ve Risk Rozeti",
        description: "Hasta kartındaki Anamnez sekmesinde yedi bölümlük form ve güncelleme geçmişi var. Alerji ve kan sulandırıcı gibi kritik bilgiler hastanın adının altında ve hasta listesinde görünür.",
      },
      {
        type: "İyileştirme",
        title: "Yeni Diş Çizimleri",
        description: "Oral sekmesinde her diş, yapılan ve planlanan işleme göre çizilir. Mavi kesik çizgi planlanan işi gösterir; muayene bulguları seçili dişin panelinden eklenir.",
      },
      {
        type: "İyileştirme",
        title: "Ana Sayfa ve Bildirimler Yenilendi",
        description: "Bildirimler türüne göre renklendi ve güne göre gruplandı. Hatırlatmalar satırında neyin görüneceğini Ayarlar'dan seçebilirsiniz.",
        href: "/ayarlar?tab=bildirimler",
      },
      {
        type: "Yeni",
        title: "Ödeme Planı ve Vade Takibi",
        description: "Hastaya taksitli ödeme planı açabilir, vadesi geçen taksitleri Gider sayfasında görebilirsiniz.",
        href: "/finans",
      },
      {
        type: "Yeni",
        title: "Diş Bulgusu Kaydı",
        description: "Hasta kartının Oral sekmesinde işaretlenen bulgular tarih ve hekimle saklanır, geçmişi silinmez.",
      },
      {
        type: "İyileştirme",
        title: "Hekim Seçimi",
        description: "Randevudaki hekim artık ekip üyesine bağlı. Kimlerin hekim listesinde görüneceğini Kullanıcılar bölümünden belirleyebilirsiniz.",
      },
      {
        type: "İyileştirme",
        title: "Randevu ve Fatura Ayarları",
        description: "Takvim saatleri, randevu türleri, ödeme yöntemleri ve varsayılan KDV Ayarlar'daki seçimlerinize göre çalışır.",
        href: "/ayarlar",
      },
    ],
  },
  {
    date: "2026-12-10",
    items: [
      {
        type: "Yeni",
        title: "KVKK Araçları",
        description: "Hasta izinleri kaydedilir; hasta verisi istek üzerine dışa aktarılabilir. Yazdırılan belgelerde kimlik ve telefon bilgisi maskelenir.",
      },
      {
        type: "Yeni",
        title: "İki Adımlı Doğrulama ve Erişim Kaydı",
        description: "Girişler ikinci bir adımla korunur, hasta kayıtlarına yapılan erişimler kayıt altına alınır.",
      },
    ],
  },
];

export interface Shortcut {
  keys: string[];
  label: string;
}

export const SHORTCUTS: Shortcut[] = [
  { keys: ["Ctrl / ⌘", "K"], label: "Aramayı açar" },
  { keys: ["Ctrl / ⌘", "B"], label: "Yan menüyü daraltır veya genişletir" },
];

export interface Faq {
  question: string;
  answer: string;
}

export const FAQS: Faq[] = [
  {
    question: "Ekibime yeni birini nasıl eklerim?",
    answer: "Ayarlar içindeki Kullanıcılar bölümünden davet gönderebilirsiniz. Davet edilen kişinin rolü, hangi bölümleri göreceğini belirler.",
  },
  {
    question: "Hatırlatmalar satırındaki uyarıları nasıl kapatırım?",
    answer: "Ayarlar içindeki Bildirimler bölümünde, Ana Sayfa Hatırlatmaları kartından istemediğiniz uyarıları kapatabilirsiniz. Seçim tüm klinik için geçerlidir.",
  },
  {
    question: "Bildirimleri yanlışlıkla okundu saydım, geri alabilir miyim?",
    answer: "Evet. Tümünü Okundu Say düğmesine bastıktan sonra bildirim menüsünde çıkan Geri Al düğmesini kullanabilirsiniz.",
  },
  {
    question: "Bazı menüleri neden göremiyorum?",
    answer: "Görebildiğiniz bölümler klinikteki rolünüze bağlıdır. Rolünüzü klinik sahibi veya yönetici değiştirebilir.",
  },
];
