import { useState } from 'react';

import type { MacGorunumu } from '@/mac/kurallar';
import { islemHatasi } from '@/rezervasyon/islem';
import { AcKapa } from '@/tasarim/form';
import { bildir } from '@/tasarim/Popup';
import { macServisi } from '@/tesis/veri';

export const YAYIN_ACIKLAMASI = 'Web sitesinde ve uygulamada herkes görebilir. Soyadınızın yalnızca ilk harfi yazılır.';

/** Oyuncunun, maçın skorunu herkese açık yayınlama tercihi. */
export function YayinTercihi({ m, telefon, tazele }: { m: MacGorunumu; telefon: string; tazele: () => void }) {
  const [bekleyen, setBekleyen] = useState<boolean | null>(null);
  if (!m.yayin) return null;
  const degis = (acik: boolean) => {
    if (bekleyen !== null) return;
    setBekleyen(acik);
    macServisi.yayinla(telefon, m.id, acik)
      .then(() => bildir(acik ? 'Skor yayınlanmaktadır.' : 'Skor yayından kaldırılmıştır.'), (e) => bildir(islemHatasi(e)))
      .finally(() => { setBekleyen(null); tazele(); });
  };
  const not = m.yayin.diger && !m.yayin.ben ? 'Diğer oyuncu skoru yayınlamaktadır. Adınız, siz de açarsanız yazılır.' : YAYIN_ACIKLAMASI;
  return <AcKapa ad="Skoru yayınla" not={not} acik={bekleyen ?? m.yayin.ben} degis={degis} />;
}
