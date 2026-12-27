import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { sormadanCik, useDegisti } from '@/tasarim/ayrilma';
import { geriGit } from '@/tasarim/geri';
import { izinSor } from '@/bildirim/izinSor';
import { useOturum } from '@/giris/oturum';
import { useIslem } from '@/rezervasyon/islem';
import { Bolum, OnayKutusu, SatirDugme, SecimListesi } from '@/tasarim/form';
import { Adim, AnaDugme, Durum, Hata } from '@/tasarim/parcalar';
import { turnuvaServisi, useVeri } from '@/tesis/veri';
import { etkin, kontenjan, musaitlikHatasi, type Musaitlik, type TurnuvaGorunumu } from '@/turnuva/kurallar';
import { MusaitlikFormu, tamMusait } from '@/turnuva/MusaitlikFormu';

/** Yeni kayıt; kaydı bulunan oyuncu için yalnızca müsaitlik takvimi. */
export default function TurnuvaKaydi() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const telefon = useOturum().kullanici?.telefon ?? '';
  const { veri, hata, yenile } = useVeri(`turnuva:${telefon}:${id}`, () => turnuvaServisi.getir(telefon, id));
  if (veri) return <Form x={veri} />;
  return (
    <Adim baslik="Turnuva kaydı" aciklama="" geri={geriGit}>
      {hata ? <Durum baslik="Turnuva yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} /> : veri === null ? <Durum baslik="Turnuva bulunamadı" metin="Görüntülemek istediğiniz turnuva yayında değildir." dugme="Geri dön" bas={geriGit} /> : <Durum />}
    </Adim>
  );
}

function Form({ x: { turnuva: t, yer, katilanlar, kendi } }: { x: TurnuvaGorunumu }) {
  const { kullanici } = useOturum();
  const [mevcut] = useState(kendi && etkin(kendi) ? kendi : null);
  const [kategoriId, setKategori] = useState<string>(t.kategoriler.length === 1 ? t.kategoriler[0].id : '');
  const [m, setM] = useState<Musaitlik>(() => mevcut?.musaitlik ?? tamMusait(yer));
  const degisti = useDegisti([kategoriId, m]);
  const [kabul, setKabul] = useState(false);
  const { bekliyor, hata, setHata, calistir } = useIslem();
  if (!kullanici) return null;
  const kaydet = () => {
    const sorun = !mevcut && !kategoriId ? 'Kategori seçilmelidir.' : (musaitlikHatasi(t, m) ?? (!mevcut && !kabul ? 'Kayıt için turnuva kurallarını kabul etmeniz gerekmektedir.' : null));
    if (sorun) return setHata(sorun);
    calistir(
      () => (mevcut ? turnuvaServisi.musaitlikKaydet(kullanici.telefon, t.id, m) : turnuvaServisi.kaydol({ telefon: kullanici.telefon, ad: kullanici.ad }, t.id, { kategoriId, musaitlik: m })),
      () => {
        sormadanCik();
        if (!mevcut) izinSor(kullanici.telefon);
      },
      mevcut ? 'Müsaitlik takviminiz kaydedildi.' : 'Turnuva kaydınız alındı.',
    );
  };
  return (
    <Adim
      baslik={mevcut ? 'Müsaitlik takviminiz' : 'Turnuva kaydı'}
      aciklama={mevcut ? `${t.ad}\n${t.program ? 'Yaptığınız değişiklik, belirlenmiş maç saatlerini etkilemez.' : 'Turnuva süresince güncelleyebilirsiniz.'}` : t.ad}
      geri={geriGit}
      alt={
        <>
          <Hata metin={hata} />
          <AnaDugme simge="onay" ad={mevcut ? 'Müsaitlik takvimini kaydet' : 'Kaydı gönder'} pasif={mevcut !== null && !degisti} bekliyor={bekliyor} bas={kaydet} />
        </>
      }>
      {!mevcut && (
        <Bolum ad="Kategori" not="Kategorinizi tesis yetkilisi onaylar, gerekli görürse değiştirir.">
          <SecimListesi
            secenekler={t.kategoriler.map((k) => {
              const bos = kontenjan(t, k) - katilanlar[k.id].length;
              return { deger: k.id, ad: k.ad, not: bos > 0 ? `${bos} kişilik yer bulunuyor` : 'Kontenjan dolu, yedek listeye alınırsınız' };
            })}
            secili={kategoriId}
            sec={(k) => { setHata(''); setKategori(k); }}
          />
        </Bolum>
      )}
      <MusaitlikFormu t={t} yer={yer} m={m} degis={(y) => { setHata(''); setM(y); }} />
      {!mevcut && (
        <Bolum ad="Onay" not="Kaydınız onaylandığında adınız katılan oyuncular listesinde görünür.">
          <SatirDugme simge="belge" ad="Turnuva kurallarını oku" bas={() => router.push({ pathname: '/turnuva-kurallari/[id]', params: { id: t.id } })} />
          <OnayKutusu ad="Turnuva kurallarını okudum ve kabul ediyorum." secili={kabul} degis={(y) => { setHata(''); setKabul(y); }} />
        </Bolum>
      )}
    </Adim>
  );
}
