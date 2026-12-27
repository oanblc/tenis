import { useState } from 'react';

import { kapanisYaz } from '@/panel/TesisAlanlari';
import { AralikKarti, Bolum, Cipler } from '@/tasarim/form';
import { Ikincil } from '@/tasarim/parcalar';
import { saatYaz } from '@/tesis/saat';

import { GUN_ADI, GUN_KISA, HAFTA, type HaftaSaatleri } from './saatler';

const SAATLER = Array.from({ length: 25 }, (_, i) => i);

type Ozellik = { ad: string; not?: string; /** Hiç gün seçilmediğinde gösterilir. */ bos: string; acilis: number; kapanis: number; h: HaftaSaatleri; degis: (h: HaftaSaatleri) => void };

/** Haftanın günleri ve saat aralığı; günlerin saatleri farklı değilse tek aralık gösterilir. */
export function HaftaFormu({ ad, not, bos, acilis, kapanis, h, degis }: Ozellik) {
  const gunler = HAFTA.filter((g) => h[g]);
  const ilk = h[gunler[0]];
  const farkli = gunler.some((g) => h[g]?.bas !== ilk?.bas || h[g]?.bit !== ilk?.bit);
  const [ayriSecildi, setAyri] = useState(false);
  const ayri = gunler.length > 1 && (farkli || ayriSecildi);
  const gunDegis = (gun: number, yeni: HaftaSaatleri[number]) => degis(h.map((a, g) => (g === gun ? yeni : a)));
  const hepsineYaz = (yeni: HaftaSaatleri[number]) => degis(h.map((a) => a && yeni));
  const kart = (baslik: string, a: { bas: number; bit: number }, yaz: (yeni: { bas: number; bit: number }) => void) => (
    <AralikKarti
      key={baslik}
      ad={baslik}
      uclar={[
        { ad: 'başlangıç', degerler: SAATLER.filter((n) => n >= acilis && n < kapanis), deger: a.bas, yaz: saatYaz, degis: (bas) => yaz({ ...a, bas }) },
        { ad: 'bitiş', degerler: SAATLER.filter((n) => n > acilis && n <= kapanis), deger: a.bit, yaz: kapanisYaz, degis: (bit) => yaz({ ...a, bit }) },
      ]}
    />
  );
  return (
    <>
      <Bolum ad={ad} not={gunler.length === 0 ? bos : not}>
        <Cipler esit secenekler={HAFTA.map((g) => ({ deger: g, ad: GUN_KISA[g] }))} secili={gunler} sec={(g) => gunDegis(g, h[g] ? null : (ilk ?? { bas: acilis, bit: kapanis }))} />
      </Bolum>
      {ilk && (
        <Bolum ad="Saat aralığı">
          {ayri ? gunler.map((g) => kart(GUN_ADI[g], h[g]!, (yeni) => gunDegis(g, yeni))) : kart(gunler.length > 1 ? 'Seçili günlerin tümü' : GUN_ADI[gunler[0]], ilk, hepsineYaz)}
          {gunler.length > 1 && (ayri
            ? <Ikincil ad={`${GUN_ADI[gunler[0]]} saatlerini tüm günlere uygula`} bas={() => { setAyri(false); hepsineYaz(ilk); }} />
            : <Ikincil ad="Günlere göre farklı saat belirle" bas={() => setAyri(true)} />)}
        </Bolum>
      )}
    </>
  );
}
