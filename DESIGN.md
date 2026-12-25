# DentaSphere Tasarım Kuralları

Bu dosya arayüz için bağlayıcı kurallardır. Arayüze dokunan her değişiklik bu kurallara uymak zorundadır. Renklerin kaynağı **tasarımcının paletidir** (§2); diğer kurallar mevcut arayüzden çıkarılmıştır (`src/app/globals.css`, `src/components/ui/*`, `src/components/settings/SettingsUI.tsx`, `src/components/layout/*`).

Kuralların dışına çıkmak gerekiyorsa önce bu dosya güncellenir, sonra kod değişir. Yeni renk, yeni font, yeni gölge ya da yeni bileşen kütüphanesi eklenmez.

## 1. Genel ilkeler

- Görünüm: sıcak krem zemin + koyu orman yeşili vurgu, sakin ve "klinik" bir his. Parlak, doygun renkler (neon, saf mavi/kırmızı) kullanılmaz.
- Renkler **yalnızca tema token sınıflarıyla** verilir: `bg-neutral-surface`, `text-text-secondary`, `border-neutral-border`, `bg-green-800`. Token'lar `globals.css` içindeki `@theme inline` bloğunda bir kez tanımlıdır.
- Nötr, yazı, durum, takvim ve fiyat token'ları koyu modda kendiliğinden değişir; bunlara `dark:` çifti yazılmaz. `green-*` ve `sidebar-*` token'ları iki temada aynıdır; koyu modda farklı görünmesi gerekiyorsa `dark:` ile başka bir **token** verilir.
- Yeni kodda `bg-[#…]` gibi sabit hex, Tailwind'in hazır paletleri (`gray-*`, `stone-*`, `red-*`, `emerald-*`, sayılı `neutral-*` …) ve inline `style={{ color }}` kullanılmaz. Eski kodda görülen örnekler kopyalanmaz.
- Grafik gibi sınıf alamayan JS kodu `var(--chart-green)` gibi tema değişkenlerini ya da `src/lib/figma-tokens.ts`'i kullanır; orada da yalnızca bu paletin değerleri bulunur.
- Aynı sınıf dizisi ikiden fazla yerde tekrar ediyorsa (DRY) mevcut bileşen kullanılır ya da `src/components/ui/` altına küçük bir bileşen çıkarılır. Sınıf birleştirmek için `cn()` (`src/lib/utils.ts`) kullanılır.
- Yeni bileşen yazmadan önce `src/components/ui`, `src/components/settings/SettingsUI.tsx`, `src/components/layout` ve `src/components/modals` içinde aynısının olup olmadığına bakılır.

## 2. Renk paleti (tasarımcının paleti)

Adlar tasarımcının adlarıdır; sınıf adı `bg-`/`text-`/`border-` + token. Koyu mod değerleri tasarımcı paletinde yoktur, `globals.css` içindeki `html.dark` bloğundadır.

**Ana yeşiller** (iki temada aynı)

| Token | Hex | Kullanım |
| --- | --- | --- |
| `green-900` | `#121815` | "MA" profil simgesi |
| `green-800` | `#1F3327` | Ana butonlar, seçili sekmeler, koyu kartlar, odak halkası |
| `green-700` | `#2D3A32` | Yan menüde seçili öğe, ana buton hover |
| `green-600` | `#34483B` | Koyu kart içindeki daireler, sayı rozetleri |
| `green-500` | `#2F5A3D` | Yeşil vurgulu etiketler (Faturayı Kesen, Dişhekimi), linkler |
| `green-400` | `#3F8F55` | Bildirim noktası, "Aktif" noktası; koyu modda ana buton |
| `green-300` | `#B7C4B9` | Grafik çubukları |
| `green-200` | `#C9DDC3` | Takvim butonu kenarlığı |
| `green-100` | `#DDEBD8` | Takvim butonu zemini |
| `green-50` | `#E7EEE6` | Simge kutucukları |

