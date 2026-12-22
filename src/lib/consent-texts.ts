// Aydınlatılmış onam metinleri. Yalnızca tasarımcının verdiği metin vardır; yeni bir tedavi metni
// hekim ve avukat onayı olmadan buraya eklenmez. Metni olmayan tedavilerde bölümler elle doldurulur.

export interface ConsentText {
  description: string;
  risks: string[];
  alternatives: string[];
}

const ROOT_CANAL: ConsentText = {
  description:
    "Dişin içindeki iltihaplı veya ölü sinir dokusu (pulpa) temizlenir, kök kanalları şekillendirilip dezenfekte edilir ve özel bir dolgu maddesiyle doldurulur. Tedavi genellikle 1-3 seansta tamamlanır ve sonrasında dişin üstüne kalıcı dolgu veya kron yapılması gerekebilir.",
  risks: [
    "Tedavi sonrası birkaç gün süren ağrı, hassasiyet veya şişlik",
    "Kanal aletinin kanal içinde kırılması",
    "Kök yüzeyinde delinme (perforasyon)",
    "İltihabın geçmemesi ve tekrar tedavi ya da cerrahi gerekmesi",
    "Zayıflayan dişte kırık oluşması",
  ],
  alternatives: [
    "Dişin çekilmesi ve boşluğun implant, köprü veya hareketli protezle tamamlanması",
    "Dişin çekilip boşluğun bırakılması (komşu dişlerde kayma riski)",
    "Tedavi uygulanmaması (ağrı ve enfeksiyonun ilerleme riski)",
  ],
};

/** Text for a treatment by its name; null when there is no approved text for it. */
export const consentTextFor = (treatment: string): ConsentText | null =>
  /kanal tedavi/.test(treatment.toLocaleLowerCase("tr-TR")) ? ROOT_CANAL : null;

export const PATIENT_STATEMENTS = [
  "Tedavinin amacı, nasıl uygulanacağı, süresi ve tahmini maliyeti hakkında hekimim tarafından bilgilendirildim.",
  "Olası riskler ve alternatif tedavi yöntemleri bana anlaşılır şekilde anlatıldı; sorularımı sorma fırsatım oldu.",
  "Alerjilerim ve kullandığım ilaçlar hakkında doğru bilgi verdim.",
  "Bu tedavinin uygulanmasını kendi isteğimle kabul ediyorum. Onamımı istediğim zaman geri alabileceğimi biliyorum.",
];
