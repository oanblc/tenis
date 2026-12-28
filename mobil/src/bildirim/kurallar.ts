import type { Gorunum, Kullanici } from '@/giris/servis';
import { baslangicMs } from '@/rezervasyon/kurallar';
import type { SimgeAdi } from '@/tasarim/simge';
import { gunEkle, gunParcala, saatDakika, saatYaz, trSimdi } from '@/tesis/saat';
import type { Gun } from '@/tesis/tipler';

/** Kişinin kapatabildiği bildirim türleri; diğerleri her zaman gönderilir. */
export type Grup = 'hatirlatma' | 'davet' | 'teklif' | 'mac' | 'not';
type Yazi = [baslik: string, metin: string];
/** Tarihler listede sonradan okunduğunda da doğru kalsın diye "Bugün" gibi göreli yazılmaz. */
export const anYaz = (gun: Gun, saat: number) => `${gunParcala(gun).uzun} ${saatYaz(saat)}`;
const ek = (nedeniyle?: string) => (nedeniyle ? `${nedeniyle} ` : '');

const t = <P,>(simge: SimgeAdi, yaz: (p: P) => Yazi, grup?: Grup) => ({ simge, yaz, grup });

/** Bütün bildirimlerin metinleri; BILDIRIMLER.md ile aynı olduğu testte denetlenir. */
export const BILDIRIM = {
  // Oyuncu: kort rezervasyonu
  rezOnay: t('onay', (p: { tesis: string; kort: string; an: string }) => ['Rezervasyonunuz onaylandı', `${p.tesis}, ${p.kort}, ${p.an}. Giriş kodunuz rezervasyon ayrıntısında yer almaktadır.`]),
  rezRet: t('kapali', (p: { tesis: string; an: string }) => ['Rezervasyon talebiniz onaylanmadı', `${p.tesis}, ${p.an} talebinizi onaylamamıştır. Farklı bir saat seçebilirsiniz.`]),
  rezSure: t('gecmis', (p: { tesis: string; an: string }) => ['Talebinizin yanıt süresi doldu', `${p.tesis}, ${p.an} talebinizi süresi içinde yanıtlamamıştır. Farklı bir saat seçebilirsiniz.`]),
  rezIptal: t('kapali', (p: { an: string; nedeniyle?: string }) => ['Rezervasyonunuz iptal edildi', `${p.an} rezervasyonunuz tesis tarafından ${ek(p.nedeniyle)}iptal edilmiştir. Ücret alınmaz.`]),
  rezKort: t('kort', (p: { an: string; nedeniyle: string; kort: string; ders?: boolean }) => ['Kortunuz değişti', `${p.an} ${p.ders ? 'dersinizin' : 'rezervasyonunuzun'} kortu ${p.nedeniyle} değiştirilmiştir. Yeni kortunuz: ${p.kort}. Saatiniz aynıdır.`]),
  rezKisa: t('gecmis', (p: { kort: string; nedeniyle: string; aralik: string }) => ['Rezervasyonunuz kısaltıldı', `${p.kort}, ${p.nedeniyle} kapatılmıştır. Yeni saat aralığınız: ${p.aralik}. Ücret yalnızca kullanılan süre için alınır.`]),
  rezAdiniza: t('takvim', (p: { tesis: string; kort: string; an: string }) => ['Adınıza rezervasyon oluşturuldu', `${p.tesis}, ${p.kort}, ${p.an}.`]),
  rezHatirlat: t('takvim', (p: { tesis: string; kort: string; saat: string; yarin?: boolean }) => [p.yarin ? 'Yarın rezervasyonunuz var' : 'Rezervasyonunuza 2 saat kaldı', `${p.tesis}, ${p.kort}, saat ${p.saat}.`], 'hatirlatma'),
  saatBosaldi: t('zil', (p: { tesis: string; kort: string; an: string }) => ['Takip ettiğiniz saat boşaldı', `${p.tesis}, ${p.kort}, ${p.an}. Saat, rezervasyonu ilk oluşturan oyuncuya ayrılır.`]),
  // Oyuncu: davet ve maç
  davetKabul: t('kisiler', (p: { ad: string; an: string }) => [`${p.ad} davetinizi kabul etti`, `${p.an} rezervasyonunuzun oyuncularına eklenmiştir.`], 'davet'),
  davetAyrildi: t('kisiler', (p: { ad: string; tesis: string; an: string }) => [`${p.ad} rezervasyondan ayrıldı`, `${p.tesis}, ${p.an}.`], 'davet'),
  davetCikarildi: t('kapali', (p: { ad: string; an: string }) => ['Rezervasyondan çıkarıldınız', `${p.ad}, sizi ${p.an} rezervasyonunun oyuncularından çıkarmıştır.`], 'davet'),
  davetIptal: t('kapali', (p: { ad: string; an: string }) => ['Rezervasyon iptal edildi', `${p.ad}, davetli olduğunuz ${p.an} rezervasyonunu iptal etmiştir.`]),
  davetOnay: t('onay', (p: { tesis: string; kort: string; an: string }) => ['Davetli olduğunuz rezervasyon onaylandı', `${p.tesis}, ${p.kort}, ${p.an}. Giriş kodunuz rezervasyon ayrıntısında yer almaktadır.`]),
  davetRet: t('kapali', (p: { tesis: string; an: string }) => ['Davetli olduğunuz rezervasyon onaylanmadı', `${p.tesis}, ${p.an} talebini onaylamamıştır. Bu saat için kort ayrılmamıştır.`]),
  macYetki: t('top', (p: { oyuncular: string }) => ['Skoru siz giriyorsunuz', `${p.oyuncular} maçında skor girme yetkisi size verilmiştir.`], 'mac'),
  macOnayBekler: t('soru', (p: { oyuncular: string; skor: string }) => ['Maç sonucu onayınızı bekliyor', `${p.oyuncular}: ${p.skor}. Sonucu onaylayabilir veya itiraz edebilirsiniz.`], 'mac'),
  macOnaylandi: t('onay', (p: { skor: string; ad: string }) => ['Maç sonucu onaylandı', `${p.skor} sonucu ${p.ad} tarafından onaylanmıştır.`], 'mac'),
  macItiraz: t('uyari', (p: { skor: string; ad: string }) => ['Maç sonucuna itiraz edildi', `${p.skor} sonucunun doğru olmadığı ${p.ad} tarafından bildirilmiştir.`], 'mac'),
  macSon12: t('gecmis', (p: { oyuncular: string }) => ['Maç sonucu için son 12 saat', `${p.oyuncular} maçının sonucu yanıtlanmazsa onaysız olarak kaydedilecektir.`], 'hatirlatma'),
  // Oyuncu: maç teklifi
  teklifGeldi: t('top', (p: { ad: string; tesis: string; an: string; son: string; karsi?: boolean }) => [p.karsi ? `${p.ad} farklı bir saat önerdi` : `${p.ad} size maç teklif etti`, `${p.tesis}, ${p.an}. Yanıt için son zaman: ${p.son}.`], 'teklif'),
  teklifKabul: t('onay', (p: { ad: string; tesis: string; kort: string; an: string; onay?: boolean }) => [`${p.ad} maç teklifinizi kabul etti`, `${p.tesis}, ${p.kort}, ${p.an}. ${p.onay ? 'Kort talebiniz tesisin onayına sunulmuştur.' : 'Kort adınıza ayrılmıştır.'}`]),
  teklifRet: t('kapali', (p: { ad: string; an: string }) => ['Maç teklifiniz kabul edilmedi', `${p.ad}, ${p.an} teklifinizi kabul etmemiştir. Farklı bir saat veya oyuncu seçebilirsiniz.`], 'teklif'),
  teklifGeri: t('geri', (p: { ad: string; an: string }) => ['Maç teklifi geri çekildi', `${p.ad} ile ${p.an} maçı için gönderilen teklif geçerliliğini yitirmiştir.`], 'teklif'),
  teklifDolu: t('uyari', (p: { ad: string; tesis: string; an: string; neden?: string }) => ['Maçınız için kort ayrılamadı', `${p.ad} teklifinizi kabul etmiştir; ancak ${p.tesis}, ${p.an} için kort ayrılamamıştır. ${p.neden ? `${p.neden} ` : ''}Farklı bir saat önerebilirsiniz.`]),
  teklifSure: t('gecmis', (p: { ad: string; an: string }) => ['Maç teklifinizin süresi doldu', `${p.ad}, ${p.an} teklifinizi süresi içinde yanıtlamamıştır.`], 'teklif'),
  // Oyuncu: şikâyet ve oyuncu profili
  sikayetSonuc: t('onay', (p: { ad: string }) => ['Şikâyetiniz sonuçlandırıldı', `${p.ad} hakkındaki şikâyetiniz platform yönetimi tarafından incelenmiştir.`]),
  oyuncuUyari: t('uyari', () => ['Oyuncu profilinizle ilgili uyarı', 'Platform yönetiminin açıklamasını oyuncu profilinizden inceleyebilirsiniz.']),
  profilKapandi: t('kapali', () => ['Oyuncu profiliniz kapatıldı', 'Platform yönetiminin açıklamasını oyuncu profilinizden inceleyebilirsiniz.']),
  profilAcildi: t('onay', () => ['Oyuncu profiliniz yeniden açıldı', 'Rakip arayabilir ve maç teklifi gönderebilirsiniz.']),
  // Oyuncu: ders ve paket
  paketOnay: t('dersler', (p: { ders: number; antrenor: string }) => ['Ders paketiniz tanımlandı', `${p.ders} derslik paketiniz ${p.antrenor} ile kullanıma açılmıştır. Ders saatinizi seçebilirsiniz.`]),
  paketRet: t('kapali', (p: { tesis: string; ders: number }) => ['Paket talebiniz onaylanmadı', `${p.tesis}, ${p.ders} derslik paket talebinizi onaylamamıştır.`]),
  dersDustu: t('dersler', (p: { an: string; kalan: number }) => ['Paketinizden 1 ders düşüldü', `${p.an} dersi için katılımınız işlenmiştir. Kalan ders hakkınız: ${p.kalan}.`]),
  dersGelmedi: t('uyari', (p: { an: string; kalan: number }) => ['Derse katılmadığınız kaydedildi', `${p.an} dersi için paketinizden 1 ders düşülmüştür. Kalan ders hakkınız: ${p.kalan}.`]),
  dersIade: t('geri', (p: { an: string; kalan: number }) => ['Ders hakkınız iade edildi', `${p.an} dersinin hakkı paketinize iade edilmiştir. Kalan ders hakkınız: ${p.kalan}.`]),
  dersIptal: t('kapali', (p: { an: string }) => ['Dersiniz iptal edildi', `${p.an} dersiniz tesis tarafından iptal edilmiştir. Ders hakkınız paketinize iade edilmiştir.`]),
  dersNot: t('belge', (p: { antrenor: string; gun: string }) => ['Antrenörünüz bir not paylaştı', `${p.antrenor}, ${p.gun} dersinizle ilgili not eklemiştir.`], 'not'),
  dersHatirlat: t('dersler', (p: { an: string; antrenor: string; son: string }) => ['Dersiniz yaklaşıyor', `${p.an}, ${p.antrenor}. Ders hakkınız düşülmeden iptal için son zaman: ${p.son}.`], 'hatirlatma'),
  paketHatirlat: t('gecmis', (p: { kalan: number; tarih: string }) => ['Paketinizin süresi yaklaşıyor', `${p.kalan} ders hakkınız için son kullanım tarihi ${p.tarih}. Tesisten ek süre isteyebilirsiniz.`], 'hatirlatma'),
  paketHoca: t('dersler', (p: { antrenor: string }) => ['Antrenörünüz değişti', `Ders paketiniz ${p.antrenor} ile devam edecektir. Ayrılmış derslerinizi paket sayfasından inceleyebilirsiniz.`]),
  paketIptal: t('kapali', (p: { tesis: string; ders: number }) => ['Ders paketiniz iptal edildi', `${p.tesis}, ${p.ders} derslik paketinizi ve ayrılmış derslerinizi iptal etmiştir.`]),
  paketUzadi: t('onay', (p: { tarih: string }) => ['Paketinizin süresi uzatıldı', `Yeni son kullanım tarihi: ${p.tarih}.`]),
  paketUzamadi: t('kapali', (p: { tarih: string }) => ['Ek süre isteğiniz onaylanmadı', `Paketinizin son kullanım tarihi ${p.tarih} olarak geçerlidir.`]),
  // Oyuncu: turnuva
  kayitOnay: t('kupa', (p: { turnuva: string; kategori: string }) => ['Turnuva kaydınız onaylandı', `${p.turnuva}, ${p.kategori} kategorisi.`]),
  kayitYedek: t('gecmis', (p: { turnuva: string; kategori: string }) => ['Yedek listeye alındınız', `${p.turnuva}, ${p.kategori} kontenjanı dolmuştur. Yer açılırsa tesis kaydınızı onaylayabilir.`]),
  kayitRet: t('kapali', (p: { turnuva: string }) => ['Turnuva kaydınız onaylanmadı', `${p.turnuva} kaydınızla ilgili tesisin açıklamasını inceleyebilirsiniz.`]),
  kayitSon: t('kapali', (p: { turnuva: string }) => ['Turnuva kaydınız sonlandırıldı', `${p.turnuva} kaydınız tesis tarafından sonlandırılmıştır.`]),
  programYayin: t('kupa', (p: { turnuva: string; mac?: { an: string; rakip: string } }) => ['Maç programı yayımlandı', `${p.turnuva}. ${p.mac ? `İlk maçınız: ${p.mac.an}, rakibiniz ${p.mac.rakip}.` : 'Maçlarınızı programdan inceleyebilirsiniz.'}`]),
  macBelirlendi: t('takvim', (p: { rakip: string; an: string; kort: string }) => ['Maç saatiniz belirlendi', `${p.rakip} ile maçınız: ${p.an}, ${p.kort}.`]),
  macSaati: t('takvim', (p: { rakip: string; an: string; kort: string }) => ['Maç saatiniz değişti', `${p.rakip} ile maçınızın yeni saati: ${p.an}, ${p.kort}.`]),
  macSaatsiz: t('uyari', (p: { rakip: string; nedeniyle?: string }) => ['Maçınızın saati yeniden belirlenecek', `${p.rakip} ile maçınız ${ek(p.nedeniyle)}ertelenmiştir. Erteleme hakkınız kullanılmamıştır.`]),
  rakipDegisti: t('degistir', (p: { turnuva: string; rakip: string; an?: string }) => ['Rakibiniz değişti', `${p.turnuva}, yeni rakibiniz ${p.rakip}. ${p.an ? `Maç saatiniz: ${p.an}.` : 'Maç saatiniz ayrıca bildirilecektir.'}`]),
  macYarin: t('kupa', (p: { an: string; kort: string; rakip: string; gelis: string }) => ['Yarın turnuva maçınız var', `${p.an}, ${p.kort}, rakibiniz ${p.rakip}. En geç ${p.gelis} itibarıyla tesiste bulunmanız gerekmektedir.`], 'hatirlatma'),
  macHatirlat: t('kupa', (p: { rakip: string; saat: string; kort: string }) => ['Turnuva maçınıza 2 saat kaldı', `${p.rakip} ile maçınız saat ${p.saat} itibarıyla ${p.kort} üzerinde başlayacaktır.`], 'hatirlatma'),
  eleme: t('kupa', (p: { turnuva: string; tur: string; rakip?: string; an?: string }) => ['Elemelere kaldınız', `${p.turnuva}, ${p.tur}. ${!p.rakip ? 'Rakibiniz, önceki tur tamamlandığında belli olacaktır.' : p.an ? `Rakibiniz ${p.rakip}, maç saatiniz ${p.an}.` : `Rakibiniz ${p.rakip}. Maç saatiniz ayrıca bildirilecektir.`}`]),
  macSonuc: t('kupa', (p: { oyuncular: string; skor: string }) => ['Maç sonucunuz kaydedildi', `${p.oyuncular}: ${p.skor}.`]),
  turnuvaIptal: t('kapali', (p: { turnuva: string; tesis: string }) => ['Turnuva iptal edildi', `${p.turnuva}, ${p.tesis} tarafından iptal edilmiştir.`]),
  turnuvaUzadi: t('takvim', (p: { turnuva: string; tarih: string }) => ['Turnuvanın bitiş tarihi değişti', `${p.turnuva}, yeni bitiş tarihi: ${p.tarih}.`]),
  // Tesis yetkilisi
  talep: t('talepler', (p: { ad: string; kort: string; an: string; son: string }) => ['Yeni rezervasyon talebi', `${p.ad}, ${p.kort}, ${p.an}. Yanıt için son zaman: ${p.son}.`]),
  talepSure: t('gecmis', (p: { ad: string; an: string; son: string }) => ['Talebin yanıt süresi doluyor', `${p.ad}, ${p.an} talebi ${p.son} itibarıyla kapanacaktır.`]),
  oyuncuIptal: t('kapali', (p: { ad: string; kort: string; an: string }) => ['Rezervasyon iptal edildi', `${p.ad}, ${p.kort}, ${p.an} rezervasyonunu iptal etmiştir. Saat yeniden açılmıştır.`]),
  paketTalep: t('dersler', (p: { ad: string; antrenor: string; ders: number }) => ['Yeni ders paketi talebi', `${p.ad}, ${p.antrenor} için ${p.ders} derslik paket talep etmiştir.`]),
  uzatmaTalep: t('gecmis', (p: { ad: string; kalan: number }) => ['Paket için ek süre isteği', `${p.ad}, ${p.kalan} ders hakkı için ek süre istemektedir.`]),
  katilimlar: t('uyari', (p: { sayi: number }) => ['Katılımı işlenmemiş dersler var', `${p.sayi} dersin katılım bilgisi beklenmektedir.`]),
  turnuvaKaydi: t('kupa', (p: { ad: string; turnuva: string; kategori: string }) => ['Yeni turnuva kaydı', `${p.ad}, ${p.turnuva}, ${p.kategori} kategorisi.`]),
  turnuvaCekildi: t('kapali', (p: { ad: string; turnuva: string }) => ['Bir oyuncu turnuvadan çekildi', `${p.ad}, ${p.turnuva}. Maç programını kontrol etmeniz gerekebilir.`]),
  macErtelendi: t('takvim', (p: { oyuncular: string; an: string; kort: string }) => ['Turnuva maçı ertelendi', `${p.oyuncular}. Yeni saat: ${p.an}, ${p.kort}.`]),
  tesisYayin: t('onay', (p: { tesis: string }) => ['Tesisiniz yayımlandı', `${p.tesis} artık oyuncuların tesis listesinde yer almaktadır.`]),
  tesisDuzeltme: t('uyari', (p: { tesis: string }) => ['Tesis bilgileriniz için düzeltme gerekiyor', `${p.tesis} ile ilgili açıklamayı inceleyerek bilgilerinizi yeniden gönderebilirsiniz.`]),
  // Antrenör
  hocaEklendi: t('bina', (p: { tesis: string }) => ['Antrenör olarak eklendiniz', `${p.tesis} sizi antrenör olarak eklemiştir. Çalışma saatlerinizi belirtmediğiniz sürece tesisin açık olduğu bütün saatlere ders ayrılabilir.`]),
  hocaDers: t('dersler', (p: { ad: string; an: string; tesis: string; kort: string }) => ['Yeni ders', `${p.ad}, ${p.an}, ${p.tesis}, ${p.kort}.`]),
  hocaIptal: t('kapali', (p: { ad: string; an: string }) => ['Ders iptal edildi', `${p.ad}, ${p.an}. Bu saat yeniden uygun duruma gelmiştir.`]),
  hocaAktarildi: t('degistir', (p: { ad: string; an: string }) => ['Ders başka bir antrenöre aktarıldı', `${p.ad}, ${p.an} dersi programınızdan çıkarılmıştır.`]),
  hocaKort: t('kort', (p: { ad: string; an: string; kort: string }) => ['Dersinizin kortu değişti', `${p.ad}, ${p.an} dersi ${p.kort} üzerinde yapılacaktır.`]),
  hocaGun: t('takvim', (p: { sayi: number; saat: string; ad: string; kort: string }) => [`Yarın ${p.sayi} dersiniz var`, `İlk ders saat ${p.saat}, ${p.ad}, ${p.kort}.`], 'hatirlatma'),
  hocaKatilim: t('uyari', (p: { ad: string; saat: string }) => ['Katılım bilgisi bekleniyor', `${p.ad}, ${p.saat} dersi için katılım bilgisini işleyebilirsiniz.`], 'hatirlatma'),
  // Platform yönetimi
  incele: t('bina', (p: { tesis: string; semt: string }) => ['İncelenecek yeni tesis', `${p.tesis}, ${p.semt}. Bilgileri inceleyerek onaylayabilirsiniz.`]),
  sikayetGeldi: t('kisiler', (p: { ad: string }) => ['İncelenecek yeni şikâyet', `${p.ad} hakkında bir oyuncu şikâyeti iletilmiştir.`]),
  yenidenIncele: t('bina', (p: { tesis: string }) => ['Tesis yeniden incelemeye gönderildi', `${p.tesis} istenen düzeltmeleri tamamlamıştır.`]),
};
export type BildirimKodu = keyof typeof BILDIRIM;

