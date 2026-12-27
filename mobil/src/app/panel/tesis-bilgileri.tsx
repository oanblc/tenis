import { useState } from 'react';

import { sormadanCik, useDegisti } from '@/tasarim/ayrilma';
import { geriGit } from '@/tasarim/geri';
import { TesisleAc } from '@/panel/ayar';
import { BilgiAlanlari } from '@/panel/TesisAlanlari';
import { useIslem } from '@/rezervasyon/islem';
import { Adim, AnaDugme, Hata } from '@/tasarim/parcalar';
import type { Tesis } from '@/tesis/tipler';
import { panelServisi } from '@/tesis/veri';

export default function TesisBilgileri() {
  return <TesisleAc baslik="Tesis bilgileri">{(tesis) => <Form tesis={tesis} />}</TesisleAc>;
}

function Form({ tesis }: { tesis: Tesis }) {
  const [b, setB] = useState({ ad: tesis.ad, semt: tesis.semt, sehir: tesis.sehir, adres: tesis.adres ?? '', iletisimAd: tesis.iletisimAd ?? '', iletisimTelefon: tesis.iletisimTelefon ?? '', nokta: tesis.nokta });
  const degisti = useDegisti(b);
  const { bekliyor, hata, calistir } = useIslem();
  return (
    <Adim
      baslik="Tesis bilgileri"
      aciklama="Mevcut rezervasyonlardaki tesis adı değişmez."
      geri={geriGit}
      alt={
        <>
          <Hata metin={hata} />
          <AnaDugme simge="onay" ad="Değişiklikleri kaydet" pasif={!degisti} bekliyor={bekliyor} bas={() => calistir(() => panelServisi.bilgiKaydet(tesis.id, b), sormadanCik, 'Değişiklikler kaydedildi.')} />
        </>
      }>
      <BilgiAlanlari b={b} degis={(yeni) => setB((x) => ({ ...x, ...yeni }))} />
    </Adim>
  );
}
