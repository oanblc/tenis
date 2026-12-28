import type { ComponentRef, ReactNode, Ref } from 'react';
import { Text, View } from 'react-native';

import { formatAdi } from '@/mac/kurallar';
import { Logo } from '@/tasarim/Logo';
import { renk, yazi } from '@/tasarim/tema';
import { gunParcala } from '@/tesis/saat';

import { RAKIP_GIZLI, SONUC_YAZISI, gecmisOzeti, setYazisi, type PaylasilanMac } from './paylasim';

export type GorselBoyutu = 'hikaye' | 'gonderi';
/** Yüksekliğin genişliğe oranı. */
export const GORSEL_ORANI: Record<GorselBoyutu, number> = { hikaye: 16 / 9, gonderi: 5 / 4 };

/**
 * Ölçüler 360 birimlik genişliğe göredir. bosluk: üst kenar; hikâyede profil satırının kapattığı alan boş kalır.
 * ust ve serit: lime bölümün ve siyah şeridin yüksekliği; kalan alan beyazdır.
 */
const OLCU = {
  hikaye: { bosluk: 84, logo: 46, rakam: 190, tek: { ust: 245, serit: 150, baslik: 40 }, cok: { ust: 194, serit: 130, baslik: 32, satir: 6 } },
  gonderi: { bosluk: 18, logo: 38, rakam: 150, tek: { ust: 163, serit: 124, baslik: 34 }, cok: { ust: 112, serit: 112, baslik: 28, satir: 5 } },
} as const;
const KENAR = 22;
const SKOR_ENI = 196;
const HANE = 0.62;
const SET_ARASI = 0.14;

type YaziBicimi = (boy: number, aile?: string, oran?: number) => { fontFamily: string; fontSize: number; lineHeight: number; color: string };

/** Oyuncunun adı ve set set skoru; rakamlar iki tarafta alt alta gelsin diye her setin sütunu eşit genişliktedir. */
function Taraf({ adlar, setler, ben, k, y, enBuyuk }: { /** Üstteki ve alttaki oyuncu; iki ad aynı boyda yazılır. */ adlar: [string, string]; setler: [number, number][]; ben: 0 | 1; k: number; y: YaziBicimi; enBuyuk: number }) {
  const ustte = ben === 0;
  const hane = setler.map((x) => String(Math.max(...x)).length);
  const kat = hane.reduce((t, n) => t + n * HANE, 0) + Math.max(0, hane.length - 1) * SET_ARASI;
  const boy = Math.min(enBuyuk, SKOR_ENI / Math.max(kat, HANE));
  // En uzun kelime satıra sığar; ad kelimenin ortasından bölünmez.
  const adBoyu = Math.min(23, (360 - 2 * KENAR - 12 - boy * kat) / (Math.max(...adlar.join(' ').split(' ').map((p) => p.length)) * 0.68));
  return (
    <View style={{ flexDirection: 'row', alignItems: ustte ? 'flex-end' : 'flex-start', gap: 12 * k }}>
      <Text allowFontScaling={false} numberOfLines={2} style={[y(adBoyu, yazi.orta, 1.15), { flex: 1, letterSpacing: -0.4 * k }]}>{adlar[ben]}</Text>
      <View style={{ flexDirection: 'row', gap: boy * SET_ARASI * k }}>
        {setler.map((x, i) => (
          <Text key={i} allowFontScaling={false} style={[y(boy, yazi.ince, 1.2), { width: hane[i] * boy * HANE * k, textAlign: 'right', letterSpacing: -boy * 0.03 * k }, ustte ? { marginBottom: -boy * 0.24 * k } : { marginTop: -boy * 0.17 * k }, setler.length > 1 && x[ben] < x[1 - ben] && { opacity: 0.42 }]}>{x[ben]}</Text>
        ))}
        {setler.length === 0 && <Text allowFontScaling={false} style={y(60, yazi.ince, 1)}>-</Text>}
      </View>
    </View>
  );
}

type Ozellik = { ref?: Ref<ComponentRef<typeof View>>; ad: string; maclar: PaylasilanMac[]; rakipGoster: boolean; genislik: number; boyut: GorselBoyutu };

