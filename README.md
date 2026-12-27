# Federico Sports

Tenis kortu rezervasyonu, rakip bulma, canlı skor, ders ve turnuva takibi.

| Klasör | İçerik |
| --- | --- |
| `mobil/` | Mobil uygulama (Expo SDK 57). Şu an örnek veriyle çalışır. |
| `sunucu/` | SMS doğrulama sunucusu. Netgsm bilgileri depoda tutulmaz; dosya yolu `NETGSM_ENV` ile verilir. |
| `api/` | Veritabanı (MongoDB), medya deposu ve günlük yedek. Fotoğraf ve videolar telefondan doğrudan depoya yüklenir. Railway'de ayrı servistir; mobil uygulama henüz bağlı değildir. |
| `site/` | Tanıtım sitesi. Railway bu klasörü yayınlar. |
| `site-kaynak/` | Sitenin metinleri. `sayfa.html` düzenlenir, `python3 site-kaynak/uret.py` ile `site/index.html` üretilir. |
| `logo/` | Logo dosyaları |

## Çalıştırma

```bash
cd mobil && npm install && npx expo start
```

```bash
python3 -m http.server 8120 --directory site
```

`main` dalına gönderilen site değişiklikleri Railway tarafından yayınlanır.

`api/` değişiklikleri de aynı şekilde yayınlanır. İzlenen klasör, sağlık denetimi ve bölge ayarları Railway'deki servis ayarlarında durur. Yayındaki servisi denemek için Railway'deki Console sekmesinde `node deneme.js`, yedeği ayrı bir veritabanına yüklemek için `node geri-yukle.js YYYY-AA-GG hedef` çalıştırılır.
