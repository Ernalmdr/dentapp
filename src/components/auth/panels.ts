import type { AuthPanel } from "./AuthLayout";

// Texts of the green panel, one per flow.

export const PASSWORD_PANEL: AuthPanel = {
  title: "Hasta verilerine erişim\nyalnızca size ait.",
  text: "Şifre sıfırlama bağlantısı yalnızca hesabınıza kayıtlı e-posta adresine gönderilir ve tek kullanımlıktır.",
};

export const NEW_PASSWORD_PANEL: AuthPanel = {
  title: PASSWORD_PANEL.title,
  text: "Güçlü bir şifre, hasta kayıtlarına yetkisiz erişimi önlemenin ilk adımıdır.",
};

export const TWO_FACTOR_PANEL: AuthPanel = {
  title: "İki adımla\ndaha güvenli giriş.",
  text: "Şifreniz bir başkasının eline geçse bile, ikinci adım olmadan hesabınıza girilemez.",
};

export const ACCOUNT_PANEL: AuthPanel = {
  title: "Hesabınız yalnızca\nsize ait olsun.",
  text: "E-posta adresiniz doğrulanmadan hesabınıza giriş yapılamaz.",
};

export const TEAM_PANEL: AuthPanel = {
  eyebrow: "Klinik Ekibi",
  title: "Ekibinize\ngüvenle katılın.",
  text: "Klinik sahibi ekibe kimin katılacağını ve hangi bölümleri göreceğini rolüne göre belirler.",
};

export const CLINIC_PANEL: AuthPanel = {
  eyebrow: "Klinik Hesabı",
  title: "Kliniğinizin işleri\ntek bir yerde.",
  text: "Hasta kartı, randevu takvimi, görüntü arşivi, belgeler, finans ve stok tek panelde.",
};

export const SESSION_PANEL: AuthPanel = {
  eyebrow: "Oturum Güvenliği",
  title: "Açık kalan ekranda\nhasta verisi görünmez.",
  text: "Uzun süre işlem yapılmadığında oturum otomatik kapanır; resepsiyondaki ekranlar da güvende kalır.",
};
