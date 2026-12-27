import { router } from 'expo-router';

import { SatirDugme } from '@/tasarim/form';
import { gruplanir } from '@/tasarim/grup';
import { renk } from '@/tasarim/tema';
import { gunOrta, saatYaz } from '@/tesis/saat';

import { TEKLIF_DURUM_ADI, teklifDurumu, type TeklifGorunumu } from './kurallar';

export const TeklifSatiri = gruplanir(function TeklifSatiri({ t, simdi }: { t: TeklifGorunumu; simdi: number }) {
  const durum = teklifDurumu(t, simdi);
  return (
    <SatirDugme
      sol={{ buyuk: saatYaz(t.saat), kucuk: `${t.sure} saat` }}
      ad={t.rakip.ad}
      etiket={{ ad: durum === 'bekliyor' && t.gelen ? 'Yanıtlayınız' : TEKLIF_DURUM_ADI[durum], zemin: durum === 'bekliyor' ? renk.bekleme : durum === 'kabul' ? renk.lime : undefined }}
      not={`${gunOrta(t.gun, simdi)}, ${t.tesisAd}`}
      bas={() => router.push({ pathname: '/teklif/[id]', params: { id: t.id } })}
    />
  );
});
