import type { ReactNode } from 'react';
import { router } from 'expo-router';

import { Avatar, Bolum, SatirDugme } from '@/tasarim/form';
import { sor } from '@/tasarim/Popup';
import { Adim, GelistirmeNotu, Ikincil } from '@/tasarim/parcalar';
import { renk } from '@/tasarim/tema';
import { useVeri } from '@/tesis/veri';

import { Gorunumler } from './Gorunumler';
import { ORNEK_HESAP, useOturum } from './oturum';
import { telefonBicimle } from './telefon';

/** Dört görünümün ortak hesap sayfası. */
export function HesapSayfasi({ gorev, satirlar, children }: { gorev?: string; /** Hesap bölümüne eklenen satırlar. */ satirlar?: ReactNode; children?: ReactNode }) {
  const { kullanici, cik, yetkileriYenile } = useOturum();
  useVeri(`yetki:${kullanici?.telefon}`, () => yetkileriYenile());
  if (!kullanici) return null;
  const cikSor = () =>
    sor('Oturumu kapat', 'Yeniden giriş yapmak için telefon numaranızı doğrulamanız gerekecektir.', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Oturumu kapat', onPress: cik },
    ], 'cikis');
  return (
    <Adim
      baslik={kullanici.ad}
      aciklama={[gorev, `+90 ${telefonBicimle(kullanici.telefon)}`].filter(Boolean).join('\n')}
      sol={<Avatar ad={kullanici.ad} boy={64} zemin={renk.lime} />}>
      {children}
      <Bolum ad="Hesap">
        <SatirDugme simge="hesap" ad="Hesap bilgileri" not="Ad ve soyad, hesap silme" bas={() => router.push('/hesap-bilgileri')} />
        <SatirDugme simge="zil" ad="Bildirim ayarları" bas={() => router.push('/bildirim-ayarlari')} />
        {satirlar}
      </Bolum>
      <Gorunumler />
      <Ikincil ad="Oturumu kapat" simge="cikis" bas={cikSor} />
      {!kullanici.sunucu && <GelistirmeNotu metin={ORNEK_HESAP} />}
    </Adim>
  );
}
