import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Keyboard, View } from 'react-native';

import { geriGit } from '@/tasarim/geri';
import { useOturum } from '@/giris/oturum';
import { baglantiKodu, qrdakiKod } from '@/mac/kodBaglantisi';
import { QrOkuyucu } from '@/mac/QrOkuyucu';
import { useIslem } from '@/rezervasyon/islem';
import { Adim, AnaDugme, Hata, Ikincil, MetinAlani } from '@/tasarim/parcalar';
import { macServisi } from '@/tesis/veri';

/** Telefonun kamerasıyla okutulan QR kod bu sayfayı kod yazılmış olarak açar. */
export default function MacaKatil() {
  const { kod: gelen } = useLocalSearchParams<{ kod?: string }>();
  const { kullanici } = useOturum();
  const [kod, setKod] = useState(() => baglantiKodu(gelen));
  const [okutuyor, setOkutuyor] = useState(false);
  const { bekliyor, hata, setHata, calistir } = useIslem();
  // Sayfa açıkken başka bir maçın bağlantısı gelebilir.
  useEffect(() => {
    if (baglantiKodu(gelen)) setKod(baglantiKodu(gelen));
  }, [gelen]);
  if (!kullanici) return null;
  const katil = (k: string) =>
    calistir(async () => {
      const id = await macServisi.katil({ telefon: kullanici.telefon, ad: kullanici.ad }, k);
      router.replace({ pathname: '/mac/[id]', params: { id } });
    });
  const gec = (qr: boolean) => {
    Keyboard.dismiss();
    setHata('');
    setOkutuyor(qr);
  };
  const okundu = (metin: string) => {
    const k = qrdakiKod(metin);
    if (!k) return setHata('Okuttuğunuz QR kod bir maça ait değildir.');
    setKod(k);
    void katil(k);
  };
  return (
    <Adim
      baslik="Maça katıl"
      aciklama={okutuyor ? 'Maçı başlatan kişinin ekranındaki QR kodu çerçevenin içine alınız.' : 'Maçı başlatan kişinin 6 haneli kodunu giriniz veya ekranındaki QR kodu okutunuz. Adınız bu kişiye gösterilir.'}
      geri={okutuyor ? () => gec(false) : geriGit}
      alt={
        <>
          <Hata metin={hata} />
          {okutuyor ? <Ikincil ad="Kodu elle gir" bas={() => gec(false)} /> : <AnaDugme ad="Maça katıl" pasif={kod.length < 6} bekliyor={bekliyor} bas={() => katil(kod)} />}
        </>
      }>
      {okutuyor ? (
        <QrOkuyucu okundu={okundu} />
      ) : (
        <View style={{ gap: 8 }}>
          <MetinAlani ad="Maç kodu" value={kod.length > 3 ? `${kod.slice(0, 3)} ${kod.slice(3)}` : kod} onChangeText={(t) => { setHata(''); setKod(t.replace(/\D/g, '').slice(0, 6)); }} keyboardType="number-pad" autoComplete="off" autoFocus={kod === ''} />
          <Ikincil simge="qr" ad="QR kodu okut" bas={() => gec(true)} />
        </View>
      )}
    </Adim>
  );
}
