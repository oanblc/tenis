import { AYDINLATMA, TASLAK } from '@/kvkk/metin';
import { Bolum } from '@/tasarim/form';
import { geriGit } from '@/tasarim/geri';
import { Maddeler } from '@/tasarim/Maddeler';
import { Adim } from '@/tasarim/parcalar';

export default function Aydinlatma() {
  return (
    <Adim baslik="Aydınlatma metni" aciklama={TASLAK ? 'Bu metin taslaktır; hukukçu incelemesinden sonra yayımlanacaktır.' : ''} geri={geriGit}>
      {AYDINLATMA.map(({ baslik, maddeler }) => (
        <Bolum key={baslik} ad={baslik}>
          <Maddeler maddeler={maddeler} />
        </Bolum>
      ))}
    </Adim>
  );
}
