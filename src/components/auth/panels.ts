import type { AuthPanel } from "./AuthLayout";

// Captions of the stage, one per flow.

export const PASSWORD_PANEL: AuthPanel = {
  title: "Hasta verilerine erişim yalnızca size ait.",
  text: "Şifre sıfırlama bağlantısı yalnızca hesabınıza kayıtlı e-posta adresine gönderilir ve tek kullanımlıktır.",
};

export const NEW_PASSWORD_PANEL: AuthPanel = {
  title: PASSWORD_PANEL.title,
  text: "Güçlü bir şifre, hasta kayıtlarına yetkisiz erişimi önlemenin ilk adımıdır.",
};

export const TWO_FACTOR_PANEL: AuthPanel = {
  title: "İki adımla daha güvenli giriş.",
  text: "Şifreniz bir başkasının eline geçse bile, ikinci adım olmadan hesabınıza girilemez.",
};

export const ACCOUNT_PANEL: AuthPanel = {
  title: "Hesabınız yalnızca size ait olsun.",
  text: "E-posta adresiniz doğrulanmadan hesabınıza giriş yapılamaz.",
};

export const TEAM_PANEL: AuthPanel = {
  title: "Ekibinize güvenle katılın.",
  text: "Klinik sahibi ekibe kimin katılacağını ve hangi bölümleri göreceğini rolüne göre belirler.",
};

export const CLINIC_PANEL: AuthPanel = {
  title: "Kliniğinizin işleri tek bir yerde.",
  text: "Hasta kartı, randevu takvimi, görüntü arşivi, belgeler, finans ve stok tek panelde.",
};

export const SESSION_PANEL: AuthPanel = {
  title: "Açık kalan ekranda hasta verisi görünmez.",
  text: "Uzun süre işlem yapılmadığında oturum otomatik kapanır; resepsiyondaki ekranlar da güvende kalır.",
};
