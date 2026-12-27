import { useLocalSearchParams, router } from 'expo-router';
import { useState } from 'react';

import { useOturum } from '@/giris/oturum';
import { EN_UZUN_TANITIM, SEVIYELER, UYARI_GUN, VAKITLER, kisaAd, profilHatasi, profilIli, type OyuncuProfili, type ProfilBilgisi } from '@/rakip/kurallar';
import { IlSecAlani } from '@/konum/YerSecimi';
import { ilceleri } from '@/konum/ilceler';
import { ayniIl } from '@/konum/iller';
import { useKonum } from '@/konum/Konum';
import { useIslem } from '@/rezervasyon/islem';
import { sormadanCik, useDegisti } from '@/tasarim/ayrilma';
import { AcKapa, Bolum, Cipler, KayitSatiri, OnayKutusu, SecimListesi } from '@/tasarim/form';
import { geriGit } from '@/tasarim/geri';
import { Adim, AnaDugme, Durum, Hata, MetinAlani } from '@/tasarim/parcalar';
import { renk } from '@/tasarim/tema';
import { Vurgu } from '@/tasarim/Vurgu';
import { rakipServisi, tesisServisi, useSimdi, useVeri } from '@/tesis/veri';

export default function OyuncuProfiliEkrani() {
  const telefon = useOturum().kullanici?.telefon ?? '';
  const { veri, hata, yenile } = useVeri(`oyuncu-profili:${telefon}`, async () => {
    const [profil, tesisler] = await Promise.all([rakipServisi.profil(telefon), tesisServisi.tesisler()]);
    return { profil, yerler: tesisler.map(({ tesis: t }) => ({ sehir: t.sehir, semt: t.semt })) };
  });
  const konum = useKonum();
  if (veri && konum.hazir) return <Form {...veri} />;
  return (
    <Adim baslik="Oyuncu profili" aciklama="" geri={geriGit}>
      {hata ? <Durum baslik="Profil bilgileri yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} /> : <Durum />}
    </Adim>
  );
}

/** İlçesi bundan çok olan illerde önce tesis bulunan ve seçili ilçeler gösterilir. */
const EN_COK_ILCE = 20;

const degistir = <T,>(l: T[], x: T) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x]);

