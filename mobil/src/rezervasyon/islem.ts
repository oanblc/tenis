import { useRef, useState } from 'react';

import { GirisHatasi } from '@/giris/servis';
import { bildir } from '@/tasarim/Popup';

import { RezervasyonHatasi } from './kurallar';

export const islemHatasi = (e: unknown) =>
  e instanceof RezervasyonHatasi || e instanceof GirisHatasi ? e.message : 'İşleminiz tamamlanamadı. Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz.';

/** Aynı anda tek işlem çalıştırır; hata olursa metnini gösterilmek üzere saklar. */
export function useIslem() {
  const [bekliyor, setBekliyor] = useState(false);
  const [hata, setHata] = useState('');
  const mesgul = useRef(false);
  const calistir = async (is: () => Promise<unknown>, sonra?: () => void, bildirim?: string) => {
    if (mesgul.current) return;
    mesgul.current = true;
    setBekliyor(true);
    setHata('');
    try {
      await is();
      sonra?.();
      if (bildirim) bildir(bildirim);
    } catch (e) {
      setHata(islemHatasi(e));
    } finally {
      mesgul.current = false;
      setBekliyor(false);
    }
  };
  return { bekliyor, hata, setHata, calistir };
}