**Yan panel** (iki temada aynı): `sidebar-bg` `#1A1B1A`, `sidebar-img-dark` `#0F110B`, `sidebar-img-wave` `#465C43`, `sidebar-img-hl` `#9AB395`, `sidebar-text` `#CDD5CF`, `sidebar-text-muted` `#C3CCC5`, `sidebar-card-border` `#2E3832`, `sidebar-card` `rgba(28,36,31,.85)`.

**Nötrler**

| Token | Açık | Kullanım |
| --- | --- | --- |
| `neutral-bg` | `#F3F0EA` | Sayfa zemini |
| `neutral-surface` | `#FBFAF7` | Kartlar, modallar |
| `neutral-white` | `#FFFFFF` | Form alanları |
| `neutral-soft` | `#EEEBE4` | Gri butonlar, tablo başlığı |
| `neutral-border` | `#E6E1D8` | Çizgiler ve kenarlıklar |
| `neutral-border-strong` | `#CFCAC0` | Ayraçlar, hover kenarlık |
| `neutral-track` | `#EDEAE4` | Grafik çubuk zemini |
| `neutral-grid` | `#ECE8E1` | Takvim çizgileri |
| `neutral-glass` | `rgba(255,255,255,.75)` | Üst paneldeki yuvarlak butonlar |

**Yazı**: `text-primary` `#1C211E` (başlık, ana metin), `text-secondary` `#5F665F` (açıklama, tablo başlığı, etiket), `text-body` `#3F4540` (kart açıklamaları), `text-placeholder` `#8A8F89`, `text-icon-muted` `#9AA29B` (boş durum simgeleri). Sınıf olarak: `text-text-primary`, `placeholder:text-text-placeholder` …

**Durum** (`-text` / `-bg` / `-dot`)

| Token | Açık | Kullanım |
| --- | --- | --- |
| `status-success-*` | `#2C6A3B` / `#E2EEDD` / `#3F8F55` | "Aktif Tedavi", "Aktif", başarı toast'ı |
| `status-warning-*` | `#7A5320` / `#F3EADB` / `#B07D47` | "Takip", "Bekliyor" |
| `status-neutral-*` | `#4F544F` / `#ECEAE5` / `#7C817C` | "Tamamlandı", "Arşiv" |
| `status-info-*` | `#2C5282` / `#E3ECF7` / `#4A78B5` | "Devam Ediyor" |
| `status-danger-text/-bg/-border` | `#B3261E` / `#FBE9E7` / `#F3D0CC` | Sil butonu, zorunlu alanlar, hata |

**Takvim randevuları** (takvimde ve bildirim menüsündeki tür simgelerinde, `event-<renk>-bg` / `-border`): yellow `#F7E9C9/#E9D3A0`, purple `#E6DFF1/#D3C7E6`, green `#DDE7D9/#C5D6C0`, red `#F4D9D6/#E8BFBA`.

**Grafikler** (Raporlar tasarımından; koyu modda kendiliğinden değişir): `chart-green` `#2F7A48` (tek seri, çubuklar, "Hasta"), `chart-blue` `#4A78B5` (ikinci seri, "Randevu"). Recharts gibi SVG alanlarında `var(--chart-green)` olarak verilir. Tamamlanmamış ay kesik çizgi ya da taralı sütunla gösterilir.

**Diğer**: `highlight-price-bg/-border` `#F6EEDC/#EADFC8` (Oral sayfasındaki fiyat listesi), `canvas` `#D9D5CD` (sayfaların arasındaki zemin).

Yeni bir renk gerekirse önce tasarımcıyla netleştirilir, sonra `globals.css`'e açık+koyu değişken ve `@theme inline` token'ı olarak eklenir ve bu tabloya yazılır.

## 3. Tipografi