/** Sosyal ağlarda paylaşılan skor tabelası; ölçüler genişliğe göre büyür, telefonun yazı boyutundan etkilenmez. */
export function SonucGorseli({ ref, ad, maclar, rakipGoster, genislik, boyut }: Ozellik) {
  const k = genislik / 360;
  const [m] = maclar;
  const tek = maclar.length === 1;
  const { galibiyet } = gecmisOzeti(maclar);
  const rakip = (x: PaylasilanMac) => (rakipGoster && x.rakip) || RAKIP_GIZLI;
  const yil = m.gun.slice(0, 4);
  const yer = m.turnuva ? m.turnuva.ad : m.tesisAd;
  const alt = m.turnuva
    ? tek ? `${m.tesisAd}, ${m.turnuva.asama}, ${gunParcala(m.gun).kisaTarih} ${yil}` : `${m.tesisAd}, ${yil}`
    : `${gunParcala(m.gun).kisaTarih} ${yil}${tek ? `, ${formatAdi(m.format)}` : ''}`;
  const y: YaziBicimi = (boy, aile = yazi.normal, oran = 1.25) => ({ fontFamily: aile, fontSize: boy * k, lineHeight: boy * oran * k, color: renk.murekkep });
  const o = OLCU[boyut];
  const { ust, serit, baslik } = tek ? o.tek : o.cok;

  let ustu: ReactNode;
  let alti: ReactNode;
  if (tek) {
    ustu = <Taraf adlar={[ad, rakip(m)]} setler={m.setler} ben={0} k={k} y={y} enBuyuk={o.rakam} />;
    alti = <Taraf adlar={[ad, rakip(m)]} setler={m.setler} ben={1} k={k} y={y} enBuyuk={o.rakam} />;
  } else {
    const { satir } = o.cok;
    ustu = <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[y(28, yazi.orta, 1.15), { letterSpacing: -0.6 * k }]}>{ad}</Text>;
    alti = (
      <>
        {maclar.slice(-satir).map((x, i) => (
          <View key={x.id} style={{ height: 37 * k, flexDirection: 'row', alignItems: 'center', gap: 10 * k, borderTopWidth: i > 0 ? k : 0, borderTopColor: renk.cizgi }}>
            <View style={{ width: 10 * k, height: 10 * k, borderRadius: 5 * k, backgroundColor: x.sonuc === 'galibiyet' ? renk.lime : renk.pasif }} />
            <Text allowFontScaling={false} numberOfLines={1} style={[y(15), { flex: 1 }]}>{rakipGoster && x.rakip ? x.rakip : SONUC_YAZISI[x.sonuc]}</Text>
            <Text allowFontScaling={false} style={[y(x.setler.length > 1 ? 16 : 24, x.setler.length > 1 ? yazi.normal : yazi.ince), { fontVariant: ['tabular-nums'] }]}>{setYazisi(x) || '-'}</Text>
          </View>
        ))}
        {maclar.length > satir && <Text allowFontScaling={false} style={[y(13), { color: renk.soluk }]}>{`ve ${maclar.length - satir} maç daha`}</Text>}
      </>
    );
  }
  return (
    <View
      ref={ref}
      collapsable={false}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Sonuç görseli: ${ad}, ${maclar.map((x) => `${SONUC_YAZISI[x.sonuc]}, ${setYazisi(x)}, ${rakip(x)}`).join('; ')}, ${yer}`}
      style={{ width: genislik, height: genislik * GORSEL_ORANI[boyut], overflow: 'hidden', backgroundColor: renk.kart }}>
      {/* Lime alan, şeridin yuvarlak köşelerinin arkasında da görünür. */}
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: (ust + serit / 2) * k, backgroundColor: renk.lime }} />
      <View style={{ height: ust * k, paddingHorizontal: KENAR * k, paddingBottom: 14 * k, justifyContent: 'flex-end' }}>
        <View style={[{ position: 'absolute', top: o.bosluk * k }, tek ? { left: KENAR * k } : { right: KENAR * k }]}><Logo genislik={o.logo * k} /></View>
        {ustu}
      </View>
      <View style={{ height: serit * k, borderRadius: 26 * k, paddingHorizontal: KENAR * k, justifyContent: 'center', backgroundColor: renk.murekkep }}>
        <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[y(baslik, yazi.orta, 1.15), { color: '#FFFFFF', letterSpacing: -baslik * 0.03 * k, marginBottom: 5 * k }]}>{tek ? SONUC_YAZISI[m.sonuc] : `${maclar.length} maç${galibiyet > 0 ? `, ${galibiyet} galibiyet` : ''}`}</Text>
        <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[y(16, yazi.orta), { color: '#FFFFFF' }]}>{yer}</Text>
        <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[y(14), { color: '#C9C9D0' }]}>{alt}</Text>
      </View>
      <View style={{ paddingHorizontal: KENAR * k, paddingTop: (tek ? 16 : 8) * k }}>{alti}</View>
    </View>
  );
}
