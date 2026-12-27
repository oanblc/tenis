import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { sormadanCik, useDegisti } from '@/tasarim/ayrilma';
import { geriGit } from '@/tasarim/geri';
import { NOT_SINIRI, type AntrenorDersi } from '@/ders/kurallar';
import { useOturum } from '@/giris/oturum';
import { useIslem } from '@/rezervasyon/islem';
import { Bolum, SecimListesi } from '@/tasarim/form';
import { sor } from '@/tasarim/Popup';
import { Adim, AnaDugme, Durum, Hata, Ikincil, MetinAlani } from '@/tasarim/parcalar';
import { gunAdi, saatYaz } from '@/tesis/saat';
import { antrenorServisi, useSimdi, useVeri } from '@/tesis/veri';

export default function DersNotuEkrani() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const telefon = useOturum().kullanici?.telefon ?? '';
  const { veri, hata, yenile } = useVeri(`antrenor-ders:${telefon}:${id}`, () => antrenorServisi.ders(telefon, id));
  if (veri) return <Form ders={veri.ders} telefon={telefon} />;
  return (
    <Adim baslik="Ders notu" aciklama="" geri={geriGit}>
      {hata ? <Durum baslik="Ders bilgileri yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} /> : veri === null ? <Durum baslik="Ders bulunamadı" metin="Bu ders programınızda yer almamaktadır." dugme="Geri dön" bas={geriGit} /> : <Durum />}
    </Adim>
  );
}

function Form({ ders: d, telefon }: { ders: AntrenorDersi; telefon: string }) {
  const simdi = useSimdi();
  const [metin, setMetin] = useState(d.not?.metin ?? '');
  const [kime, setKime] = useState<'ozel' | 'ogrenci'>(d.not?.paylasildi ? 'ogrenci' : 'ozel');
  const { bekliyor, hata, calistir } = useIslem();
  const geri = sormadanCik;
  const degisti = useDegisti([metin.trim(), kime]);
  const sil = () =>
    sor('Notu sil', 'Bu derse ait not silinecektir.', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => calistir(() => antrenorServisi.notKaydet(telefon, d.id, { metin: '', paylasildi: false }), geri, 'Not silindi.') },
    ]);
  return (
    <Adim
      baslik="Ders notu"
      aciklama={`${d.ad}, ${gunAdi(d.gun, simdi)} ${saatYaz(d.saat)}`}
      geri={geriGit}
      alt={
        <>
          <Hata metin={hata} />
          <AnaDugme simge="onay" ad="Notu kaydet" pasif={!metin.trim() || !degisti} bekliyor={bekliyor} bas={() => calistir(() => antrenorServisi.notKaydet(telefon, d.id, { metin, paylasildi: kime === 'ogrenci' }), geri, 'Not kaydedildi.')} />
        </>
      }>
      <Bolum ad="Not" not={`${metin.length} / ${NOT_SINIRI} karakter`}>
        <MetinAlani ad="Çalışılan konular ve değerlendirme" value={metin} onChangeText={setMetin} maxLength={NOT_SINIRI} multiline scrollEnabled={false} />
      </Bolum>
      <Bolum ad="Notu kimler görebilir?">
        <SecimListesi
          secenekler={[
            { deger: 'ozel', ad: 'Yalnızca ben', not: 'Öğrenci ve tesis bu notu görmez.' },
            { deger: 'ogrenci', ad: 'Öğrenciyle paylaş', not: 'Not, öğrencinin ders ayrıntısında görünür.' },
          ]}
          secili={kime}
          sec={setKime}
        />
      </Bolum>
      {d.not && <Ikincil tehlikeli ad="Notu sil" bas={sil} />}
    </Adim>
  );
}
