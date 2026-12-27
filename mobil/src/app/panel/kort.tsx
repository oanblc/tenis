import { useLocalSearchParams } from 'expo-router';

import { geriGit } from '@/tasarim/geri';
import { TesisleAc, useAyarKaydet } from '@/panel/ayar';
import { KortFormu } from '@/panel/KortFormu';

export default function KortEkrani() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { bekliyor, hata, kaydet } = useAyarKaydet();
  return (
    <TesisleAc baslik="Kort bilgileri">
      {({ kortlar, aksam }) => {
        const mevcut = kortlar.find((k) => k.id === id);
        return (
          <KortFormu
            mevcut={mevcut}
            adet={kortlar.length}
            aksam={aksam}
            bekliyor={bekliyor}
            hata={hata}
            geri={geriGit}
            kaydet={(k) => kaydet({ kortlar: mevcut ? kortlar.map((x) => (x.id === k.id ? k : x)) : [...kortlar, k] })}
            kaldir={mevcut && kortlar.length > 1 ? () => kaydet({ kortlar: kortlar.filter((x) => x.id !== mevcut.id) }) : undefined}
          />
        );
      }}
    </TesisleAc>
  );
}
