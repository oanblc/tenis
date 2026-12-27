# Rakip bulma ve maç teklifi

Oyuncunun kendi seviyesine uygun bir rakip bulmasından maç sonucunun onaylanmasına kadar olan akış.

## Akış

| Adım | Ne olur |
|---|---|
| 1. Profil | Oyuncu seviyesini, oynayabileceği semtleri ve uygun zamanlarını belirtir. |
| 2. Rakip | Seviyesi yakın, semti ve zamanı ortak olan oyuncular listenin başında yer alır. |
| 3. Tesis ve saat | Teklifi gönderen oyuncu tesisi, kortu ve saati seçer. Rakibin tercih ettiği semtlerdeki tesisler önce gösterilir. |
| 4. Teklif | Ücret paylaşımı ve isteğe bağlı bir notla gönderilir. |
| 5. Yanıt | Rakip kabul eder, reddeder veya farklı bir saat önerir. |
| 6. Rezervasyon | Kabul edildiğinde kort, teklifi gönderen adına ayrılır; rakip rezervasyonun oyuncularına eklenir. |
| 7. Maç | Rezervasyon saatinde maç başlatılır. Rakip kod girmeden maçı görür ve sonucu onaylar. |

## Kurallar

1. **Kişisel bilgi:** Telefon numarası hiçbir oyuncuya gösterilmez. Soyadın ilk harfi görünür; tam ad yalnızca teklif kabul edildiğinde açılır.
2. **Yaş:** Profil oluşturan kişi 18 yaşını doldurduğunu beyan eder.
3. **Görünürlük:** Profil kapatılabilir. Profili kapalı oyuncu listede yer almaz, teklif gönderip alamaz.
4. **Kort ne zaman ayrılır:** Teklif kortu tutmaz; kort kabul anında ayrılır. O sırada kort dolmuşsa veya ücret değişmişse maç kesinleşmez ve iki taraf da bilgilendirilir.
5. **Tesis kuralları geçerlidir:** Onay gerektiren saatlerde kabul edilen teklif tesisin onayına sunulur; sonuç iki oyuncuya da bildirilir. Açık rezervasyon ve günlük süre sınırları teklifi gönderen için uygulanır.
6. **Süre:** Maç en erken 3 saat sonrasına teklif edilir. Yanıt süresi 24 saattir ve en geç maça 2 saat kala sona erer.
7. **Sınır:** Aynı anda en fazla 3 teklif yanıt bekleyebilir; aynı oyuncuya ikinci bir bekleyen teklif gönderilemez.
8. **Aynı saat:** Bir saat için birden fazla oyuncuya teklif gönderilebilir. İlk kabulde, iki oyuncunun aynı saate gönderdiği diğer teklifler kapanır.
9. **Farklı saat önerisi:** Rakibin gönderdiği yeni teklif, öncekinin yerine geçer.
10. **Ücret:** Kort ücreti tesiste ödenir. Yarı yarıya paylaşım veya tamamını teklif edenin ödemesi seçilir; bu bilgi oyuncular arasındadır, tesis paylaşımı izlemez.
11. **Kort ayrılamazsa:** Kabul sırasında saat dolmuşsa, teklif edenin rezervasyon sınırı dolmuşsa, tesis ücretini veya koşullarını değiştirmişse ya da teklif edenin aynı saatte başka bir kaydı varsa kort ayrılmaz. Neden iki oyuncuya da bildirilir.
12. **Engelleme:** Engellenen oyuncuyla karşılıklı görünürlük ve teklif kapanır. Kesinleşmiş maçlar değişmez.
13. **Vazgeçme:** Kabulden sonra rezervasyonun iptal ve ayrılma kuralları geçerlidir; diğer oyuncuya bildirim gider.
14. **Hesap silme:** Profil kaldırılır, bekleyen teklifler kapatılır. Profili yönetim tarafından kapatılmış oyuncunun yalnızca telefon numarası ve kapatma kararı saklanır; yeniden kaydolduğunda karar geçerliliğini korur.

