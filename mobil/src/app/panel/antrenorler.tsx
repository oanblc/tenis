import { router } from 'expo-router';

import { geriGit } from '@/tasarim/geri';
import { telefonBicimle } from '@/giris/telefon';
import { izinYaz } from '@/ders/izinler';
import { saatOzeti } from '@/ders/saatler';
import { usePanel } from '@/panel/talepler';
import { Liste } from '@/tasarim/grup';
import { SatirDugme } from '@/tasarim/form';
import { Adim, AnaDugme, Durum } from '@/tasarim/parcalar';
import { panelServisi, useVeri } from '@/tesis/veri';

export default function Antrenorler() {
  const { tesisId } = usePanel();
  const { veri, hata, yenile } = useVeri(`antrenorler:${tesisId}`, () => panelServisi.antrenorler(tesisId));
  return (
    <Adim
      baslik="Antrenörler"
      aciklama="Antrenörler, kendi telefon numaralarıyla giriş yaparak ders programlarını görebilir."
      geri={geriGit}
      alt={veri && <AnaDugme simge="arti" ad="Yeni antrenör ekle" bas={() => router.push('/panel/antrenor')} />}>
      {hata ? (
        <Durum baslik="Antrenör listesi yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : !veri ? (
        <Durum />
      ) : veri.length === 0 ? (
        <Durum simge="kisiler" baslik="Tanımlı antrenör bulunmuyor" metin="Ders paketi sunabilmek için en az bir antrenör eklemeniz gerekmektedir." />
      ) : (
        <Liste>
          {veri.map((a) => (
            <SatirDugme key={a.id} kisi ad={a.ad} not={`+90 ${telefonBicimle(a.telefon)}\n${saatOzeti(a.saatler)}${a.izinler.length > 0 ? `\nİzinli: ${a.izinler.slice(0, 3).map(izinYaz).join(', ')}` : ''}`} bas={() => router.push({ pathname: '/panel/antrenor', params: { id: a.id } })} />
          ))}
        </Liste>
      )}
    </Adim>
  );
}
