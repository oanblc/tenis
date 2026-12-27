import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { sormadanCik, useDegisti } from '@/tasarim/ayrilma';
import { geriGit } from '@/tasarim/geri';
import { adSade } from '@/giris/ad';
import { telefonBicimle, telefonSade } from '@/giris/telefon';
import { TesisleAc } from '@/panel/ayar';
import { useIslem } from '@/rezervasyon/islem';
import { Bolum, Cipler } from '@/tasarim/form';
import { Adim, AnaDugme, Durum, Hata, MetinAlani } from '@/tasarim/parcalar';
import type { Tesis } from '@/tesis/tipler';
import { turnuvaPaneli, useVeri } from '@/tesis/veri';
import { kontenjan, musaitlikHatasi, oyuncuHatasi, type PanelTurnuvasi } from '@/turnuva/kurallar';
import { MusaitlikFormu, tamMusait } from '@/turnuva/MusaitlikFormu';

export default function OyuncuEkle() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <TesisleAc baslik="Oyuncu ekle">{(tesis) => <Yukle tesis={tesis} id={id} />}</TesisleAc>;
}

function Yukle({ tesis, id }: { tesis: Tesis; id: string }) {
  const { veri, hata, yenile } = useVeri(`turnuva:${tesis.id}:${id}`, () => turnuvaPaneli.getir(tesis.id, id));
  if (veri) return <Form tesis={tesis} x={veri} />;
  return (
    <Adim baslik="Oyuncu ekle" aciklama="" geri={geriGit}>
      {hata ? <Durum baslik="Turnuva yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} /> : veri === null ? <Durum baslik="Turnuva bulunamadı" metin="Bu turnuva tesisinizin turnuvaları arasında yer almamaktadır." dugme="Geri dön" bas={geriGit} /> : <Durum />}
    </Adim>
  );
}

function Form({ tesis, x: { turnuva: t, basvurular } }: { tesis: Tesis; x: PanelTurnuvasi }) {
  const [ad, setAd] = useState('');
  const [telefon, setTelefon] = useState('');
  const [kategoriId, setKategori] = useState(t.kategoriler[0].id);
  const [m, setM] = useState(() => tamMusait(tesis));
  useDegisti([ad, telefon, kategoriId, m]);
  const { bekliyor, hata, setHata, calistir } = useIslem();
  const kategori = t.kategoriler.find((k) => k.id === kategoriId)!;
  const dolu = basvurular.filter((b) => b.durum === 'onayli' && b.kategoriId === kategoriId).length >= kontenjan(t, kategori);
  const kaydet = () => {
    const kisi = { ad: adSade(ad), telefon };
    const sorun = oyuncuHatasi(kisi) ?? musaitlikHatasi(t, m);
    if (sorun) return setHata(sorun);
    calistir(() => turnuvaPaneli.oyuncuEkle(tesis.id, t.id, kisi, { kategoriId, musaitlik: m }), sormadanCik, 'Oyuncu eklendi.');
  };
  return (
    <Adim
      baslik="Oyuncu ekle"
      aciklama={`${t.ad}\nEklediğiniz oyuncunun kaydı doğrudan onaylanır.`}
      geri={geriGit}
      alt={
        <>
          <Hata metin={hata} />
          <AnaDugme simge="onay" ad={dolu ? 'Yedek listeye ekle' : 'Oyuncuyu kaydet'} bekliyor={bekliyor} bas={kaydet} />
        </>
      }>
      <Bolum ad="Oyuncu bilgileri" not="Cep telefonu girildiğinde oyuncu, turnuvayı kendi uygulamasından takip edebilir.">
        <MetinAlani ad="Adı ve soyadı" value={ad} onChangeText={(x) => { setHata(''); setAd(x); }} autoCapitalize="words" autoCorrect={false} autoComplete="off" maxLength={60} />
        <MetinAlani ad="Cep telefonu (isteğe bağlı)" value={telefonBicimle(telefon)} onChangeText={(x) => { setHata(''); setTelefon(telefonSade(x)); }} keyboardType="phone-pad" autoComplete="off" placeholder="5__ ___ __ __" />
      </Bolum>
      <Bolum ad="Kategori" not={dolu ? 'Bu kategorinin kontenjanı dolmuştur. Oyuncu yedek listeye eklenecektir.' : undefined}>
        <Cipler secenekler={t.kategoriler.map((k) => ({ deger: k.id, ad: k.ad }))} secili={[kategoriId]} sec={setKategori} />
      </Bolum>
      <MusaitlikFormu t={t} yer={tesis} m={m} degis={(y) => { setHata(''); setM(y); }} />
    </Adim>
  );
}
