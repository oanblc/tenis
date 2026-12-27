import { Text } from 'react-native';

import { OyuncuSec } from '@/mac/Karsilasma';
import { KURAL } from '@/mac/kurallar';
import { Bolum, Cipler } from '@/tasarim/form';
import { renk, yazi } from '@/tasarim/tema';

import type { MacBicimi } from './kurallar';
import { setSkorlari, type SetSkoru, type Yan } from './maclar';

/** Kazananı seçilmiş, skoru henüz seçilmemiş set de tutulur. */
export type SetGirisi = { kazanan: Yan | null; skor: string };
export const girisSkoru = (g: SetGirisi[]): SetSkoru[] =>
  g.flatMap(({ kazanan, skor }) => {
    if (kazanan === null || !skor) return [];
    const [w, l] = skor.split('-').map(Number);
    return [(kazanan === 0 ? [w, l] : [l, w]) as SetSkoru];
  });
export const skorGirisi = (setler: SetSkoru[]): SetGirisi[] => setler.map(([a, b]) => ({ kazanan: a > b ? 0 : 1, skor: a > b ? `${a}-${b}` : `${b}-${a}` }));

/** Yalnızca setin bitebileceği skorlar seçilir; sonraki set gerektiğinde açılır. */
export function SkorGirisi({ bicim, adlar, g, degis }: { bicim: MacBicimi; adlar: [string, string]; g: SetGirisi[]; degis: (g: SetGirisi[]) => void }) {
  const gereken = KURAL[bicim].set;
  const kazanilan = [0, 1].map((y) => g.filter((x) => x.skor && x.kazanan === y).length);
  const tamam = Math.max(...kazanilan) >= gereken;
  const setler = tamam || g.some((x) => !x.skor) ? g : [...g, { kazanan: null, skor: '' }];
  // Değişen setten sonrakiler, maçın erken bitmesi ihtimaline karşı silinir.
  const yaz = (i: number, yeni: SetGirisi) => degis([...g.slice(0, i), yeni]);
  return (
    <>
      {setler.map((x, i) => (
        <Bolum key={i} ad={gereken === 1 ? 'Maç skoru' : `${i + 1}. set`} not="Kazanan oyuncuyu ve skoru seçiniz.">
          <OyuncuSec adlar={adlar} secili={x.kazanan} sec={(y) => yaz(i, { kazanan: y, skor: x.skor })} />
          {x.kazanan !== null && <Text style={{ marginTop: 8, fontFamily: yazi.normal, fontSize: 15, color: renk.soluk }}>{adlar[x.kazanan]} lehine skor</Text>}
          {x.kazanan !== null && <Cipler secenekler={setSkorlari(bicim).map((k) => ({ deger: k.join('-'), ad: k.join('-') }))} secili={[x.skor]} sec={(skor) => yaz(i, { ...x, skor })} />}
        </Bolum>
      ))}
    </>
  );
}
