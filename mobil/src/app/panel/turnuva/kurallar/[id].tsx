import { useLocalSearchParams } from 'expo-router';

import { usePanel } from '@/panel/talepler';
import { turnuvaPaneli, useVeri } from '@/tesis/veri';
import { KuralSayfasi } from '@/turnuva/KuralSayfasi';

export default function PanelTurnuvaKurallari() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { tesisId } = usePanel();
  const { veri, hata, yenile } = useVeri(`turnuva:${tesisId}:${id}`, () => turnuvaPaneli.getir(tesisId, id));
  return <KuralSayfasi turnuva={veri && veri.turnuva} hata={hata} yenile={yenile} />;
}
