import { router } from 'expo-router';

import { geriGit } from '@/tasarim/geri';
import { usePanel } from '@/panel/talepler';
import { Bolum, SatirDugme } from '@/tasarim/form';
import { Adim, AnaDugme, Durum } from '@/tasarim/parcalar';
import { renk } from '@/tasarim/tema';
import { turnuvaPaneli, useSimdi, useVeri } from '@/tesis/veri';
import { TURNUVA_DURUM_ADI, kayitlarAcik, tarihYaz, turnuvaDurumu, type PanelTurnuvasi } from '@/turnuva/kurallar';

export default function PanelTurnuvalar() {
  const { tesisId } = usePanel();
  const simdi = useSimdi();
  const { veri, hata, yenile } = useVeri(`turnuvalar:${tesisId}`, () => turnuvaPaneli.listele(tesisId));
  const gecmis = (x: PanelTurnuvasi) => ['bitti', 'iptal'].includes(turnuvaDurumu(x.turnuva, simdi, x.maclar));
  const bolumler: [string, PanelTurnuvasi[]][] = veri ? [['Süren ve yaklaşan', veri.filter((x) => !gecmis(x))], ['Geçmiş', veri.filter(gecmis)]] : [];
  return (
    <Adim baslik="Turnuvalar" aciklama="" geri={geriGit} alt={veri && <AnaDugme simge="arti" ad="Yeni turnuva oluştur" bas={() => router.push('/panel/turnuva/duzenle')} />}>
      {hata ? (
        <Durum baslik="Turnuvalar yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : !veri ? (
        <Durum />
      ) : veri.length === 0 ? (
        <Durum simge="kupa" baslik="Kayıtlı turnuva bulunmuyor" metin="Kategorileri, tarihleri ve kuralları belirleyerek ilk turnuvanızı oluşturabilirsiniz." />
      ) : (
        <>
          {bolumler.map(([baslik, liste]) => liste.length > 0 && <Bolum key={baslik} ad={baslik}>{liste.map(({ turnuva: t, basvurular, maclar }) => {
            const bekleyen = kayitlarAcik(t, simdi) ? basvurular.filter((b) => b.durum === 'bekliyor').length : 0;
            return (
              <SatirDugme
                key={t.id}
                simge="kupa"
                ad={t.ad}
                not={`${tarihYaz(t)}\n${TURNUVA_DURUM_ADI[turnuvaDurumu(t, simdi, maclar)]}, ${basvurular.filter((b) => b.durum === 'onayli').length} onaylı${bekleyen > 0 ? `, ${bekleyen} bekleyen` : ''} oyuncu`}
                zemin={bekleyen > 0 ? renk.bekleme : undefined}
                bas={() => router.push({ pathname: '/panel/turnuva/[id]', params: { id: t.id } })}
              />
            );
          })}</Bolum>)}
        </>
      )}
    </Adim>
  );
}
