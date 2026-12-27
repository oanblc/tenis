import { router } from 'expo-router';
import { useState } from 'react';

import { geriGit } from '@/tasarim/geri';
import type { DavetliKayit } from '@/davet/kurallar';
import { useOturum } from '@/giris/oturum';
import { cakismaSor } from '@/rezervasyon/cakisma';
import { BilgiKarti } from '@/rezervasyon/Kart';
import { useIslem } from '@/rezervasyon/islem';
import { DURUM_ADI, durumu, suresi } from '@/rezervasyon/kurallar';
import { Adim, AnaDugme, Hata, MetinAlani } from '@/tasarim/parcalar';
import { kortNotu } from '@/tesis/saat';
import { davetServisi, useSimdi } from '@/tesis/veri';

export default function DaveteKatil() {
  const { kullanici } = useOturum();
  const simdi = useSimdi();
  const [kod, setKod] = useState('');
  const [davet, setDavet] = useState<DavetliKayit | null>(null);
  const { bekliyor, hata, setHata, calistir } = useIslem();
  if (!kullanici) return null;

  if (davet) {
    const kabul = () =>
      calistir(async () => {
        if (!(await cakismaSor(kullanici.telefon, davet, 'Yine de kabul et'))) return;
        const id = await davetServisi.kabulEt({ telefon: kullanici.telefon, ad: kullanici.ad }, kod);
        router.dismissTo({ pathname: '/rezervasyonlar', params: { yeni: `davet-${id}` } });
        router.push({ pathname: '/davet/[id]', params: { id } });
      });
    return (
      <Adim
        baslik="Rezervasyon daveti"
        aciklama={`${davet.ad} sizi bu rezervasyona davet etmektedir. Kabul ettiğinizde adınız davet eden kişiye gösterilir.`}
        geri={() => { setHata(''); setDavet(null); }}
        alt={<><Hata metin={hata} /><AnaDugme simge="onay" ad="Daveti kabul et" bekliyor={bekliyor} bas={kabul} /></>}>
        <BilgiKarti
          zemin={davet.zemin}
          gun={davet.gun}
          saat={davet.saat}
          sure={suresi(davet)}
          satirlar={[['Tesis', `${davet.tesisAd}, ${davet.semt}`], ['Kort', davet.kortAd], ['Zemin', kortNotu(davet)], ['Durum', DURUM_ADI[durumu(davet, simdi)]]]}
        />
      </Adim>
    );
  }
  return (
    <Adim
      baslik="Davete katıl"
      aciklama="Rezervasyonu oluşturan kişinin paylaştığı 6 haneli davet kodunu giriniz."
      geri={geriGit}
      alt={
        <>
          <Hata metin={hata} />
          <AnaDugme ad="Daveti görüntüle" pasif={kod.length < 6} bekliyor={bekliyor} bas={() => calistir(async () => setDavet(await davetServisi.bul(kod)))} />
        </>
      }>
      <MetinAlani ad="Davet kodu" value={kod.length > 3 ? `${kod.slice(0, 3)} ${kod.slice(3)}` : kod} onChangeText={(t) => { setHata(''); setKod(t.replace(/\D/g, '').slice(0, 6)); }} keyboardType="number-pad" autoComplete="off" autoFocus />
    </Adim>
  );
}