export type Bildirim = {
  id: string;
  kod: BildirimKodu;
  baslik: string;
  metin: string;
  /** Dokunulduğunda açılan sayfa. */
  yol: string;
  zaman: number;
  okundu: boolean;
};

/** Bildirimler kişiye değil, kişinin görünümüne aittir; tesis bildirimleri tesisin bütün yetkililerine ortaktır. */
export function hedefi(k: Pick<Kullanici, 'telefon' | 'tesisId'>, g: Gorunum): string {
  if (g === 'tesis') return `t_${k.tesisId}`;
  return g === 'yonetim' ? 'y' : `${g === 'antrenor' ? 'a' : 'o'}_${k.telefon}`;
}

/** Telefonun kendi izni; sorulmadıysa null. */
export type Izin = 'verildi' | 'ertelendi' | null;
export type BildirimAyari = { izin: Izin; kapali: Grup[]; /** Duyuru ve kampanya SMS'i için verilen yanıt ve zamanı. */ iletisim?: { onay: boolean; zaman: number } };

export interface BildirimServisi {
  /** Yeniden eskiye. */
  liste(hedef: string): Promise<Bildirim[]>;
  okundu(hedef: string, id: string): Promise<void>;
  hepsiOkundu(hedef: string): Promise<void>;
  ayar(telefon: string): Promise<BildirimAyari>;
  izinYaz(telefon: string, izin: Exclude<Izin, null>): Promise<void>;
  iletisimYaz(telefon: string, onay: boolean): Promise<void>;
  grupYaz(telefon: string, grup: Grup, acik: boolean): Promise<void>;
}

