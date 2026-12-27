import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { SatirDugme } from '@/tasarim/form';
import { renk } from '@/tasarim/tema';
import { aniServisi, useVeri } from '@/tesis/veri';

import { AniIzgarasi } from './Izgara';
import { aniSayisi } from './kurallar';

/** Maç sonucunda son çekimler; hiç çekim yoksa ve süre dolduysa görünmez. */
export function AniOzeti({ telefon, macId }: { telefon: string; macId: string }) {
  const { veri } = useVeri(`ani-ozeti:${telefon}:${macId}`, () => aniServisi.mac(telefon, macId));
  if (!veri || (veri.anilar.length === 0 && veri.kalan === 0)) return null;
  const { anilar } = veri;
  if (anilar.length === 0) {
    return (
      <View style={{ marginBottom: 12 }}>
        <SatirDugme simge="kamera" ad="Anı çek" not="Maçınıza fotoğraf ve kısa video ekleyebilirsiniz." bas={() => router.push({ pathname: '/ani-cek/[mac]', params: { mac: macId } })} />
      </View>
    );
  }
  return (
    <View style={s.kart}>
      <SatirDugme simge="gorsel" ad="Maç anıları" not={aniSayisi(anilar)} bas={() => router.push({ pathname: '/anilar', params: { mac: macId } })} />
      <View style={s.gorseller}><AniIzgarasi macId={macId} anilar={anilar.slice(-3)} /></View>
    </View>
  );
}

const s = StyleSheet.create({
  kart: { overflow: 'hidden', marginBottom: 12, borderRadius: 28, backgroundColor: renk.kart },
  gorseller: { paddingHorizontal: 12, paddingBottom: 12 },
});
