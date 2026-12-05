# DentaSphere Tasarım Kuralları

Bu dosya, uygulamanın **mevcut** arayüzünden çıkarılmış bağlayıcı kurallardır. Arayüze dokunan her değişiklik bu kurallara uymak zorundadır. Kural koyan kaynaklar: `src/app/globals.css`, `src/lib/figma-tokens.ts`, `src/components/ui/*`, `src/components/settings/SettingsUI.tsx`, `src/components/layout/*`.

Kuralların dışına çıkmak gerekiyorsa önce bu dosya güncellenir, sonra kod değişir. Yeni renk, yeni font, yeni gölge ya da yeni bileşen kütüphanesi eklenmez.

## 1. Genel ilkeler

- Görünüm: sıcak krem zemin + koyu orman yeşili vurgu, sakin ve "klinik" bir his. Parlak, doygun renkler (neon, saf mavi/kırmızı) kullanılmaz.
- Her renk sınıfı **açık + koyu çifti** ile yazılır: `bg-[#FBFAF7] dark:bg-[#15221B]`. `dark:` karşılığı olmayan renk sınıfı eksik sayılır.
- Renkler Tailwind arbitrary değerleriyle (`bg-[#1F3327]`) ve yalnızca aşağıdaki paletten verilir. Tailwind'in hazır paletleri (`gray-*`, `stone-*`, `red-*`, `emerald-*` …) ve inline `style={{ color }}` yeni kodda kullanılmaz; eski kodda görülen örnekler kopyalanmaz.
- Aynı sınıf dizisi ikiden fazla yerde tekrar ediyorsa (DRY) mevcut bileşen kullanılır ya da `src/components/ui/` altına küçük bir bileşen çıkarılır. Sınıf birleştirmek için `cn()` (`src/lib/utils.ts`) kullanılır.
- Yeni bileşen yazmadan önce `src/components/ui`, `src/components/settings/SettingsUI.tsx`, `src/components/layout` ve `src/components/modals` içinde aynısının olup olmadığına bakılır.

## 2. Renk paleti

| Rol | Açık | Koyu |
| --- | --- | --- |
| Sayfa zemini | `#F3F0EA` | `#0F1612` / `#0E1511` |
| Kart / yüzey | `#FBFAF7` | `#15221B` |
| Form alanı zemini | `#FFFFFF` (`bg-white`) | `#1A2C23` |
| Yumuşak zemin (gri buton, tablo başlığı) | `#EEEBE4` | `#1A2C23` |
| Kenarlık | `#E6E1D8` | `#243B2F` |
| Güçlü kenarlık / hover kenarlık | `#CFCAC0` | `#325040` |
| Ana metin | `#1C211E` | `#ECF3EE` |
| İkincil metin (etiket, açıklama) | `#5F665F` | `#A2B5A8` |
| Gövde metni | `#3F4540` | `#C5D4CB` |
| Soluk metin / placeholder | `#8A8F89` | `#90A199` |
| **Ana vurgu (birincil buton, seçili sekme, odak halkası)** | `#1F3327` | `#3F8F55` |
| Ana vurgu hover | `#2D3A32` | `#285A3B` |
| Yeşil vurgu (link, etiket) | `#2F5A3D` | `#7CC9A6` |
| Canlı yeşil nokta | `#3F8F55` | `#4ADE80` |
| Simge kutucuğu zemini | `#E7EEE6` | `#1A3324` |

Durum renkleri (rozet, uyarı, toast). Her biri `metin / zemin / nokta` üçlüsüdür:

| Durum | Açık | Koyu |
| --- | --- | --- |
| Başarı | `#2C6A3B` / `#E2EEDD` / `#3F8F55` | `#7CC9A6` / `#1B3624` / `#4ADE80` |
| Uyarı | `#7A5320` / `#F3EADB` / `#B07D47` | `#FCD34D` / `#362A14` / `#F59E0B` |
| Bilgi | `#2C5282` / `#E3ECF7` / `#4A78B5` | `#93C5FD` / `#4A78B5/25` / `#60A5FA` |
| Nötr | `#4F544F` / `#ECEAE5` / `#7C817C` | `#A2B5A8` / `#1D3328` / `#6C8578` |
| Hata / silme | `#B3261E` / `#FBE9E7` / kenarlık `#F3D0CC` | `#FCA5A5` / `#B3261E/25` / kenarlık `#5C1D1A` |

Takvim etkinlik renkleri yalnızca takvimde kullanılır: sarı `#F7E9C9/#E9D3A0`, mor `#E6DFF1/#D3C7E6`, yeşil `#DDE7D9/#C5D6C0`, kırmızı `#F4D9D6/#E8BFBA` (koyu karşılıkları `globals.css` içinde). Fiyat vurgusu: `#F6EEDC` zemin, `#EADFC8` kenarlık.

