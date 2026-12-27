import { router } from 'expo-router';

import { geriGit } from '@/tasarim/geri';
import { TesisleAc } from '@/panel/ayar';
import { Liste } from '@/tasarim/grup';
import { SatirDugme } from '@/tasarim/form';
import { Adim, AnaDugme } from '@/tasarim/parcalar';
import { kortNotu, tl } from '@/tesis/saat';

export default function Kortlar() {
  return (
    <TesisleAc baslik="Kortlar ve ücretler">
      {(tesis) => (
        <Adim
          baslik="Kortlar ve ücretler"
          aciklama=""
          geri={geriGit}
          alt={<AnaDugme simge="arti" ad="Yeni kort ekle" bas={() => router.push('/panel/kort')} />}>
          <Liste>
            {tesis.kortlar.map((k) => (
              <SatirDugme
                key={k.id}
                simge="kort"
                ad={k.ad}
                not={`${kortNotu(k)}\nGündüz ${tl(k.gunduzFiyat)}, akşam ${tl(k.aksamFiyat)}`}
                bas={() => router.push({ pathname: '/panel/kort', params: { id: k.id } })}
              />
            ))}
          </Liste>
        </Adim>
      )}
    </TesisleAc>
  );
}
