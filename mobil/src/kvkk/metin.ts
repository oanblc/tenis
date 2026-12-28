/** Kişisel verilere ilişkin aydınlatma metni. Yalnızca sistemin gerçekten yaptığı işlemler yazılır; saklama veya aktarım değişirse burası da güncellenir. */
export const VERI_SORUMLUSU = '[Şirket unvanı, açık adres, MERSİS numarası, KEP ve e-posta adresi eklenecektir]';
/** Hukukçu onayı alınıp veri sorumlusu bilgileri eklenince kaldırılır. */
export const TASLAK = true;

export const AYDINLATMA: { baslik: string; maddeler: string[] }[] = [
  {
    baslik: 'Veri sorumlusu',
    maddeler: [
      `Kişisel verileriniz, 6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında veri sorumlusu olan ${VERI_SORUMLUSU} tarafından aşağıda açıklanan şekilde işlenmektedir.`,
    ],
  },
  {
    baslik: 'İşlenen veriler, amaçlar ve hukuki sebepler',
    maddeler: [
      'Adınız, soyadınız ve cep telefonu numaranız; hesabınızın açılması, kimliğinizin SMS koduyla doğrulanması ve oturumunuzun sürdürülmesi amacıyla, sözleşmenin kurulması ve ifası için gerekli olması nedeniyle işlenir (Kanun m. 5/2-c).',
      'Rezervasyon yaptığınız tesis, kort, tarih, saat, ücret, giriş kodu, onay ve iptal bilgileri; rezervasyonunuzun oluşturulması ve yürütülmesi amacıyla, aynı hukuki sebeple işlenir (m. 5/2-c).',
      'Ders paketleriniz, dersleriniz ve antrenörünüzün ders notları ile turnuva kayıtlarınız, maç programınız ve sonuçlarınız; derslerin ve turnuvaların yürütülmesi amacıyla, aynı hukuki sebeple işlenir (m. 5/2-c).',
      'Tesis yetkilisiyseniz tesisinizin adı, adresi ve konumu ile yetkili adı ve iletişim numarası; başvurunuzun incelenmesi ve tesisinizin yayımlanması amacıyla, aynı hukuki sebeple işlenir (m. 5/2-c).',
      'Doğrulama kodu isteme ve hatalı deneme sayıları ile kodun istendiği internet bağlantısının (IP) geri döndürülemeyen özeti; hesabınızın ve hizmetin yetkisiz girişlere ve kötüye kullanıma karşı korunması amacıyla, meşru menfaat hukuki sebebiyle işlenir (m. 5/2-f).',
    ],
  },
  {
    baslik: 'Verilerin toplanma yöntemi',
    maddeler: [
      'Verileriniz, uygulamadaki formları doldurmanız ve uygulamayı kullanmanız sırasında elektronik ortamda, tamamen otomatik yolla elde edilir.',
      'Ders paketi, ders ve turnuva kayıtlarınız, siz veya ilgili tesis tarafından uygulamaya girilir.',
      'Telefonla veya tesiste yaptığınız rezervasyonlarda adınız ve varsa telefon numaranız, tesis yetkilisi tarafından uygulamaya girilir.',
    ],
  },
  {
    baslik: 'Konum, fotoğraf ve videolar',
    maddeler: [
      'Konum izni verirseniz bulunduğunuz il, telefonunuzun işletim sistemi sağlayıcısının (Apple veya Google) adres hizmetiyle belirlenir. Konumunuzun koordinatları Federico Sports sunucularına gönderilmez ve saklanmaz.',
      'Maç sırasında çektiğiniz fotoğraf ve videolar sunucuya yüklenir. Çekimleri yalnızca çeken kişi ile maçın oyuncuları görebilir ve kaldırabilir. Bağlantı kurulamadığında çekim, yükleme tamamlanana kadar telefonunuzda tutulur.',
    ],
  },
  {
    baslik: 'Yayımlanan maç skorları',
    maddeler: [
      'Maçınızın skoru, yalnızca siz yayımlamayı seçerseniz web sitesinde ve uygulamada herkese açık olarak gösterilir. Adınızın yanında soyadınızın yalnızca ilk harfi yazılır. Oyuncu profiliniz diğer oyunculara açıksa oyun seviyeniz, iliniz ve tanıtım yazınız da bu skor üzerinden herkese gösterilir. Tercihinizi dilediğiniz zaman kapatabilirsiniz.',
      'Katıldığınız turnuvanın programı, sonuçları ve sıralamaları, düzenleyen tesisin tercihine bağlı olarak aynı ad biçimiyle herkese açık gösterilebilir. Bu yayının hukuki sebebi [hukukçu tarafından belirlenecektir].',
    ],
  },
  {
    baslik: 'Verilerin aktarılması',
    maddeler: [
      'Adınız, telefon numaranız ve rezervasyon bilgileriniz, rezervasyonunuzun yürütülebilmesi için yalnızca rezervasyon yaptığınız tesise iletilir.',
      'Telefon numaranız ve mesaj metni, doğrulama kodu ile rezervasyon değişikliklerinin gönderilmesi amacıyla SMS hizmeti sağlayıcısına iletilir.',
      'Verileriniz, barındırma hizmeti alınan Railway altyapısında, Hollanda’da bulunan sunucularda saklanır. Bu nedenle verileriniz yurt dışına aktarılmaktadır. Aktarım, Kanun’un 9. maddesinde öngörülen [uygun güvence hukukçu tarafından belirlenecektir] kapsamında yapılır.',
      'Verileriniz, hukuki yükümlülük bulunması hâlinde yetkili kamu kurumlarına iletilebilir (m. 5/2-ç).',
    ],
  },
  {
    baslik: 'Saklama süreleri',
    maddeler: [
      'Hesap ve rezervasyon bilgileriniz, hesabınız açık olduğu sürece saklanır. Hesabınızı sildiğinizde hesap kaydınız silinir; geçmiş rezervasyonlardan adınız ve telefon numaranız, sunucudan ise çektiğiniz fotoğraf ve videolar kaldırılır.',
      'Doğrulama kodu ve bağlantı özeti kayıtları en geç yaklaşık 25 saat, kullanılmayan oturumlar 90 gün sonunda silinir.',
      'Günlük yedekler 30 gün saklanır. Sildiğiniz veriler bu sürenin sonunda yedeklerden de kaldırılmış olur.',
    ],
  },
  {
    baslik: 'Haklarınız',
    maddeler: [
      'Kanun’un 11. maddesi uyarınca verilerinizin işlenip işlenmediğini öğrenme, işlenmişse bilgi talep etme, işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme hakkına sahipsiniz.',
      'Verilerinizin aktarıldığı yurt içindeki ve yurt dışındaki üçüncü kişileri bilme, eksik veya yanlış işlenen verilerin düzeltilmesini, Kanun’daki şartlar çerçevesinde silinmesini veya yok edilmesini ve bu işlemlerin verilerin aktarıldığı kişilere bildirilmesini isteme hakkına sahipsiniz.',
      'Yalnızca otomatik sistemlerle yapılan analiz sonucunda aleyhinize bir sonucun ortaya çıkmasına itiraz etme ve verilerinizin kanuna aykırı işlenmesi nedeniyle uğradığınız zararın giderilmesini talep etme hakkına sahipsiniz.',
      'Adınızı düzeltme ve hesabınızı silme işlemlerini Hesap bilgileri sayfasından yapabilirsiniz. Diğer taleplerinizi yukarıdaki iletişim adreslerine Türkçe olarak iletebilirsiniz. Talepleriniz en geç 30 gün içinde ücretsiz olarak sonuçlandırılır; işlem ayrıca bir maliyet gerektirirse Kurulun belirlediği ücret istenebilir.',
    ],
  },
];