- Gövde fontu **Inter** (`--font-inter`), başlık fontu **DM Serif Display** (`font-serif`). Başka font eklenmez.
- Sayfa başlığı (h1): `BannerHeader` kullanılır → `font-serif font-normal tracking-tight text-3xl md:text-4xl lg:text-[44px] leading-[1.1]`.
- Kart / bölüm başlığı: `font-serif text-lg` (büyük bölümde `text-xl` / `text-2xl`). Sayfanın ana rakamı büyük `font-serif` yazılabilir (stok seviyesi, rapor toplamı). DM Serif Display'in tek ağırlığı vardır; tarayıcının yapay kalınlaştırması `globals.css`'te kapalıdır. `text-lg`'den küçük başlık, etiket ve sayılar Inter ile yazılır.
- Gövde metni `text-sm`; yoğun arayüzde (tablo, kart içi, form) varsayılan `text-xs`.
- Etiket ve küçük başlıklar: `text-xs font-semibold`, normal harf düzeninde. Yeni kodda büyük harfe çevirme (`uppercase`) kullanılmaz. En küçük boyut `text-[10px]`; daha küçüğü kullanılmaz.
- Ağırlıklar: `font-medium`, `font-semibold`, `font-bold`. `font-black` ve `font-light` kullanılmaz.
- Tutar, saat, tarih ve sayaçlar hizalı dursun diye `tabular-nums` alır; `font-mono` kullanılmaz (bütün sayılar Inter ile yazılır).

## 4. Boşluk, köşe, gölge

- 4px ızgarası: `gap-1.5 / 2 / 3 / 4`, iç boşluk `p-3 / 4 / 5 / 6`. Kart iç boşluğu `p-5` (geniş kartta `p-5 sm:p-6`). Sayfa kapsayıcısı `AppShell` içindeki `p-3.5 sm:p-5 md:p-8 max-w-[1600px]`; sayfalar kendi dış boşluğunu eklemez.
- Kart yalnızca ayrı bir nesneyi göstermek için kullanılır (özet kutusu, belge, form penceresi). Aynı sayfanın bölümleri ve listeler kutuya alınmaz; boşluk, serif başlık ve `divide-y divide-neutral-border` çizgileriyle ayrılır.
- Köşeler: kart ve modal `rounded-2xl`, sayfanın tek büyük sahnesi ya da özet kutusu `rounded-3xl`; buton, input, küçük kart `rounded-xl`; ikon butonu, küçük etiket `rounded-lg`; rozet, avatar, nokta, toggle `rounded-full`. Keyfi `rounded-[Npx]` değerleri yeni kodda kullanılmaz.
- Gölgeler hafiftir: kart ve buton `shadow-xs`, rozet ve ikon butonu `shadow-2xs`, açılır menü `shadow-lg`, modal `shadow-2xl`. Renkli/özel gölge yazılmaz.
- Geçişler: `transition-colors` (varsayılan) veya `transition-all duration-200`. Uzun ya da zıplayan animasyon kullanılmaz.

## 5. Bileşen kalıpları

**Kart**
```
rounded-2xl border border-neutral-border bg-neutral-surface p-5 shadow-xs
```
Başlığı ve aksiyonu olan kart için `SettingsCard` deseni: başlık satırı `pb-4 mb-5 border-b`.

**Birincil buton**
```
flex items-center gap-2 rounded-xl bg-green-800 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-green-700 dark:bg-green-400 dark:hover:bg-green-500
```
Küçük sürüm: `px-4 py-2 text-xs`. Sayfa başına tek birincil buton.

**İkincil (yumuşak) buton**
```
flex items-center gap-2 rounded-xl bg-neutral-soft px-4 py-2.5 text-sm font-medium text-text-primary transition-colors hover:bg-neutral-border
```
**Hayalet buton** (İptal vb.): `rounded-xl px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-neutral-soft`.
**Tehlikeli buton**: `bg-status-danger-text text-white` ya da `bg-status-danger-bg text-status-danger-text border border-status-danger-border`, aynı boyutlar.
**İkon butonu**: `rounded-lg border border-neutral-border bg-neutral-soft p-2 text-text-body shadow-2xs hover:text-text-primary`; ikon `h-4 w-4`. Sadece ikon içeren butona `aria-label` veya `title` verilir.

