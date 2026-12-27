import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { TurnuvaylaAc } from '@/panel/turnuva';
import { usePanel } from '@/panel/talepler';
import { useIslem } from '@/rezervasyon/islem';
import { AyTakvimi } from '@/tasarim/AyTakvimi';
import { geriGit } from '@/tasarim/geri';
import { Adim, AnaDugme, Durum, Hata } from '@/tasarim/parcalar';
import { gunEkle, gunParcala, trSimdi } from '@/tesis/saat';
import type { Gun } from '@/tesis/tipler';
import { turnuvaPaneli, useSimdi } from '@/tesis/veri';
import { EN_COK_GUN, type PanelTurnuvasi } from '@/turnuva/kurallar';

export default function TurnuvaUzat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <TurnuvaylaAc id={id} baslik="Bitiş tarihi">{(x) => <Form x={x} />}</TurnuvaylaAc>;
}

function Form({ x: { turnuva: t } }: { x: PanelTurnuvasi }) {
  const { tesisId } = usePanel();
  const bugun = trSimdi(useSimdi()).gun;
  const [bit, setBit] = useState<Gun | null>(null);
  const { bekliyor, hata, setHata, calistir } = useIslem();
  const ertesi = gunEkle(t.bit, 1);
  const ilk = ertesi > bugun ? ertesi : bugun;
  const son = gunEkle(t.bas, EN_COK_GUN - 1);
  const uygun = ilk <= son;
  return (
    <Adim
      baslik="Bitiş tarihini ileri al"
      aciklama={uygun ? `Şu anki bitiş tarihi ${gunParcala(t.bit).uzun} günüdür. Belirlenmiş maç saatleri değişmez.` : ''}
      geri={geriGit}
      alt={uygun && (
        <>
          <Hata metin={hata} />
          <AnaDugme ad={bit ? `${gunParcala(bit).kisaTarih} olarak kaydet` : 'Tarih seçiniz'} pasif={!bit} bekliyor={bekliyor} bas={() => bit && calistir(() => turnuvaPaneli.bitisUzat(tesisId, t.id, bit), geriGit, 'Bitiş tarihi güncellendi.')} />
        </>
      )}>
      {uygun
        ? <AyTakvimi bas={bit} bit={bit} ilk={ilk} son={son} kapali={() => false} sec={(g) => { setHata(''); setBit(g); }} />
        : <Durum baslik="Bitiş tarihi ileri alınamaz" metin={`Turnuva en fazla ${EN_COK_GUN} gün sürebilir.`} />}
    </Adim>
  );
}
