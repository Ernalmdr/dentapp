// Patient-facing KVKK texts the clinic prints and has signed (draft, pending a lawyer's review:
// see docs/ertelenen-kararlar.md). The clinic's address and phone come from the letterhead.
import { CONSENT_LABELS, CONSENT_PURPOSES, type PatientConsents } from "./consents";

/** `contact`: the clinic's phone and address, where the text has no letterhead (the online health form). */
export function privacyNoticeParagraphs(clinicName: string, contact?: string): string[] {
  return [
    `Kişisel verileriniz, veri sorumlusu sıfatıyla ${clinicName} tarafından, 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında işlenir. ${contact ? `İletişim bilgilerimiz: ${contact}.` : "İletişim bilgilerimiz belgenin başlığındadır."}`,
    "İşlenen veriler: kimlik (ad, soyad, T.C. kimlik no, doğum tarihi), iletişim (telefon, e-posta, adres), sağlık (anamnez, teşhis, tedavi, reçete, röntgen ve ağız içi görüntüler, onam formları), finans (ücretler, ödemeler, fatura bilgileri) ve randevu bilgileri.",
    "Amaçlar: teşhis ve tedavinin planlanması ve yürütülmesi, randevuların düzenlenmesi, reçete ve rapor düzenlenmesi, ücretlendirme ve faturalandırma, Sağlık Bakanlığı ve yetkili kurumlara karşı yasal yükümlülüklerin yerine getirilmesi, hukuki uyuşmazlıklarda hakların korunması.",
    "Hukuki sebepler: sağlık verileriniz, sır saklama yükümlülüğü altındaki hekim ve sağlık personelimizce teşhis, tedavi ve bakım amacıyla işlenir (KVKK m.6/3). Diğer verileriniz kanunlarda öngörülmesi, sözleşmenin kurulması ve ifası, hukuki yükümlülüklerimiz ve bir hakkın tesisi, kullanılması veya korunması sebepleriyle işlenir (KVKK m.5/2). Bu sebeplere girmeyen işlemler için ayrıca açık rızanız alınır.",
    "Toplama yöntemi: verileriniz kliniğimizde sizden sözlü ve yazılı olarak, muayene ve görüntüleme cihazlarıyla, size gönderdiğimiz sağlık formu bağlantısıyla, online randevu sayfamızla ve klinik yönetim yazılımımıza girilerek elektronik ortamda toplanır.",
    "Aktarım: verileriniz Sağlık Bakanlığı ve bağlı sistemler, SGK ve anlaşmalı sigorta şirketleri, yargı ve denetim mercileriyle yasal zorunluluk sınırlarında; tedavi için gerektiğinde anlaşmalı laboratuvar ve görüntüleme merkezleriyle; hizmet aldığımız yazılım ve barındırma sağlayıcılarıyla yalnızca hizmetin sunulması amacıyla paylaşılır.",
    "Haklarınız (KVKK m.11): verilerinizin işlenip işlenmediğini öğrenme, bilgi talep etme, işlenme amacını ve amaca uygun kullanılıp kullanılmadığını öğrenme, aktarıldığı kişileri bilme, eksik veya yanlış verilerin düzeltilmesini ve şartları oluştuğunda silinmesini isteme, bu işlemlerin aktarılan kişilere bildirilmesini isteme, otomatik analiz sonucu aleyhinize bir sonuca itiraz etme ve zararınızın giderilmesini talep etme. Başvurularınız en geç 30 gün içinde ücretsiz yanıtlanır.",
  ];
}

/** The consent form, with the patient's current choices ticked. */
export function consentFormParagraphs(consents: PatientConsents | null): string[] {
  return [
    "Aydınlatma metnini okudum. Tedavim için açık rıza gerekmediğini, aşağıdaki işlemlerin isteğe bağlı olduğunu ve rızamı istediğim an geri alabileceğimi biliyorum. İşaretlediğim işlemler için açık rıza veriyorum:",
    ...CONSENT_PURPOSES.map((purpose) => `${consents?.current[purpose]?.granted ? "☒" : "☐"} ${CONSENT_LABELS[purpose]}`),
  ];
}
