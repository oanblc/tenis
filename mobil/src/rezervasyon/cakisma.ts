import { sor } from '@/tasarim/Popup';
import { aralikYaz, gunParcala } from '@/tesis/saat';
import { rezervasyonServisi } from '@/tesis/veri';

import { bitisi } from './kurallar';

/** Kişinin aynı saatte başka bir kaydı varsa sorar; arkadaşları için ikinci kort ayırabileceği için engellemez. */
export async function cakismaSor(telefon: string, secim: { gun: string; saat: number; sure?: number }, devam: string, not = ''): Promise<boolean> {
  const liste = await rezervasyonServisi.cakisanlar(telefon, secim);
  if (liste.length === 0) return true;
  return new Promise((sonuc) =>
    sor('Aynı saatte başka bir kaydınız var', `${gunParcala(secim.gun).uzun}\n${liste.map((x) => `${aralikYaz(x.saat, bitisi(x))}: ${x.ad}, ${x.yer}`).join('\n')}${not && `\n\n${not}`}`, [
      { text: 'Vazgeç', style: 'cancel', onPress: () => sonuc(false) },
      { text: devam, onPress: () => sonuc(true) },
    ]));
}