**Form alanı** (input / select / textarea)
```
h-10 w-full rounded-xl border border-neutral-border bg-neutral-white px-3.5 text-sm text-text-primary placeholder:text-text-placeholder outline-none transition-colors hover:border-neutral-border-strong focus:border-green-800 focus:ring-1 focus:ring-green-800 dark:focus:border-green-400 dark:focus:ring-green-400
```
Telefon genişliğinde (< 768px) form alanlarının yazısı `globals.css` içindeki tek kuralla 16px'e çıkar; iOS Safari'nin odaklanınca sayfayı yakınlaştırmasını önler. Alanlara ayrıca `text-base` yazılmaz.
Etiket: `text-xs font-semibold text-text-secondary`, alanın üstünde, `mb-1`. Zorunlu alan işareti `text-status-danger-text`. Açma/kapama için `SettingsToggle` kullanılır; checkbox ile taklit edilmez.

**Liste filtreleri**: listenin üstündeki filtre satırında arama için `SearchInput`, seçim için `FilterSelect` (`src/components/ui/`) kullanılır; tarih gibi diğer alanlar `filterField` sınıfını alır. Filtre seçiliyken "Filtreleri Temizle" linki gösterilir.

**Durum rozeti**: her zaman `StatusBadge` (`rounded-full border px-2.5 py-0.5 text-xs font-semibold` + `h-1.5 w-1.5` nokta). Yeni durum gerekirse `StatusBadge` içindeki haritaya eklenir, yerinde yeni rozet yazılmaz.

**Kritik sağlık bilgisi**: anamnezden gelen alerji, kan sulandırıcı gibi uyarılar yalnızca `src/components/anamnesis/RiskBadge.tsx` ile gösterilir (`border-status-danger-text bg-status-danger-bg`, `TriangleAlert`). Hangi bilginin kritik sayıldığı `src/lib/anamnesis.ts` içindeki `criticalItems` ile belirlenir; ekranda ayrıca kural yazılmaz.

**Tablo**
- Kapsayıcı: kart içinde `overflow-x-auto`.
- Başlık satırı: `border-b border-neutral-border text-xs font-semibold text-text-secondary`, normal harf düzeninde ("Kalan Stok", "KALAN STOK" değil).
- Güne göre okunan geçmişler (stok hareketleri, erişim kayıtları) tablo yerine `DayLedger` ile gün başlıkları altında listelenir.
- Hücre: `py-3 px-4 text-xs`; satır ayracı `border-b border-neutral-border`; hover `hover:bg-neutral-bg`.
- Boş liste: tablonun yerine `EmptyState`.

- **Anatomik diş şeması** (`AnatomicOdontogram`): diş ve metal renkleri `figma-tokens.ts` içindeki `toothColors`'tan gelir ve iki temada aynıdır. Diş, işleme göre çizilir (`ToothDrawing`); hangi işlemin nasıl görüneceğine yalnızca `src/lib/odontogram.ts` karar verir, yazdırılan hasta kartı da aynı kuralı kullanır. Tamamlanan iş dolu çizilir: dolgu yüzeyinde mavi, kanal kırmızı çizgi, kron parlak kaplama, lamine ön yüzde ince kaplama, implant vida, kök ucu cerrahisi kesik kök. Tamamlanmamış iş mavi kesik çizgi, planlanan çekim kırmızı çarpıdır. Çürük koyu leke, eksik diş gri kesik çizgi, çizilemeyen işlem diş numarasının yanında mavi noktadır. Yüzey seçimi her yerde `SurfacePicker` ile yapılır.