## Oyuncu şikâyeti

1. **Kim şikâyet edilebilir:** Listede görünen veya aralarında teklif bulunan oyuncu. Engellenen ya da profilini gizleyen oyuncu da önceki teklifin sayfasından şikâyet edilebilir.
2. **Nedenler:** Rahatsız edici davranış, maça gelmedi, yanıltıcı profil, uygunsuz içerik ve diğer neden. "Maça gelmedi" yalnızca teklifle veya davetle birlikte yer alınan, saati geçmiş bir kort rezervasyonu varsa seçilebilir; "Diğer neden" için açıklama zorunludur.
3. **Gizlilik:** Şikâyet edilen oyuncuya şikâyet bildirilmez, uyarı ve kapatma kararlarında şikâyet edenin adı yer almaz. Telefon numaraları yönetim ekranında da gösterilmez.
4. **Sınır:** Aynı oyuncu hakkında tek, toplamda en fazla 5 şikâyet inceleme bekleyebilir.
5. **Kararlar:** Yönetim ihlal bulunmadığına karar verir, oyuncuyu uyarır veya profili kapatır. Uyarının açıklaması oyuncu profilinde 30 gün gösterilir.
6. **Kapalı profil:** Listeden kalkar, teklif gönderip alamaz, bekleyen teklifleri kapanır. Kesinleşmiş maçlar ve kort rezervasyonu etkilenmez. Profili yalnızca yönetim yeniden açar.
7. **Sonuç:** Şikâyet eden kişiye incelemenin tamamlandığı bildirilir, verilen karar paylaşılmaz.

Bildirim metinleri [BILDIRIMLER.md](BILDIRIMLER.md) belgesindedir.

## Bu sürümde bulunmayanlar

Oyuncular arasında mesajlaşma, karara itiraz, çiftler maçı için rakip arama, seviyenin maç sonuçlarına göre güncellenmesi.

## Profilde maç paylaşımı

- Oyuncu, bitmiş maçlarından seçtiklerini profilinde yayınlar; seçilmeyen maç kimseye gösterilmez. Paylaşım istenildiği zaman kaldırılabilir.
- Yalnızca oynadığı maçı paylaşabilir. İtiraz edilen sonuç paylaşılamaz; sonradan itiraz edilirse profilde kendiliğinden gizlenir. Maçı başlatan kişi, onaylanmamış sonucu düzeltip yeniden onaya sunabilir.
- Yarıda bitirilen maçta önde olan oyuncu kazanmış sayılır; eşitlikte maç berabere yazılır.
- İptal edilen turnuvada derece verilmez.
- Rakibin onaylamadığı sonuç "rakip onayı yok" ifadesiyle gösterilir.
- Rakibin adı, yalnızca kendi oyuncu profili açıksa kısaltılarak yazılır; değilse "Rakip oyuncu" yazılır.
- En fazla 50 maç paylaşılabilir.
- Turnuva maçları da paylaşılabilir ve turnuva adı altında tek kartta gösterilir. Sonucu tesis kaydettiği için rakip onayı aranmaz ve maç, onaylanmış maç sayısına eklenir. Hükmen sonuçlanan maç paylaşılamaz.

## Rakip geçmişi, turnuva dereceleri ve sonuç görseli

- Bir oyuncunun profilinde, bakan kişiyle aralarındaki onaylanmış maçların özeti yer alır. Bu özeti yalnızca iki oyuncu görür. Daha önce maç yapıldıysa teklif düğmesi "Rövanş teklif et" olur.
- Şampiyon, finalist ve yarı finalist dereceleri oyuncu seçerse profilin üst kısmında gösterilir. Hükmen sonuçlanan final de dereceyi belirler.
- Sonuç görseli 1080x1350 boyutundadır ve telefonun paylaşım penceresiyle gönderilir. Rakibin adı kendiliğinden yazılmaz; yalnızca rakibin profili açıksa ve paylaşan kişi seçerse eklenir.
