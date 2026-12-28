import { useState } from 'react';

import { useOturum } from '@/giris/oturum';
import type { MacGorunumu } from '@/mac/kurallar';
import { islemHatasi } from '@/rezervasyon/islem';
import { sormadanCik } from '@/tasarim/ayrilma';
import { AcKapa } from '@/tasarim/form';
import { bildir, sor } from '@/tasarim/Popup';
import { macServisi } from '@/tesis/veri';

export const YAYIN_ACIKLAMASI = 'Web sitesinde ve uygulamada herkes görebilir. Soyadınızın yalnızca ilk harfi yazılır.';

/** Örnek hesabın maçı telefonda kaldığı için yayınlanamaz; kişi girişe yönlendirilir. Yayın açılabiliyorsa true döner. */
export function useYayinIzni() {
  const { kullanici, cik } = useOturum();
  return () => {
    if (kullanici?.sunucu) return true;
    sor('Örnek hesap kullanıyorsunuz', 'Bu hesaptaki maçlar yalnızca telefonunuzda kalır ve web sitesinde yayınlanamaz. Skoru yayınlamak için kendi telefon numaranızla giriş yapmanız gerekmektedir.', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Numaramla giriş yap', onPress: () => sormadanCik(() => void cik()) },
    ], 'bilgi');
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
  const not = m.yayin.diger && !m.yayin.ben ? 'Diğer oyuncu skoru yayınlamaktadır. Adınız, siz de açarsanız yazılır.' : YAYIN_ACIKLAMASI;
  return <AcKapa ad="Skoru yayınla" not={not} acik={bekleyen ?? m.yayin.ben} degis={degis} />;
}
