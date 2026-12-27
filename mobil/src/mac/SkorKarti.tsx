import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/tasarim/form';
import { Cizim, type SimgeAdi } from '@/tasarim/simge';
import { renk, yazi } from '@/tasarim/tema';

type Ozellik = {
  /** Sol üstteki tanım; maç biçimi ya da grup adı. */
  ust: string;
  durum?: { ad: string; renk?: string } | null;
  oyuncular: { ad: string; /** Henüz belli olmayan oyuncu. */ belirsiz?: boolean }[];
  setler: [number, number][];
  /** Oynanmakta olan oyunun sayıları. */
  puan?: [string, string];
  servis?: 0 | 1;
  kazanan?: 0 | 1 | null;
  alt?: { simge: SimgeAdi; metin: string };
  zemin?: string;
  etiket: string;
  bas?: () => void;
};

/** Kort maçında ve turnuvada aynı görünen skor kartı: iki oyuncu, set skorları ve maçın yeri. */
export function SkorKarti({ ust, durum, oyuncular, setler, puan, servis, kazanan = null, alt, zemin, etiket, bas }: Ozellik) {
  const ic = zemin ? renk.kart : renk.zemin;
  return (
    <Pressable
      accessibilityRole={bas ? 'button' : undefined}
      accessible
      accessibilityLabel={etiket}
      disabled={!bas}
      onPress={bas}
      style={({ pressed }) => [s.kart, zemin ? { backgroundColor: zemin } : null, pressed && { opacity: 0.75 }]}>
      <View style={s.ust}>
        <Text style={s.not}>{ust}</Text>
        {durum && <Text style={[s.durum, { backgroundColor: durum.renk ?? ic }]} maxFontSizeMultiplier={1.3}>{durum.ad}</Text>}
      </View>
      {oyuncular.map((o, i) => {
        const kaybetti = kazanan !== null && kazanan !== i;
        return (
          <View key={i} style={s.satir}>
            {o.belirsiz ? (
              <View style={[s.belirsiz, { backgroundColor: ic }]}><Cizim ad="soru" boy={16} renk={renk.soluk} /></View>
            ) : (
              <Avatar ad={o.ad} boy={36} zemin={kazanan === i ? renk.lime : ic} />
            )}
            <Text style={[s.ad, (o.belirsiz || kaybetti) && s.soluk]} maxFontSizeMultiplier={1.2}>{o.ad}</Text>
            {servis === i && <Cizim ad="top" boy={18} />}
            {setler.map((x, j) => <Text key={j} style={[s.skor, x[i] < x[1 - i] && s.skorSoluk]} maxFontSizeMultiplier={1.2}>{x[i]}</Text>)}
            {puan && <Text style={s.puan} maxFontSizeMultiplier={1.2}>{puan[i]}</Text>}
          </View>
        );
      })}
      {alt && (
        <View style={[s.alt, zemin ? { borderTopColor: 'rgba(20,20,22,0.12)' } : null]}>
          <Cizim ad={alt.simge} boy={17} renk={zemin ? renk.murekkep : renk.soluk} />
          <Text style={[s.not, { flex: 1 }, zemin ? { color: renk.murekkep } : { color: renk.soluk }]}>{alt.metin}</Text>
        </View>
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  kart: { borderRadius: 28, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 12, gap: 8, backgroundColor: renk.kart },
  ust: { minHeight: 28, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 12, rowGap: 4 },
  not: { flexShrink: 1, fontFamily: yazi.normal, fontSize: 14, lineHeight: 20, color: renk.murekkep },
  durum: { overflow: 'hidden', borderRadius: 14, paddingHorizontal: 11, paddingVertical: 4, fontFamily: yazi.orta, fontSize: 13, lineHeight: 19, color: renk.murekkep },
  satir: { minHeight: 38, flexDirection: 'row', alignItems: 'center', gap: 10 },
  belirsiz: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  ad: { flex: 1, fontFamily: yazi.orta, fontSize: 17, lineHeight: 23, color: renk.murekkep },
  soluk: { fontFamily: yazi.normal, color: renk.soluk },
  skor: { minWidth: 24, textAlign: 'right', fontFamily: yazi.normal, fontSize: 28, lineHeight: 34, letterSpacing: -0.5, color: renk.murekkep, fontVariant: ['tabular-nums'] },
  skorSoluk: { fontFamily: yazi.ince, color: renk.soluk },
  puan: { overflow: 'hidden', minWidth: 42, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 5, textAlign: 'center', backgroundColor: renk.murekkep, fontFamily: yazi.orta, fontSize: 16, lineHeight: 22, color: '#FFFFFF', fontVariant: ['tabular-nums'] },
  alt: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2, paddingTop: 10, borderTopWidth: 1, borderTopColor: renk.cizgi },
});