**Boş durum**: her zaman `EmptyState` (`src/components/ui/EmptyState.tsx`). Simge, başlık ve düğme sola yaslıdır, ortalanmaz.
- `variant="start"` (varsayılan): henüz hiç kayıt yok. Yeşil simge, varsa kaydı oluşturan birincil düğme.
- `variant="filter"`: kayıt var ama arama ya da filtre sonucu boş. Gri simge, "Filtreleri Temizle" düğmesi.
- `variant="error"`: veri okunamadı. Kırmızı simge, "Tekrar Dene" düğmesi. Doğrudan değil, `LoadState` / `LoadError` ile kullanılır.
- `size`: sayfanın ana içeriği `page`, kart ve sekme içi `card`, dar panel ve liste `row`. Siyah ya da boş kutu gösterilmez.

**Modal**
- Kaplama: `fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200`.
- Panel: `relative w-full max-w-lg rounded-2xl border border-neutral-border bg-neutral-surface p-6 shadow-2xl`. Genişlik `max-w-md | lg | xl | 2xl`.
- Başlık `font-serif text-lg`, sağ üstte `X` kapatma ikonu; altta sağa yaslı `İptal` (hayalet) + birincil buton.
- Global modallar `ModalContext` üzerinden açılır ve `layout.tsx`'e eklenir; sayfa içinde kopya modal state'i kurulmaz.

**Yükleme**: veri gelene kadar `Skeleton` / `SkeletonLines` / `PageSkeleton` (`src/components/ui/Skeleton.tsx`) gösterilir; düz "Yükleniyor..." yazısı ya da boş liste/0 gösterilmez. Düğme içinde bekleme metni ("Kaydediliyor...") kullanılabilir.

**Yükleniyor / yüklenemedi / boş**: bu üç durum her listede ayrı gösterilir; okunamayan veri boş liste ya da 0 gibi görünmez.
- Veri `useResource` (`src/lib/use-resource.ts`) ile okunur, kanca `status` döndürür. Hata yutulmaz (`.catch(() => {})` yazılmaz).
- İçerik `<LoadState {...status} title="Hastalar Yüklenemedi">` (`src/components/ui/LoadState.tsx`) içine alınır: yüklenirken iskelet, hata olursa "Tekrar Dene", yetki yoksa "Bu Bölüme Yetkiniz Yok". Yalnızca bir parçası eksik kalan sayfada `LoadError size="row"` kullanılır.
- Sayaçlar `whenLoaded(status, sayı)` ile yazılır; veri gelene kadar "–" görünür.

**Tam sayfa durumları** (404, beklenmeyen hata, yetki yok): `StatusPage` (`src/components/ui/StatusPage.tsx`), sola yaslı; hata numarası `errorCode` ile büyük yazılır. Hata için `tone="danger"`. Link olarak verilen butonlar `button-styles.ts` içindeki `primaryButton` / `softButton` sınıflarını kullanır.

**Giriş ekranları** (giriş, kayıt, şifre, iki adımlı doğrulama, davet): `AuthLayout` ve `AuthUI.tsx` parçaları (`AuthHeading`, `AuthField`, `AuthNotice`, `CodeInput` ...) kullanılır. Form solda, o adımın nesnesini gösteren yeşil sahne sağdadır; tablet ve telefonda sahne formun altına iner. Sahnedeki nesneler `stage-objects.tsx`'te (karekod, yedek kodlar, gelecek e-posta, ekip kartı, şifre kuralları); uydurma kişi bilgisi gösterilmez. Metinler `panels.ts`'te. Diş çizimi kullanılmaz. Birincil düğme koyu modda açık yeşildir (`authPrimaryButton`).

**Yan panel ve kaydetme**: sağdan açılan listeler (bildirimler) `SidePanel`; kaydedilmemiş değişikliği olan ayar sayfalarında alttaki `SaveBar`; gün başlıklı geçmişler `DayLedger`; henüz çalışmayan seçenekler `SoonBadge` ile gösterilir.

