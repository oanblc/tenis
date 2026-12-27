import { router } from 'expo-router';
import { View } from 'react-native';

import { islemHatasi } from '@/rezervasyon/islem';
import { sor } from '@/tasarim/Popup';
import { Durum, Ikincil } from '@/tasarim/parcalar';
import type { Dogrulama } from '@/tesis/tipler';
import { panelServisi } from '@/tesis/veri';

/** Yayımlanmamış tesisin yetkilisine incelemenin durumunu bildirir. */
export function DogrulamaKutusu({ tesisId, dogrulama, tazele }: { tesisId: string; dogrulama: Dogrulama; tazele: () => void }) {
  if (dogrulama.durum === 'onayli') return null;
  const gonder = () => panelServisi.incelemeyeGonder(tesisId).catch((e) => sor('İşleminiz tamamlanamadı', islemHatasi(e))).finally(tazele);
  return (
    <View style={{ gap: 8, marginBottom: 16 }}>
      {dogrulama.durum === 'bekliyor' ? (
        <Durum baslik="Tesisiniz inceleniyor" metin="Tesisiniz onaylandığında oyunculara gösterilecektir. Bu sürede ayarlarınızı tamamlayabilir ve telefonla gelen rezervasyonları kaydedebilirsiniz." />
      ) : (
        <>
          <Durum baslik="Düzeltme isteniyor" metin={`${dogrulama.neden}\nTesisiniz şu anda oyunculara gösterilmemektedir.`} dugme="Tesis bilgilerini düzenle" bas={() => router.push('/panel/tesis-bilgileri')} />
          <Ikincil ad="Yeniden incelemeye gönder" bas={gonder} />
        </>
      )}
    </View>
  );
}