/** Listede gösterilme süresi. */
export const SAKLAMA_GUN = 30;
/** Paketin son kullanım tarihinden kaç gün önce hatırlatılacağı. */
export const PAKET_HATIRLATMA_GUN = [30, 7];

type GrupBilgisi = { grup: Grup; ad: string; not: string };
const HATIRLATMA = (not: string): GrupBilgisi => ({ grup: 'hatirlatma', ad: 'Hatırlatmalar', not });
export const AYARLAR: Record<Gorunum, { kapatilabilen: GrupBilgisi[]; herZaman: { simge: SimgeAdi; ad: string; not: string }[] }> = {
  oyuncu: {
    kapatilabilen: [
      HATIRLATMA('Yaklaşan rezervasyon, ders ve turnuva maçları ile süresi dolacak paketler'),
      { grup: 'davet', ad: 'Davetler', not: 'Davetinizi kabul eden veya rezervasyondan ayrılan oyuncular' },
      { grup: 'teklif', ad: 'Maç teklifleri', not: 'Diğer oyunculardan gelen teklifler ve tekliflerinizin yanıtları' },
      { grup: 'mac', ad: 'Maçlar', not: 'Skor girme yetkisi ve maç sonucu onayları' },
      { grup: 'not', ad: 'Antrenör notları', not: 'Antrenörünüzün sizinle paylaştığı ders notları' },
    ],
    herZaman: [
      { simge: 'takvim', ad: 'Rezervasyonlar', not: 'Onay, iptal, kort ve saat değişiklikleri ile takip ettiğiniz saatler' },
      { simge: 'dersler', ad: 'Dersler ve paketler', not: 'Paket talebi, ders hakkı ve iptaller' },
      { simge: 'kupa', ad: 'Turnuvalar', not: 'Kayıt sonucu, maç programı ve maç saatleri' },
      { simge: 'kisiler', ad: 'Oyuncu profili', not: 'Şikâyet sonuçları ve platform yönetiminin kararları' },
    ],
  },
  antrenor: {
    kapatilabilen: [HATIRLATMA('Ertesi günün dersleri ve katılım bilgisi bekleyen dersler')],
    herZaman: [{ simge: 'dersler', ad: 'Dersler', not: 'Yeni ders, iptal ve kort değişiklikleri' }],
  },
  tesis: {
    kapatilabilen: [],
    herZaman: [
      { simge: 'talepler', ad: 'Talepler', not: 'Rezervasyon, ders paketi ve ek süre talepleri' },
      { simge: 'takvim', ad: 'Takvim', not: 'Oyuncuların iptalleri ve katılım bilgileri' },
      { simge: 'kupa', ad: 'Turnuvalar', not: 'Yeni kayıtlar, çekilmeler ve maç ertelemeleri' },
      { simge: 'bina', ad: 'Tesis incelemesi', not: 'Yayımlanma ve düzeltme talepleri' },
    ],
  },
  yonetim: { kapatilabilen: [], herZaman: [{ simge: 'bina', ad: 'Tesis incelemeleri', not: 'Yeni ve yeniden gönderilen tesisler' }, { simge: 'kisiler', ad: 'Oyuncu şikâyetleri', not: 'İnceleme bekleyen yeni şikâyetler' }] },
};

