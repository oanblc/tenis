import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { geriGit } from '@/tasarim/geri';
import { usePanel } from '@/panel/talepler';
import { TurnuvaylaAc } from '@/panel/turnuva';
import { useIslem } from '@/rezervasyon/islem';
import { Bolum, Cipler } from '@/tasarim/form';
import { sor } from '@/tasarim/Popup';
import { Adim, AnaDugme, Durum, Hata } from '@/tasarim/parcalar';
import { turnuvaPaneli, useSimdi } from '@/tesis/veri';
import { grupAdi, turnuvaDurumu, type PanelTurnuvasi } from '@/turnuva/kurallar';
import { EN_AZ_OYUNCU, grupSayisi } from '@/turnuva/maclar';

export default function KuraEkrani() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <TurnuvaylaAc id={id} baslik="Grup kurası">{(x) => <Form x={x} />}</TurnuvaylaAc>;
}

function Form({ x: { turnuva: t, basvurular } }: { x: PanelTurnuvasi }) {
  const { tesisId } = usePanel();
  const simdi = useSimdi();
  const { bekliyor, hata, setHata, calistir } = useIslem();
  const [seriler, setSeriler] = useState<string[]>([]);
  const kategoriler = t.kategoriler.map((k) => {
    const oyuncular = basvurular.filter((b) => b.durum === 'onayli' && b.kategoriId === k.id);
    return { k, oyuncular, grup: grupSayisi(k, oyuncular.length) };
  }).filter((x) => x.oyuncular.length > 0);
  const sec = (id: string, ayni: string[], sinir: number) => {
    setHata('');
    if (seriler.includes(id)) setSeriler(seriler.filter((x) => x !== id));
    else if (seriler.filter((x) => ayni.includes(x)).length >= sinir) setHata(`Bu kategoride en fazla ${sinir} seri başı belirlenebilir.`);
    else setSeriler([...seriler, id]);
  };
  const cek = () => calistir(() => turnuvaPaneli.kuraCek(tesisId, t.id, seriler), () => router.replace({ pathname: '/panel/turnuva/program/[id]', params: { id: t.id } }));
  const cekSor = () => {
    if (turnuvaDurumu(t, simdi) !== 'kayit') return cek();
    sor('Kayıtlar kapatılacak', 'Son kayıt günü henüz geçmemiştir. Kura çekildiğinde turnuvaya yeni kayıt alınmaz. Taslağı silerek kayıtları yeniden açabilirsiniz.', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Kura çek', onPress: cek },
    ]);
  };
  return (
    <Adim
      baslik="Grup kurası"
      aciklama={`Gruplar kurayla belirlenir. Maç saatleri, müsaitliğe ve boş kortlara göre taslak olarak hazırlanır.${kategoriler.some((x) => x.grup > 1) ? ' İsteğe bağlı olarak seçeceğiniz seri başları farklı gruplara yerleştirilir.' : ''}`}
      geri={geriGit}
      alt={kategoriler.length > 0 && (
        <>
          <Hata metin={hata} />
          <AnaDugme ad="Kura çek ve programı hazırla" bekliyor={bekliyor} bas={cekSor} />
        </>
      )}>
      {kategoriler.length === 0 && <Durum simge="kisiler" baslik="Onaylı oyuncu bulunmuyor" metin="Kura için önce oyuncu kayıtlarını onaylayınız." />}
      {kategoriler.map(({ k, oyuncular, grup }) => (
        <Bolum
          key={k.id}
          ad={`${k.ad}: ${oyuncular.length} oyuncu`}
          not={oyuncular.length < EN_AZ_OYUNCU ? `Bu kategoride en az ${EN_AZ_OYUNCU} oyuncu bulunmalıdır.` : `${grupAdi(grup)} oluşturulacaktır.`}>
          {grup > 1 && <Cipler secenekler={oyuncular.map((b) => ({ deger: b.id, ad: b.ad }))} secili={seriler} sec={(id) => sec(id, oyuncular.map((b) => b.id), grup)} />}
        </Bolum>
      ))}
    </Adim>
  );
}
