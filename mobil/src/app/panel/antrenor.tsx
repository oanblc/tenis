import { useLocalSearchParams } from 'expo-router';

import { sormadanCik } from '@/tasarim/ayrilma';
import { geriGit } from '@/tasarim/geri';
import { AntrenorFormu } from '@/panel/AntrenorFormu';
import { usePanel } from '@/panel/talepler';
import { useIslem } from '@/rezervasyon/islem';
import { sor } from '@/tasarim/Popup';
import { Adim, Durum } from '@/tasarim/parcalar';
import { panelServisi, useVeri } from '@/tesis/veri';

export default function AntrenorDuzenle() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { tesisId } = usePanel();
  const { bekliyor, hata, calistir } = useIslem();
  const { veri, hata: yuklenemedi, yenile } = useVeri(`antrenorler:${tesisId}`, () => panelServisi.antrenorler(tesisId));
  const geri = geriGit;
  if (!veri) {
    return (
      <Adim baslik="Antrenör" aciklama="" geri={geri}>
        {yuklenemedi ? <Durum baslik="Antrenör bilgileri yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} /> : <Durum />}
      </Adim>
    );
  }
  const mevcut = veri.find((a) => a.id === id);
  if (id && !mevcut) return <Adim baslik="Antrenör" aciklama="" geri={geri}><Durum baslik="Antrenör bulunamadı" metin="Bu antrenör tesisinizin listesinde yer almamaktadır." /></Adim>;
  const kaydet = (b: { ad: string; telefon: string }) => {
    const uygula = () => calistir(() => panelServisi.antrenorKaydet(tesisId, { ...b, id }), sormadanCik, 'Antrenör bilgileri kaydedildi.');
    if (!mevcut || mevcut.telefon === b.telefon || mevcut.ad !== b.ad) return uygula();
    sor('Cep telefonu değişecek', `Yeni numarayla giriş yapan kişi, ${mevcut.ad} adına kayıtlı ders programını görecektir. Paylaşılmamış ders notları gösterilmez. Farklı bir antrenör için yeni kayıt ekleyiniz.`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Aynı kişi, numarayı değiştir', onPress: uygula },
    ]);
  };
  return (
    <AntrenorFormu
      mevcut={mevcut}
      bekliyor={bekliyor}
      hata={hata}
      geri={geri}
      kaydet={kaydet}
      cikar={id ? () => calistir(() => panelServisi.antrenorCikar(tesisId, id), sormadanCik, 'Antrenör listeden çıkarıldı.') : undefined}
    />
  );
}
