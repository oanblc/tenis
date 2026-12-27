import { router } from 'expo-router';

import { useIslem } from '@/rezervasyon/islem';
import { SatirDugme } from '@/tasarim/form';
import { Liste } from '@/tasarim/grup';
import { Hata } from '@/tasarim/parcalar';
import { sor } from '@/tasarim/Popup';
import { rakipServisi, useVeri } from '@/tesis/veri';

export const profilGerekir = () =>
  sor('Oyuncu profiliniz bulunmuyor', 'Maçlarınızı paylaşabilmek için önce oyuncu profilinizi oluşturmanız gerekmektedir.', [
    { text: 'Vazgeç', style: 'cancel' },
    { text: 'Profili oluştur', onPress: () => router.push('/oyuncu-profili') },
  ]);

/** Biten maçı kişinin profilinde yayınlar veya yayından kaldırır; paylaşılamayan maçta görünmez. sonuc değişince yeniden sorulur. */
export function PaylasDugmesi({ telefon, macId, sonuc }: { telefon: string; macId: string; sonuc: string }) {
  const { veri, tazele } = useVeri(`paylas:${telefon}:${macId}:${sonuc}`, async () => {
    const [profil, maclar] = await Promise.all([rakipServisi.profil(telefon), rakipServisi.paylasilabilirMaclar(telefon)]);
    return { profil, mac: maclar.find((m) => m.id === macId) };
  });
  const { hata, calistir } = useIslem();
  if (!veri?.mac) return null;
  const { paylasildi } = veri.mac;
  const bas = () => {
    if (!veri.profil) return profilGerekir();
    void calistir(() => rakipServisi.paylasimDegistir(telefon, paylasildi ? { cikar: [macId] } : { ekle: [macId] }), tazele, paylasildi ? 'Maç profilinizden kaldırıldı.' : 'Maç profilinizde paylaşıldı.');
  };
  return (
    <>
      <Liste>
      <SatirDugme simge="kisiler" ad={paylasildi ? 'Profilimden kaldır' : 'Profilimde paylaş'} not={paylasildi ? 'Bu maç oyuncu profilinizde gösteriliyor.' : 'Skor, tarih ve tesis diğer oyunculara gösterilir.'} bas={bas} />
      <SatirDugme simge="gorsel" ad="Görsel olarak paylaş" not="WhatsApp, Instagram ve diğer uygulamalar için" bas={() => router.push({ pathname: '/sonuc-gorseli', params: { ids: macId } })} />
      </Liste>
      <Hata metin={hata} />
    </>
  );
}
