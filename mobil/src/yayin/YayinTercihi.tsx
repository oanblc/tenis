import { useState } from 'react';

import { useGiriseYonlendir } from '@/giris/OrnekHesap';
import { useOturum } from '@/giris/oturum';
import type { MacGorunumu } from '@/mac/kurallar';
import { islemHatasi } from '@/rezervasyon/islem';
import { AcKapa } from '@/tasarim/form';
import { bildir } from '@/tasarim/Popup';
import { macServisi } from '@/tesis/veri';

export const YAYIN_ACIKLAMASI = 'Web sitesinde ve uygulamada herkes görebilir. Soyadınızın yalnızca ilk harfi yazılır. Oyuncu profiliniz açıksa seviyeniz, iliniz ve tanıtım yazınız da gösterilir.';

/** Örnek hesabın maçı telefonda kaldığı için yayınlanamaz; kişi girişe yönlendirilir. Yayın açılabiliyorsa true döner. */
export function useYayinIzni() {
  const { kullanici } = useOturum();
  const yonlendir = useGiriseYonlendir();
  return () => {
    if (kullanici?.sunucu) return true;
    yonlendir('Bu hesaptaki maçlar yalnızca telefonunuzda kalır ve web sitesinde yayınlanamaz. Skoru yayınlamak için kendi telefon numaranızla giriş yapmanız gerekmektedir.');
    return false;
  };
}

/** Oyuncunun, maçın skorunu herkese açık yayınlama tercihi. */
export function YayinTercihi({ m, telefon, tazele }: { m: MacGorunumu; telefon: string; tazele: () => void }) {
  const [bekleyen, setBekleyen] = useState<boolean | null>(null);
  const izinli = useYayinIzni();
  if (!m.yayin) return null;
  const degis = (acik: boolean) => {
    if (bekleyen !== null || (acik && !izinli())) return;
    setBekleyen(acik);
    macServisi.yayinla(telefon, m.id, acik)
      .then(() => bildir(acik ? 'Skor yayınlanmaktadır.' : 'Skor yayından kaldırılmıştır.'), (e) => bildir(islemHatasi(e)))
      .finally(() => { setBekleyen(null); tazele(); });
  };
  const not = m.yayin.diger && !m.yayin.ben ? 'Diğer oyuncu skoru yayınlamaktadır. Adınız ve oyuncu profiliniz, siz de açarsanız gösterilir.' : m.yayin.ben && !m.yayin.diger ? 'Skor yayınlanmaktadır. Rakibinizin adı, kendisi de izin verdiğinde yazılır.' : YAYIN_ACIKLAMASI;
  return <AcKapa ad="Skoru yayınla" not={not} acik={bekleyen ?? m.yayin.ben} degis={degis} />;
}
