import { router } from 'expo-router';
import { useState } from 'react';

import { adGecerli, adSade } from '@/giris/ad';
import { useOturum } from '@/giris/oturum';
import { telefonBicimle } from '@/giris/telefon';
import { useIslem } from '@/rezervasyon/islem';
import { BilgiKutusu } from '@/tasarim/BilgiKutusu';
import { sormadanCik, useDegisti } from '@/tasarim/ayrilma';
import { Bolum, SatirDugme } from '@/tasarim/form';
import { geriGit } from '@/tasarim/geri';
import { Liste } from '@/tasarim/grup';
import { sor } from '@/tasarim/Popup';
import { Adim, AnaDugme, Hata, Ikincil, MetinAlani } from '@/tasarim/parcalar';

export default function HesapBilgileri() {
  const { kullanici, adDegistir, hesapSil } = useOturum();
  const [ad, setAd] = useState(kullanici?.ad ?? '');
  useDegisti(ad);
  const { bekliyor, hata, setHata, calistir } = useIslem();
  const silme = useIslem();
  if (!kullanici) return null;
  const silSor = () =>
    sor('Hesabı sil', 'Rezervasyonlarınız ve dersleriniz iptal edilecek, kalan ders haklarınız geçersiz olacak ve kayıtlı olduğunuz turnuvalardan çekileceksiniz. Geçmiş kayıtlardan adınız ve telefon numaranız kaldırılacaktır. Bu işlem geri alınamaz.', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Hesabı sil', style: 'destructive', onPress: () => silme.calistir(hesapSil, undefined, 'Hesabınız silindi.') },
    ]);
  return (
    <Adim
      baslik="Hesap bilgileri"
      aciklama=""
      geri={geriGit}
      alt={
        <>
          <Hata metin={hata} />
          <AnaDugme simge="onay" ad="Değişiklikleri kaydet" pasif={!adGecerli(ad) || adSade(ad) === kullanici.ad} bekliyor={bekliyor} bas={() => calistir(() => adDegistir(adSade(ad)), sormadanCik, 'Adınız güncellendi.')} />
        </>
      }>
      <Bolum ad="Bilgileriniz" not="Yeni adınız, süren rezervasyon, ders ve turnuva kayıtlarınızda da görünür.">
        <Liste>
          <MetinAlani ad="Ad ve soyad" value={ad} onChangeText={(x) => { setHata(''); setAd(x); }} autoCapitalize="words" autoComplete="name" autoCorrect={false} maxLength={60} />
        </Liste>
        <BilgiKutusu satirlar={[['Cep telefonu', `+90 ${telefonBicimle(kullanici.telefon)}`]]} />
        <SatirDugme simge="belge" ad="Aydınlatma metni" not="Kişisel verilerinizin işlenmesi" bas={() => router.push('/aydinlatma')} />
      </Bolum>
      <Ikincil tehlikeli ad={silme.bekliyor ? 'Hesabınız siliniyor' : 'Hesabı sil'} bas={silSor} />
      <Hata metin={silme.hata} />
    </Adim>
  );
}
