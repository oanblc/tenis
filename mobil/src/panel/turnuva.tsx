import type { ReactNode } from 'react';

import { geriGit } from '@/tasarim/geri';
import { Adim, Durum } from '@/tasarim/parcalar';
import { turnuvaPaneli, useVeri } from '@/tesis/veri';
import type { PanelTurnuvasi } from '@/turnuva/kurallar';

import { usePanel } from './talepler';

export const oyuncuAdlari = (x: PanelTurnuvasi) => Object.fromEntries(x.basvurular.map((b) => [b.id, b.ad]));

/** Turnuva gelene kadar bekler; tazele, işlemden sonra ekrandaki veriyi yeniler. */
export function TurnuvaylaAc({ id, baslik, children }: { id: string; baslik: string; children: (x: PanelTurnuvasi, tazele: () => void) => ReactNode }) {
  const { tesisId } = usePanel();
  const { veri, hata, yenile, tazele } = useVeri(`turnuva:${tesisId}:${id}`, () => turnuvaPaneli.getir(tesisId, id));
  if (veri) return children(veri, tazele);
  return (
    <Adim baslik={baslik} aciklama="" geri={geriGit}>
      {hata ? <Durum baslik="Turnuva yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} /> : veri === null ? <Durum baslik="Turnuva bulunamadı" metin="Bu turnuva tesisinizin turnuvaları arasında yer almamaktadır." dugme="Geri dön" bas={geriGit} /> : <Durum />}
    </Adim>
  );
}
