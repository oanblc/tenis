import { HaftaFormu } from '@/ders/HaftaFormu';
import { HAFTA } from '@/ders/saatler';
import { AyTakvimi } from '@/tasarim/AyTakvimi';
import { Bolum } from '@/tasarim/form';

import { turnuvaGunleri, type Musaitlik, type Turnuva } from './kurallar';

export const tamMusait = (y: { acilis: number; kapanis: number }): Musaitlik => ({ hafta: HAFTA.map(() => ({ bas: y.acilis, bit: y.kapanis })), kapaliGunler: [] });

export function MusaitlikFormu({ t, yer, m, degis }: { t: Turnuva; yer: { acilis: number; kapanis: number }; m: Musaitlik; degis: (m: Musaitlik) => void }) {
  const { kapaliGunler } = m;
  // Turnuva süresince hiç denk gelmeyen günler takvimde seçilemez.
  const haftadaYok = (g: string) => m.hafta[new Date(`${g}T00:00:00Z`).getUTCDay()] === null;
  return (
    <>
      <HaftaFormu ad="Uygun olunan günler" not="Maç saatleri bu bilgilere göre planlanır." bos="En az bir gün seçilmelidir." acilis={yer.acilis} kapanis={yer.kapanis} h={m.hafta} degis={(hafta) => degis({ ...m, hafta })} />
      {turnuvaGunleri(t).length > 1 && (
        <Bolum ad="Uygun olunmayan tarihler" not="Turnuva süresince maç yapılamayacak tarihlere dokununuz.">
          <AyTakvimi bas={null} bit={null} secili={kapaliGunler} ilk={t.bas} son={t.bit} kapali={haftadaYok} sec={(g) => degis({ ...m, kapaliGunler: kapaliGunler.includes(g) ? kapaliGunler.filter((x) => x !== g) : [...kapaliGunler, g].sort() })} />
        </Bolum>
      )}
    </>
  );
}
