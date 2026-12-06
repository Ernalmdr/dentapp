# Ertelenen Kararlar

Şimdilik basit tutulan, ileride yeniden düşünülecek konular. Yeni bir geçici çözüm eklendiğinde buraya da yazılır; konu ele alındığında satır silinir ya da "Çözüldü" diye işaretlenir.

| Konu | Şu anki durum | İleride düşünülecek | Kod |
| --- | --- | --- | --- |
| Taksitli gider | "Taksitli" yalnızca bir durum etiketi, taksit planı tutulmuyor. Kasada "Ödendi" gibi tam tutar sayılıyor. | Taksit planı (vade, tutar, ödendi bilgisi) ve kasaya taksit taksit yansıması. | `src/lib/finance.ts` (`PAID_EXPENSE_STATUSES`) |
| Tedavi başına tüketim | "Tedavi Başına" tüketim tipi yalnızca etiket. | Tedavi tamamlanınca bağlı malzemelerin stoktan otomatik düşmesi. | `src/lib/stock.ts` (`CONSUMPTION_TYPES`) |
| Stok alımı ve gider | Stoğa giriş gider kaydı oluşturmuyor, gider Gider Kartı'ndan ayrıca giriliyor. | Alım girişinin gidere (ve firmaya) bağlanması, çift kaydın önlenmesi. | `src/lib/server/stock.ts` |
| Stok hareket geçmişi | Her giriş/çıkış/düzeltme kaydediliyor ama arayüzde listelenmiyor. | Ürün bazında hareket geçmişi ekranı. | `stock_movements` tablosu |
| Döviz | Kasa toplamları yalnızca TRY giderleri sayıyor; USD/EUR giderler listede görünür, toplama girmez. | Kur dönüşümü ya da para birimi bazında toplamlar. | `src/lib/server/expenses.ts` (`getFinanceOverview`) |
| Gider yetkisi | Giderler "Fatura ve hesap" (`billing`) yetkisine bağlı; sekreter de görebiliyor. | Ayrı bir "Finans / Gider" yetki alanı. | `src/lib/permissions.ts` |
| Hareketler listesi | Son 500 tahsilat ve 500 gider gösteriliyor, tarih filtresi yok. Toplamlar her şeyi kapsıyor. | Tarih aralığı filtresi ve sayfalama. | `src/lib/server/expenses.ts` (`MOVEMENT_LIMIT`) |
| e-Fatura | Faturalar klinik içi numaralı (FT-YYYY-NNNN), e-Fatura/e-Arşiv entegrasyonu yok. | GİB entegrasyonu. | `src/lib/server/invoices.ts` |
| Demo klinik | Her build'de demo klinik ve herkese açık demo hesap kuruluyor. | Gerçek kullanıma geçerken `DEMO_SEED=false` ve demo hesabın silinmesi. | `src/db/seed.ts` |
| Ayarların sisteme etkisi | Klinik geneli ayarlar (Fatura serisi ve sıradaki numara, varsayılan KDV, randevu süresi, çalışma saatleri, bildirim kanalları vb.) kaydediliyor ama davranışı henüz değiştirmiyor. Faturalar FT-YYYY-NNNN, tedavi KDV'si katalogdan geliyor. | Her ayarın ilgili modüle bağlanması (fatura numarası, randevu takvimi, hatırlatma SMS'i). | `src/lib/server/settings.ts` |
| Kişisel ayarlar | Görünüm sekmesi (tema, yazı boyutu, menü) kullanıcının tarayıcısında saklanıyor, cihazlar arası taşınmıyor. | Kullanıcı bazında sunucuda saklama. | `src/app/ayarlar/page.tsx` |
| Güvenlik ayarları | Şifre değiştirme ve aktif oturumlar gerçek (Better Auth). İki adımlı doğrulama, hasta verisi maskeleme ve oturum zaman aşımı seçenekleri yalnızca tarayıcıda saklanıyor, uygulanmıyor; oturum süresi sabit 12 saat. | 2FA (Better Auth `twoFactor` eklentisi), listelerde maskeleme, klinik bazında oturum süresi. | `src/components/settings/tabs/GuvenlikTab.tsx`, `src/lib/server/auth.ts` |
| Ortak demo hesabı | Demo hesabının şifresi/e-postası değiştirilemez, ama tüm ziyaretçiler aynı hesabı kullandığı için birbirlerinin oturumlarını görüp kapatabilir. | Ziyaretçi başına geçici demo hesabı ya da demo'da oturum yönetimini kapatmak. | `src/lib/server/auth.ts` (`DEMO_LOCKED_PATHS`) |
| Özel roller | Roller (Klinik Sahibi, Yönetici, Hekim, Asistan, Sekreter) ve yetkileri kodda sabit; Ayarlar'daki tablo salt okunur. | Klinik bazında özel rol ve yetki düzenleme (Better Auth dinamik erişim kontrolü). | `src/lib/permissions.ts` |
| Davet e-postası | E-posta servisi yok; davet oluşturulunca bağlantı panoya kopyalanır, davet eden kişi kendisi gönderir. | E-posta servisi ile otomatik davet gönderimi. | `src/components/settings/tabs/KullanicilarTab.tsx` |
| Sabit içerik sayfaları | Hasta Eğitimi rehberleri, Dr. Dentes protokolleri ve İşaret Dili terimleri kodda sabit; klinik bazında düzenlenemiyor. | Klinikler kendi içeriğini ekleyip düzenleyecekse veritabanına taşınması. | `src/app/hasta-egitimi/`, `src/app/dr-dentes/`, `src/app/isaret-dili/` |
| Rapor metrikleri | Verisi tutulmayan göstergeler (tedavi başarı oranı, koltuk doluluk, hasta memnuniyeti, depolama kullanımı) kaldırıldı; yerine hasta, tedavi, randevu ve tahsilat sayıları geldi. Hekime atanmamış tahsilatlar toplamda var, hekim tablosunda yok. | Koltuk sayısı ve çalışma saatlerinden doluluk, memnuniyet anketi, komplikasyon kaydı. | `src/lib/server/reports.ts` |
| e-Reçete | Reçeteler klinik içi RX-YYYY-NNNN numarasıyla kaydedilip yazdırılıyor; Sağlık Bakanlığı e-Reçete (Medula) sistemine gönderilmiyor. İlaç listesi kodda sabit 20 ilaç. | e-Reçete entegrasyonu ve güncel ilaç veritabanı. | `src/lib/server/prescriptions.ts`, `src/lib/mock-data.ts` (`medicines`) |
