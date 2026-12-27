import type { ReactNode } from 'react';

import { sormadanCik } from '@/tasarim/ayrilma';
import { geriGit } from '@/tasarim/geri';
import { usePanel } from '@/panel/talepler';
import { useIslem } from '@/rezervasyon/islem';
import { Adim, Durum } from '@/tasarim/parcalar';
import type { Tesis, TesisAyari } from '@/tesis/tipler';
import { panelServisi, tesisServisi, useVeri } from '@/tesis/veri';

/** Tesis bilgisi gelene kadar bekler; form ilk değerlerini hazır tesisten alır. */
export function TesisleAc({ baslik, children }: { baslik: string; children: (tesis: Tesis) => ReactNode }) {
  const { tesisId } = usePanel();
  const { veri: tesis, hata, yenile } = useVeri(`tesis:${tesisId}`, () => tesisServisi.tesis(tesisId));
  if (tesis) return children(tesis);
  return (
    <Adim baslik={baslik} aciklama="" geri={geriGit}>
      {hata || tesis === null ? (
        <Durum baslik="Tesis bilgileri yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : (
        <Durum />
      )}
    </Adim>
  );
}

export function useAyarKaydet() {
  const { tesisId } = usePanel();
  const islem = useIslem();
  return { ...islem, kaydet: (ayar: Partial<TesisAyari>) => islem.calistir(() => panelServisi.ayarKaydet(tesisId, ayar), sormadanCik, 'Değişiklikler kaydedildi.') };
}

/** Tutar alanı: rakam dışındakileri atar; boş alan 0 sayılır ve kaydedilmez. */
export const tutarSade = (metin: string) => Number(metin.replace(/\D/g, '').slice(0, 7));
export const tutarYaz = (n: number) => (n > 0 ? String(n).replace(/\B(?=(\d{3})+$)/g, '.') : '');