function Form({ profil, yerler }: { profil: OyuncuProfili | null; yerler: { sehir: string; semt: string }[] }) {
  const { kullanici } = useOturum();
  const konum = useKonum();
  const telefon = kullanici?.telefon ?? '';
  /** Rakip bulma sayfasından gelindiğinde kayıttan sonra oyuncu listesi açılır. */
  const { rakip } = useLocalSearchParams<{ rakip?: string }>();
  const [p, setP] = useState<Omit<ProfilBilgisi, 'seviye'> & { seviye: ProfilBilgisi['seviye'] | 0 }>(
    profil ? { seviye: profil.seviye, sehir: profilIli(profil), semtler: profil.semtler, vakitler: profil.vakitler, tanitim: profil.tanitim, gorunur: profil.gorunur } : { seviye: 0, sehir: konum.il ?? '', semtler: [], vakitler: [], tanitim: '', gorunur: true });
  const [onay, setOnay] = useState(profil !== null);
  useDegisti(p);
  const degis = (yeni: Partial<typeof p>) => setP((x) => ({ ...x, ...yeni }));
  const sehir = p.sehir ?? '';
  const ilDegis = (yeni: string) => degis({ sehir: yeni, ...(ayniIl(yeni, sehir) ? {} : { semtler: [] }) });
  const kayitliSemtler = profil && ayniIl(profilIli(profil), sehir) ? profil.semtler : [];
  const sirali = (l: string[]) => [...new Set(l)].sort((a, b) => a.localeCompare(b, 'tr'));
  const tesisli = yerler.filter((x) => ayniIl(x.sehir, sehir)).map((x) => x.semt);
  const hepsi = sirali([...ilceleri(sehir), ...tesisli, ...kayitliSemtler]);
  const [tumu, setTumu] = useState(false);
  const kisa = !tumu && hepsi.length > EN_COK_ILCE;
  const ilceler = kisa ? sirali([...tesisli, ...p.semtler]) : hepsi;
  const { bekliyor, hata, calistir } = useIslem();
  const simdi = useSimdi();
  const kapali = profil?.yonetim?.tur === 'kapali';
  const karar = profil?.yonetim && (kapali || simdi - profil.yonetim.zaman < UYARI_GUN * 86_400_000) ? profil.yonetim : null;
  const { veri: engelliler, tazele } = useVeri(`engelliler:${telefon}`, () => rakipServisi.engelliler(telefon));
  const engel = useIslem();
  if (!kullanici) return null;
  const bilgi = p as ProfilBilgisi;
  const eksik = profilHatasi(bilgi);
  const kaydet = () =>
    calistir(
      () => rakipServisi.profilKaydet({ telefon, ad: kullanici.ad }, bilgi),
      () => sormadanCik(rakip ? () => router.replace('/rakip-bul') : geriGit),
      profil ? 'Oyuncu profiliniz güncellendi.' : 'Oyuncu profiliniz oluşturuldu.',
    );
  return (
    <Adim
      baslik="Oyuncu profili"
      aciklama={kapali ? 'Profiliniz diğer oyunculara gösterilmez ve maç teklifi alamazsınız.' : `Diğer oyunculara ${kisaAd(kullanici.ad)} olarak görünürsünüz. Telefon numaranız gösterilmez.`}
      geri={geriGit}
      alt={
        <>
          <Hata metin={hata} />
          <AnaDugme ad={profil ? 'Değişiklikleri kaydet' : 'Profili oluştur'} simge="onay" pasif={eksik !== null || !onay} bekliyor={bekliyor} bas={kaydet} />
        </>
      }>
      {karar && <Vurgu simge={kapali ? 'kapali' : 'uyari'} zemin={kapali ? renk.hataZemin : renk.bekleme} baslik={kapali ? 'Oyuncu profiliniz kapatıldı' : 'Platform yönetiminin uyarısı'} metin={karar.aciklama} />}
      {profil && !kapali && (
        <Bolum ad="Görünürlük">
          <AcKapa ad="Profilim oyunculara açık" not={p.gorunur ? undefined : 'Listede yer almaz, teklif gönderip alamazsınız.'} acik={p.gorunur} degis={(gorunur) => degis({ gorunur })} />
        </Bolum>
      )}
      <Bolum ad="Oyun seviyesi">
        <SecimListesi secenekler={SEVIYELER} secili={p.seviye} sec={(seviye) => degis({ seviye })} />
      </Bolum>
      <Bolum ad="Oynayabileceğiniz yerler">
        <IlSecAlani il={sehir} degis={ilDegis} />
        <Cipler
          secenekler={[...ilceler.map((x) => ({ deger: x, ad: x })), ...(kisa ? [{ deger: '', ad: `Tüm ilçeler (${hepsi.length})` }] : [])]}
          secili={p.semtler}
          sec={(x) => (x ? degis({ semtler: degistir(p.semtler, x) }) : setTumu(true))}
        />
      </Bolum>
      <Bolum ad="Uygun olduğunuz zamanlar">
        <Cipler ikili secenekler={VAKITLER} secili={p.vakitler} sec={(x) => degis({ vakitler: degistir(p.vakitler, x) })} />
      </Bolum>
      <Bolum ad="Tanıtım">
        <MetinAlani ad="Oyun tarzınız ve beklentiniz (isteğe bağlı)" value={p.tanitim} onChangeText={(tanitim) => degis({ tanitim })} maxLength={EN_UZUN_TANITIM} multiline />
      </Bolum>
      {!profil && <OnayKutusu ad="18 yaşımı doldurdum ve profilimin diğer oyunculara gösterilmesini kabul ediyorum." secili={onay} degis={setOnay} />}
      {engelliler && engelliler.length > 0 && (
        <Bolum ad="Engellediğiniz oyuncular">
          {engelliler.map((o) => <KayitSatiri key={o.no} ad={o.ad} kaldir={{ ad: `${o.ad} için engeli kaldır`, bas: () => engel.calistir(() => rakipServisi.engelKaldir(telefon, o.no), tazele, 'Oyuncunun engeli kaldırıldı.') }} />)}
        </Bolum>
      )}
      <Hata metin={engel.hata} />
    </Adim>
  );
}
