# DentaSphere röntgen bağlantı ajanı

Röntgen programının bir klasöre aktardığı filmleri kliniğin DentaSphere hesabına gönderen küçük Windows programı. Filmler uygulamada **Görüntüler > Eşleşmeyi Bekleyenler** bölümüne düşer; ekipten biri hastayı onaylayınca arşive girer.

## Kurulum (klinikte)

1. DentaSphere'de **Ayarlar > Röntgen Bağlantısı > Bilgisayar Bağla** ile kod alın (10 dakika geçerli, tek kullanımlık).
2. Röntgen programının kurulu olduğu bilgisayarda `dentasphere-ajan.exe` dosyasını açın. Dosya imzasız olduğu için Windows uyarır: **Ek bilgi > Yine de çalıştır**.
3. Sunucu adresini, filmlerin aktarıldığı klasörü ve kodu girin.

Ajan her Windows oturumunda kendiliğinden başlar. Yönetici yetkisi istemez; oturumu açan kullanıcı için kurulur. Durumu görmek, yeniden kurmak ya da kaldırmak için aynı dosya tekrar açılır.

## Nasıl davranır

- Klasöre ve alt klasörlerine 10 saniyede bir bakar. Bir dosyayı iki bakış arasında değişmediyse gönderir.
- Kurulumdan önce klasörde olan filmleri göndermez.
- Klinikteki dosyaları silmez, taşımaz, değiştirmez; kopyalarını tutmaz.
- JPEG ve PNG olduğu gibi, BMP ve TIFF kayıpsız PNG olarak gider. 4 MB'ı aşan film yüksek kaliteli JPEG'e çevrilir. DICOM (`.dcm`) gönderilmez.
- İnternet yoksa en geç 5 dakikada bir yeniden dener. Sunucunun kabul etmediği dosya atlanır.
- Hasta numarası (`HS-10248` ya da `10248`) dosya ya da klasör adında geçerse uygulama o hastayı önerir.

`%LocalAppData%\DentaSphere` klasöründe ayarlar, gönderilen dosyaların özetleri ve `ajan.log` durur. Anahtar DPAPI ile şifrelidir; günlükte dosya ya da hasta adı yazmaz.

## Geliştirme

```sh
go test ./...
GOOS=windows go build -trimpath -ldflags "-s -w -H=windowsgui" -o dentasphere-ajan.exe .
```

CI testleri Windows'ta da çalıştırır ve `dentasphere-ajan` adıyla derlenmiş dosyayı ekler. Windows dışında `go run .` ile kurulup `go run . izle` ile denenebilir.
