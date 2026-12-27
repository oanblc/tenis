import { router } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Cizim } from '@/tasarim/simge';
import { renk, yazi } from '@/tasarim/tema';
import { saatDakika } from '@/tesis/saat';

import { aniYolu } from './dosya';
import { sureYazisi, type AniGorunumu } from './kurallar';

/** Üç sütunlu küçük görseller; dokunulan çekim tam ekran açılır. */
export function AniIzgarasi({ macId, anilar }: { macId: string; anilar: AniGorunumu[] }) {
  return (
    <View style={s.izgara}>
      {anilar.map((a) => (
        <View key={a.id} style={s.hucre}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${a.tur === 'video' ? 'Video' : 'Fotoğraf'}, ${a.cekenAd}, ${saatDakika(a.zaman)}`}
            onPress={() => router.push({ pathname: '/ani/[id]', params: { id: a.id, mac: macId } })}
            style={({ pressed }) => [s.kare, pressed && { opacity: 0.75 }]}>
            {a.tur === 'foto' ? (
              <Image source={{ uri: aniYolu(a.dosya) }} style={StyleSheet.absoluteFill} resizeMode="cover" />
            ) : (
              <>
                <View style={s.oynat}><Cizim ad="oynat" boy={20} kalin={2} /></View>
                <Text style={s.sure} maxFontSizeMultiplier={1.2}>{sureYazisi(a.sure ?? 0)}</Text>
              </>
            )}
          </Pressable>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  izgara: { flexDirection: 'row', flexWrap: 'wrap', margin: -3 },
  hucre: { width: '33.333%', padding: 3 },
  kare: { overflow: 'hidden', aspectRatio: 1, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.murekkep },
  oynat: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.lime },
  sure: { position: 'absolute', right: 10, bottom: 8, fontFamily: yazi.orta, fontSize: 13, lineHeight: 17, color: '#FFFFFF', fontVariant: ['tabular-nums'] },
});