**E-postalar**: `src/lib/email-layout.ts` blokları; renkler satır içi hex (posta programları token bilmez), başlık Georgia, en fazla 600px. E-postanın dayandığı bilgi (kod, süre, tutar) `codeBox` / `factBox` ile büyük yazılır; bütün e-postaların düz metin hâli de vardır.

**Bildirim**: geri bildirim için yalnızca `showToast(mesaj, "success" | "info" | "warning" | "error")` (`ModalContext`). Eksik alan ve kritik stok gibi uyarılar `warning`, başarısız işlemler `error` (kullanıcı kapatana kadar kalır). Mesaj başına "✓" yazılmaz. Masaüstünde sağ üstte, telefonda altta görünür. Tarayıcının `alert()` / `confirm()` pencereleri kullanılmaz; silme gibi geri alınamayan işlemlerden önce `await confirm({ title, description, confirmLabel, record, irreversible })` (`useModal`) sorulur. `record` hangi kaydın etkileneceğini (ad ve ayrıntı), `irreversible` geri alınamayacağını yazar; ilk odak Vazgeç'tedir.

**Form penceresi**: başlık, alanlar ve Vazgeç / Kaydet düğmeli küçük formlar `FormDialog` + `LabelledField` (`src/components/ui/FormDialog.tsx`), yalnızca okunan ayrıntılar `DetailDialog` ile yapılır.

**Kaydedilmemiş değişiklik**: kaydetme düğmesi olan sayfada `useLeaveWarning(isDirty)` (`src/lib/use-leave-warning.ts`) kullanılır; başka sayfaya geçmeden önce sorar.

**Yatay kayan sekmeler**: seçili sekme `aria-current` alır ve satır `useScrollToActive` (`src/lib/use-scroll-to-active.ts`) ile onu görünür tutar. Dar ekranda sekme yazısı kesilmez, satır kayar.

**Çalışmayan düğme konmaz**: bir düğme yalnızca bildirim gösteriyorsa ya da karşılığı henüz yoksa ekrana eklenmez, `docs/ertelenen-kararlar.md`'ye yazılır.

**Yazdırılan belgeler** (`src/components/documents/`):

- Sayfa `openPrintDocument({ title, content })` ile açılır; belge `DocumentSheet` kalıbını (klinik logosu ve bilgileri, belge başlığı, imza alanı, sayfa numarası) kullanır. Kendi tasarımı olmayan dökümler `openPrintPreview` ile ortak kalıpta basılır.
- Kâğıt her zaman açık temadır: `.print-sheet` içindeki token'lar koyu modda da açık değerlerini korur, `dark:` yazılmaz.
- Belge başlığı solda büyük serif, klinik bilgileri sağdadır; altında yeşil çizgi ve hasta satırı gelir. Belgenin ana bilgisi (tutar, süre) `Hero` ile öne çıkar.
- Ölçüler kâğıda göredir: yazı 9-14px olabilir; başlık ve ana tutar daha büyüktür ve yazı boyutu ayarından etkilenmez. Bu istisna yalnızca `src/components/documents/` için geçerlidir. Renk, ikon ve font kuralları aynıdır; anlam yalnızca renkle verilmez, siyah beyaz çıktıda da okunur.
- Kayıtta olmayan bilgi uydurulmaz: alan boş çizgiyle (elle doldurulmak üzere) basılır ya da hiç basılmaz. T.C. kimlik no ve telefon `src/lib/mask.ts` ile maskelenir; yalnızca fatura ve istirahat raporunda açık yazılır.

## 6. Yerleşim

