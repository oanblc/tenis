import { useState } from 'react';

import { useOturum } from '@/giris/oturum';
import { profilGerekir } from '@/rakip/PaylasDugmesi';
import { DERECE_ADI, SONUC_YAZISI, dereceNotu, gunlereAyir, macNotu, setYazisi, type PaylasilabilirDerece, type PaylasilabilirMac } from '@/rakip/paylasim';
import { useIslem } from '@/rezervasyon/islem';
import { sormadanCik, useDegisti } from '@/tasarim/ayrilma';
import { Bolum, OnayKutusu } from '@/tasarim/form';
import { geriGit } from '@/tasarim/geri';
import { Adim, AnaDugme, Durum, Hata } from '@/tasarim/parcalar';
import { gunParcala } from '@/tesis/saat';
import { rakipServisi, useVeri } from '@/tesis/veri';

export default function MacPaylas() {
  const telefon = useOturum().kullanici?.telefon ?? '';
  const { veri, hata, yenile } = useVeri(`mac-paylas:${telefon}`, async () => {
    const [profil, maclar, dereceler] = await Promise.all([rakipServisi.profil(telefon), rakipServisi.paylasilabilirMaclar(telefon), rakipServisi.paylasilabilirDereceler(telefon)]);
    return { profilVar: profil !== null, maclar, dereceler };
  });
  if (veri && veri.maclar.length + veri.dereceler.length > 0) return <Form telefon={telefon} {...veri} />;
  return (
    <Adim baslik="Maç paylaşımı" aciklama="" geri={geriGit}>
      {hata ? <Durum baslik="Maçlarınız yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
        : veri ? <Durum simge="kupa" baslik="Paylaşılabilecek maç bulunmuyor" metin="Kort rezervasyonunuz sırasında skorunu tuttuğunuz maçlar ve turnuva maçlarınız sonuçlandığında burada listelenir." /> : <Durum />}
    </Adim>
  );
}

function Form({ telefon, profilVar, maclar, dereceler }: { telefon: string; profilVar: boolean; maclar: PaylasilabilirMac[]; dereceler: PaylasilabilirDerece[] }) {
  const hepsi = [...dereceler, ...maclar];
  const [secili, setSecili] = useState(() => hepsi.filter((m) => m.paylasildi).map((m) => m.id).sort());
  const degisti = useDegisti(secili);
  const { bekliyor, hata, calistir } = useIslem();
  const degis = (id: string, on: boolean) => setSecili((l) => (on ? [...l, id].sort() : l.filter((x) => x !== id)));
  const kaydet = () => {
    if (!profilVar) return profilGerekir();
    const ekle = hepsi.filter((m) => !m.paylasildi && secili.includes(m.id)).map((m) => m.id);
    const cikar = hepsi.filter((m) => m.paylasildi && !secili.includes(m.id)).map((m) => m.id);
    void calistir(() => rakipServisi.paylasimDegistir(telefon, { ekle, cikar }), sormadanCik, 'Profiliniz güncellendi.');
  };
  return (
    <Adim
      baslik="Maç paylaşımı"
      aciklama="Seçtiğiniz maçların skoru, tarihi ve tesisi profilinizde gösterilir. Rakibinizin adı, yalnızca kendi oyuncu profili açıksa yer alır."
      geri={geriGit}
      alt={
        <>
          <Hata metin={hata} />
          <AnaDugme simge="onay" ad="Seçimi kaydet" pasif={!degisti} bekliyor={bekliyor} bas={kaydet} />
        </>
      }>
      {dereceler.length > 0 && (
        <Bolum ad="Turnuva dereceleri" not="Profilinizin üst kısmında gösterilir.">
          {dereceler.map((d) => <OnayKutusu key={d.id} ad={DERECE_ADI[d.derece]} not={dereceNotu(d)} secili={secili.includes(d.id)} degis={(on) => degis(d.id, on)} />)}
        </Bolum>
      )}
      {gunlereAyir(maclar).map((g) => (
        <Bolum key={g.anahtar} ad={g.turnuva ?? gunParcala(g.gun).uzun} not={g.tesisAd}>
          {g.maclar.map((m) => <OnayKutusu key={m.id} ad={`${setYazisi(m)}, ${m.rakip}`} not={`${SONUC_YAZISI[m.sonuc]}, ${macNotu(m)}`} secili={secili.includes(m.id)} degis={(on) => degis(m.id, on)} />)}
        </Bolum>
      ))}
    </Adim>
  );
}
