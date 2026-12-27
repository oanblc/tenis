import { createContext, useContext, useEffect, type ReactNode } from 'react';

import { useOturum } from '@/giris/oturum';
import type { Rezervasyon } from '@/rezervasyon/kurallar';
import { kayitlarAcik } from '@/turnuva/kurallar';
import { dersPaneli, panelServisi, turnuvaPaneli, useVeri } from '@/tesis/veri';

const YOKLAMA_MS = 15_000;

type Panel = { tesisId: string; talepler?: Rezervasyon[]; /** Yanıt bekleyen paket talebi, uzatma ve işlenmemiş katılım sayısı. */ dersIsi: number; /** Yanıt bekleyen turnuva kaydı sayısı. */ turnuvaIsi: number; hata: boolean; yenile: () => void; tazele: () => void };
const Baglam = createContext<Panel | null>(null);

/** Bekleyen talepler sekme rozetinde, takvimde ve talep listesinde aynı kaynaktan okunur. */
export function PanelSaglayici({ children }: { children: ReactNode }) {
  const tesisId = useOturum().kullanici?.tesisId ?? '';
  const { veri, hata, yenile, tazele } = useVeri(`talepler:${tesisId}`, async () => {
    const [talepler, paketler, dersler, turnuvalar] = await Promise.all([panelServisi.talepler(tesisId), dersPaneli.paketler(tesisId), dersPaneli.isaretlenecek(tesisId), turnuvaPaneli.listele(tesisId)]);
    return { talepler, dersIsi: dersler.length + paketler.filter(({ paket }) => paket.kayit === 'talep' || paket.uzatma === 'istendi').length, turnuvaIsi: turnuvalar.filter((x) => kayitlarAcik(x.turnuva, Date.now())).reduce((n, x) => n + x.basvurular.filter((b) => b.durum === 'bekliyor').length, 0) };
  });
  // Bildirim altyapısı kurulana kadar yeni talepler düzenli sorularak yakalanır.
  useEffect(() => {
    const sayac = setInterval(tazele, YOKLAMA_MS);
    return () => clearInterval(sayac);
  }, []);
  return <Baglam.Provider value={{ tesisId, talepler: veri?.talepler, dersIsi: veri?.dersIsi ?? 0, turnuvaIsi: veri?.turnuvaIsi ?? 0, hata, yenile, tazele }}>{children}</Baglam.Provider>;
}

export function usePanel(): Panel {
  const p = useContext(Baglam);
  if (!p) throw new Error('PanelSaglayici eksik');
  return p;
}