- Uygulama iskeleti `AppShell`: koyu `Sidebar` (`bg-sidebar-bg`, `text-sidebar-text`, seçili öğe `bg-green-700`) + `TopBar` + içerik. Sayfalar bu iskeleti değiştirmez.
- Her sayfa `BannerHeader` (başlık, açıklama, breadcrumb, aksiyonlar) ile başlar; breadcrumb'ın ilk öğesi ev simgeli "Ana Sayfa"dır (`Breadcrumbs`).
- Demo hesabında üstte `DemoBanner` şeridi görünür; gerçek hesaplarda hiç çizilmez.
- Izgaralar mobil öncelikli: `grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4` gibi. Her ekran 375px genişlikte kırılmadan çalışmalıdır.
- Tablet (768px) genişliğinde sol menü yer kapladığı için başlık + aksiyon gibi yan yana düzenler `lg:` ile başlar; `md:flex-row` ile içerik taşar.
- Dokunmatik cihazlarda içerik alanındaki butonlar `globals.css` kuralıyla en az 40×40px olur; butonlara bunun için ayrıca boyut yazılmaz.
- Buton yazısının başına "+" konmaz; artı işareti `Plus` ikonuyla verilir.
- Ekrandan geniş, küçültülebilir içerik (belge önizlemesi) `FitToWidth` (`src/components/ui/FitToWidth.tsx`) ile alana sığdırılır; tablolar `relative overflow-x-auto` kapsayıcıda yatay kayar.

## 7. İkonlar

- Sadece `lucide-react`. Başka ikon seti veya emoji ikon olarak kullanılmaz.
- Boyutlar: satır içi `h-3.5 w-3.5`, buton ve liste `h-4 w-4`, kart başlığı `h-5 w-5`. Varsayılan stroke değiştirilmez.
- Renkli ikon kutucuğu: `rounded-xl bg-green-50 p-2 text-green-500 dark:bg-status-success-bg dark:text-status-success-text`. Boş durum simgeleri `text-text-icon-muted`.

## 8. Koyu mod

- `ThemeProvider` `html` etiketine `dark` sınıfı ekler; Tailwind `dark:` varyantı `globals.css`'te tanımlıdır.
- Her yeni ekran iki temada da kontrol edilir. Koyu modda saf siyah (`#000`) ve saf beyaz zemin kullanılmaz; yüzeyler `html.dark` değişkenlerinden gelen yeşil tonlu koyu renklerdir.

## 9. Metin ve dil

- Tüm arayüz metinleri **Türkçe** ve Türkçe karakterlerle yazılır (ı, ğ, ş, ç, ö, ü, İ). `lang="tr"` korunur.
- Buton, sekme, başlık ve menü öğeleri **Her Kelimenin Baş Harfi Büyük** yazılır: "Yeni Randevu", "Hasta Ekle", "Eşleşen Kayıt Bulunmadı". Açıklama ve toast mesajları normal cümle düzeninde, nokta ile biter: "Lütfen hasta adı ve T.C. kimlik numarasını giriniz."
- Hastaya/kullanıcıya hitap resmîdir ("giriniz", "seçiniz").
- Tarih, para ve telefon her zaman `formatDate`, `formatCurrency`, `formatPhone` (`src/lib/utils.ts`) ile biçimlenir: `05.12.2026`, `1.500,50`, `+90 532 123 45 67`. Para birimi `₺` ile gösterilir. Raporlar sayfasındaki toplamlarda kuruş yoksa `,00` yazılmaz (`formatLira`).
- Büyük harfe çevirmede `toLocaleUpperCase("tr-TR")` kullanılır (i → İ).

## 10. Kontrol listesi (her arayüz PR'ı için)

- [ ] Tüm renkler tema token sınıflarıyla verildi; sabit hex veya hazır Tailwind paleti yok.
- [ ] Yeni font, ikon seti, gölge veya renk eklenmedi.
- [ ] Mevcut bileşenler (`BannerHeader`, `StatusBadge`, `EmptyState`, `SettingsCard`, `SettingsToggle`, `showToast`) yeniden yazılmadan kullanıldı.
- [ ] Köşe, boşluk ve yazı boyutları bu dosyadaki ölçülerden.
- [ ] Metinler Türkçe, başlık düzeni doğru, biçimlendirme `utils.ts` ile.
- [ ] 375px mobil genişlikte ve koyu modda kontrol edildi.