Yeni bir renk gerekirse önce `globals.css` ve `figma-tokens.ts`'e açık+koyu çifti olarak eklenir, sonra bu tabloya yazılır.

## 3. Tipografi

- Gövde fontu **Inter** (`--font-inter`), başlık fontu **DM Serif Display** (`font-serif`). Başka font eklenmez.
- Sayfa başlığı (h1): `BannerHeader` kullanılır → `font-serif font-normal tracking-tight text-3xl md:text-[44px] lg:text-[48px] leading-[1.1]`.
- Kart / bölüm başlığı: `font-serif text-lg font-bold` (büyük bölümde `text-xl`). Ayarlar kartlarında `text-[15px] font-semibold` (Inter).
- Gövde metni `text-sm`; yoğun arayüzde (tablo, kart içi, form) varsayılan `text-xs`.
- Etiket ve küçük başlıklar: `text-xs font-semibold` veya `text-[11px] font-semibold uppercase tracking-wider`. En küçük boyut `text-[10px]`; daha küçüğü kullanılmaz.
- Ağırlıklar: `font-medium`, `font-semibold`, `font-bold`. `font-black` ve `font-light` kullanılmaz.

## 4. Boşluk, köşe, gölge

- 4px ızgarası: `gap-1.5 / 2 / 3 / 4`, iç boşluk `p-3 / 4 / 5 / 6`. Kart iç boşluğu `p-5` (geniş kartta `p-5 sm:p-6`). Sayfa kapsayıcısı `AppShell` içindeki `p-3.5 sm:p-5 md:p-8 max-w-[1600px]`; sayfalar kendi dış boşluğunu eklemez.
- Köşeler: kart ve modal `rounded-2xl`; buton, input, küçük kart `rounded-xl`; ikon butonu, küçük etiket `rounded-lg`; rozet, avatar, nokta, toggle `rounded-full`. Keyfi `rounded-[Npx]` değerleri yeni kodda kullanılmaz.
- Gölgeler hafiftir: kart ve buton `shadow-xs`, rozet ve ikon butonu `shadow-2xs`, açılır menü `shadow-lg`, modal `shadow-2xl`. Renkli/özel gölge yazılmaz.
- Geçişler: `transition-colors` (varsayılan) veya `transition-all duration-200`. Uzun ya da zıplayan animasyon kullanılmaz.

## 5. Bileşen kalıpları

**Kart**
```
rounded-2xl border border-[#E6E1D8] bg-[#FBFAF7] p-5 shadow-xs dark:border-[#243B2F] dark:bg-[#15221B]
```
Başlığı ve aksiyonu olan kart için `SettingsCard` deseni: başlık satırı `pb-4 mb-5 border-b`.

**Birincil buton**
```
flex items-center gap-2 rounded-xl bg-[#1F3327] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#2D3A32] dark:bg-[#3F8F55] dark:hover:bg-[#285A3B]
```
Küçük sürüm: `px-4 py-2 text-xs`. Sayfa başına tek birincil buton.

**İkincil (yumuşak) buton**
```
flex items-center gap-2 rounded-xl bg-[#EEEBE4] px-4 py-2.5 text-sm font-medium text-[#1C211E] transition-colors hover:bg-[#E6E1D8] dark:bg-[#1A2C23] dark:text-[#ECF3EE] dark:hover:bg-[#243B2F]
```
**Hayalet buton** (İptal vb.): `rounded-xl px-4 py-2 text-xs font-semibold text-[#5F665F] hover:bg-[#EEEBE4] dark:text-[#A2B5A8] dark:hover:bg-[#1A2C23]`.
**Tehlikeli buton**: hata renkleri (`bg-[#B3261E] text-white` ya da `bg-[#FBE9E7] text-[#B3261E]`), aynı boyutlar.
**İkon butonu**: `rounded-lg border border-[#E6E1D8] bg-[#EEEBE4] p-2 shadow-2xs` + koyu çifti; ikon `h-4 w-4`. Sadece ikon içeren butona `aria-label` veya `title` verilir.

**Form alanı** (input / select / textarea)
```
h-10 w-full rounded-xl border border-[#E6E1D8] bg-white px-3.5 text-sm text-[#1C211E] outline-none transition-colors hover:border-[#CFCAC0] focus:border-[#1F3327] focus:ring-1 focus:ring-[#1F3327] dark:border-[#243B2F] dark:bg-[#1A2C23] dark:text-[#ECF3EE] dark:focus:ring-[#3F8F55]
```
Etiket: `text-xs font-semibold text-[#5F665F] dark:text-[#A2B5A8]`, alanın üstünde, `mb-1`. Açma/kapama için `SettingsToggle` kullanılır; checkbox ile taklit edilmez.