const SAAT_MS = 3_600_000;
const SESSIZ = { bas: 22, bit: 8 };
const AKSAM = 21;
/** Sessiz saatlere denk gelen hatırlatma bir önceki akşama alınır. */
export function hatirlatmaZamani(ms: number): number {
  const { gun, saat } = trSimdi(ms);
  if (saat >= SESSIZ.bas) return baslangicMs(gun, AKSAM);
  return saat < SESSIZ.bit ? baslangicMs(gunEkle(gun, -1), AKSAM) : ms;
}
/** Ertesi günün özeti önceki akşam gönderilir. */
export const oncekiAksam = (gun: Gun) => baslangicMs(gunEkle(gun, -1), AKSAM);
/** "Yarın" diyen hatırlatma her zaman bir gün önce, sessiz saatlerin dışında gelir. */
export function birGunOnce(bas: number): number {
  const { gun, saat } = trSimdi(bas - 24 * SAAT_MS);
  return saat >= SESSIZ.bas ? baslangicMs(gun, AKSAM) : saat < SESSIZ.bit ? baslangicMs(gun, SESSIZ.bit) : bas - 24 * SAAT_MS;
}

export function gunlereAyir(liste: Bildirim[], ms: number): { ad: string; liste: Bildirim[] }[] {
  const bugun = trSimdi(ms).gun;
  const gruplar: { gun: Gun; ad: string; liste: Bildirim[] }[] = [];
  for (const b of liste) {
    const { gun } = trSimdi(b.zaman);
    const son = gruplar.at(-1);
    if (son?.gun === gun) son.liste.push(b);
    else gruplar.push({ gun, ad: gun === bugun ? 'Bugün' : gun === gunEkle(bugun, -1) ? 'Dün' : gunParcala(gun).uzun, liste: [b] });
  }
  return gruplar;
}
export { saatDakika };
/** "27 Aralık 14:30" */
export const sonYaz = (ms: number) => `${gunParcala(trSimdi(ms).gun).kisaTarih} ${saatDakika(ms)}`;