**Durum rozeti**: her zaman `StatusBadge` (`rounded-full border px-2.5 py-0.5 text-xs font-semibold` + `h-1.5 w-1.5` nokta). Yeni durum gerekirse `StatusBadge` içindeki haritaya eklenir, yerinde yeni rozet yazılmaz.

**Tablo**
- Kapsayıcı: kart içinde `overflow-x-auto`.
- Başlık satırı: `border-b border-[#E6E1D8] bg-[#EEEBE4]/60 text-[11px] font-semibold uppercase tracking-wider text-[#5F665F]` + koyu çifti (`dark:bg-[#1A2C23]/80 dark:text-[#A2B5A8]`).
- Hücre: `py-3 px-4 text-xs`; satır ayracı `border-b border-[#E6E1D8] dark:border-[#243B2F]`; hover `hover:bg-[#F3F0EA] dark:hover:bg-[#1E3026]`.
- Boş liste: `EmptyState`.

**Modal**
- Kaplama: `fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200`.
- Panel: `relative w-full max-w-lg rounded-2xl border border-[#E6E1D8] bg-[#FBFAF7] p-6 shadow-2xl` + koyu çifti. Genişlik `max-w-md | lg | xl | 2xl`.
- Başlık `font-serif text-lg font-bold`, sağ üstte `X` kapatma ikonu; altta sağa yaslı `İptal` (hayalet) + birincil buton.
- Global modallar `ModalContext` üzerinden açılır ve `layout.tsx`'e eklenir; sayfa içinde kopya modal state'i kurulmaz.

**Bildirim**: geri bildirim için yalnızca `showToast(mesaj, "success" | "info" | "error")` (`ModalContext`). `alert()` / `confirm()` kullanılmaz.

## 6. Yerleşim

- Uygulama iskeleti `AppShell`: koyu `Sidebar` (zemin `#1A1B1A`, metin `#CDD5CF`) + `TopBar` + içerik. Sayfalar bu iskeleti değiştirmez.
- Her sayfa `BannerHeader` (başlık, açıklama, breadcrumb, aksiyonlar) ile başlar.
- Izgaralar mobil öncelikli: `grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4` gibi. Her ekran 375px genişlikte kırılmadan çalışmalıdır.

## 7. İkonlar

- Sadece `lucide-react`. Başka ikon seti veya emoji ikon olarak kullanılmaz.
- Boyutlar: satır içi `h-3.5 w-3.5`, buton ve liste `h-4 w-4`, kart başlığı `h-5 w-5`. Varsayılan stroke değiştirilmez.
- Renkli ikon kutucuğu: `rounded-xl bg-[#E7EEE6] p-2 text-[#2F5A3D]` + koyu çifti.

## 8. Koyu mod

- `ThemeProvider` `html` etiketine `dark` sınıfı ekler; Tailwind `dark:` varyantı `globals.css`'te tanımlıdır.
- Her yeni ekran iki temada da kontrol edilir. Koyu modda saf siyah (`#000`) ve saf beyaz zemin kullanılmaz; yüzeyler yeşil tonlu koyu renklerdir (bkz. tablo).

## 9. Metin ve dil

- Tüm arayüz metinleri **Türkçe** ve Türkçe karakterlerle yazılır (ı, ğ, ş, ç, ö, ü, İ). `lang="tr"` korunur.
- Buton, sekme, başlık ve menü öğeleri **Her Kelimenin Baş Harfi Büyük** yazılır: "Yeni Randevu", "Hasta Ekle", "Eşleşen Kayıt Bulunmadı". Açıklama ve toast mesajları normal cümle düzeninde, nokta ile biter: "Lütfen hasta adı ve T.C. kimlik numarasını giriniz."
- Hastaya/kullanıcıya hitap resmîdir ("giriniz", "seçiniz").
- Tarih, para ve telefon her zaman `formatDate`, `formatCurrency`, `formatPhone` (`src/lib/utils.ts`) ile biçimlenir: `05.12.2026`, `1.500,50`, `+90 532 123 45 67`. Para birimi `₺` ile gösterilir.
- Büyük harfe çevirmede `toLocaleUpperCase("tr-TR")` kullanılır (i → İ).

## 10. Kontrol listesi (her arayüz PR'ı için)

- [ ] Tüm renkler paletten ve her birinin `dark:` çifti var.
- [ ] Yeni font, ikon seti, gölge veya renk eklenmedi.
- [ ] Mevcut bileşenler (`BannerHeader`, `StatusBadge`, `EmptyState`, `SettingsCard`, `SettingsToggle`, `showToast`) yeniden yazılmadan kullanıldı.
- [ ] Köşe, boşluk ve yazı boyutları bu dosyadaki ölçülerden.
- [ ] Metinler Türkçe, başlık düzeni doğru, biçimlendirme `utils.ts` ile.
- [ ] 375px mobil genişlikte ve koyu modda kontrol edildi.
