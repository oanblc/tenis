import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { Cizim, SimgeKutu } from '@/tasarim/simge';
import { renk, yazi } from '@/tasarim/tema';

import { gel, patla, zipla } from './hareket';

/** Sahneler bu ölçüde çizilir, ekrana göre büyütülüp küçültülür. */
export const SAHNE = { en: 390, boy: 380 };
type Ozellik = { /** Sayfa ekrandayken oynar. */ aktif: boolean; /** Hareketi azalt açıksa son hâli gösterilir. */ sade: boolean };

/** Sahne bir kez oynar ve son hâlinde kalır; sayfaya dönüldüğünde yeniden başlar. */
function useSahne({ aktif, sade }: Ozellik, sureMs: number) {
  const [t] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (sade) return t.setValue(1);
    if (!aktif) return;
    t.setValue(0);
    const h = Animated.timing(t, { toValue: 1, duration: sureMs, delay: 250, easing: Easing.linear, useNativeDriver: true });
    h.start();
    return () => h.stop();
  }, [aktif, sade, sureMs, t]);
  return t;
}

function useDongu({ aktif, sade }: Ozellik, sureMs: number) {
  const [t] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!aktif || sade) return;
    t.setValue(0);
    const h = Animated.loop(Animated.timing(t, { toValue: 1, duration: sureMs, easing: Easing.linear, useNativeDriver: true }));
    h.start();
    return () => h.stop();
  }, [aktif, sade, sureMs, t]);
  return t;
}

const Yazi = ({ children, boy = 15, r = renk.murekkep, f = yazi.orta, stil }: { children: ReactNode; boy?: number; r?: string; f?: string; stil?: object }) => (
  <Text allowFontScaling={false} numberOfLines={1} style={[{ fontFamily: f, fontSize: boy, lineHeight: Math.round(boy * 1.3), color: r }, stil]}>{children}</Text>
);

function Top({ boy }: { boy: number }) {
  return (
    <Svg width={boy} height={boy} viewBox="0 0 84 84">
      <Circle cx={42} cy={42} r={42} fill="#FFFFFF" />
      <Path d="M12 13c22 12 26 40 10 66M72 71c-22-12-26-40-10-66" fill="none" stroke={renk.murekkep} strokeWidth={4} strokeLinecap="round" />
    </Svg>
  );
}

function Rozet({ ad, olcek, stil }: { ad: string; olcek: Animated.AnimatedInterpolation<number>; stil: StyleProp<ViewStyle> }) {
  return (
    <Animated.View style={[s.rozet, stil, { opacity: olcek, transform: [{ scale: olcek }] }]}>
      <Cizim ad="onay" boy={16} kalin={2.4} />
      <Yazi boy={14}>{ad}</Yazi>
    </Animated.View>
  );
}

const SAATLER = ['18:00', '19:00', '20:00', '21:00'];
/** Saatler seçilir, ardından onaylı rezervasyon gelir. */
export function RezervasyonSahnesi(o: Ozellik) {
  const t = useSahne(o, 3600);
  const top = useDongu(o, 1100);
  const parmak = t.interpolate({ inputRange: [0, 0.12, 0.2, 0.3, 0.38, 1], outputRange: [60, 60, 0, 0, 68, 68] });
  return (
    <>
      <Animated.View style={[s.yer, { left: 72, top: 0, transform: [{ translateY: zipla(top, 44) }] }]}><Top boy={62} /></Animated.View>
      <Animated.View style={[s.kart, { top: 60, opacity: gel(t, 0, 0.1), transform: [{ translateY: gel(t, 0, 0.14, 40, 0) }] }]}>
        <View style={s.satir}>
          <View><Yazi boy={20}>Kort 2</Yazi><Yazi boy={14} f={yazi.normal} r={renk.soluk}>Toprak, açık hava</Yazi></View>
          <SimgeKutu ad="kort" boy={42} />
        </View>
        <View style={[s.satir, { gap: 8, marginTop: 14 }]}>
          {SAATLER.map((x, i) => (
            <View key={x} style={s.saat}>
              {(i === 1 || i === 2) && <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: 22, backgroundColor: renk.lime, opacity: gel(t, i === 1 ? 0.22 : 0.39, i === 1 ? 0.27 : 0.44) }]} />}
              <Yazi>{x}</Yazi>
            </View>
          ))}
          <Animated.View style={[s.parmak, { opacity: t.interpolate({ inputRange: [0, 0.1, 0.16, 0.46, 0.52, 1], outputRange: [0, 0, 1, 1, 0, 0] }), transform: [{ translateX: parmak }, { translateY: t.interpolate({ inputRange: [0, 0.12, 0.2, 1], outputRange: [50, 50, 0, 0] }) }, { scale: t.interpolate({ inputRange: [0, 0.2, 0.23, 0.27, 0.38, 0.41, 0.45, 1], outputRange: [1, 1, 0.72, 1, 1, 0.72, 1, 1] }) }] }]} />
        </View>
      </Animated.View>
      <Animated.View style={[s.kart, s.koyu, { top: 226, opacity: gel(t, 0.52, 0.62), transform: [{ translateY: gel(t, 0.52, 0.7, 70, 0) }] }]}>
        <Yazi boy={14} f={yazi.normal} r="#C9C9D0">Kort 2, 2 saat</Yazi>
        <Yazi boy={44} f={yazi.ince} r="#FFFFFF" stil={{ letterSpacing: -1.6, marginTop: 4 }}>19:00 - 21:00</Yazi>
        <Rozet ad="Onaylandı" olcek={patla(t, 0.74, 0.86)} stil={{ right: 16, top: -17 }} />
      </Animated.View>
    </>
  );
}

function Oyuncu({ ad, kisaltma, zemin }: { ad: string; kisaltma: string; zemin: string }) {
  return (
    <>
      <View style={[s.avatar, { backgroundColor: zemin }]}><Yazi boy={20}>{kisaltma}</Yazi></View>
      <Yazi boy={18} stil={{ marginTop: 10 }}>{ad}</Yazi>
      <Yazi boy={14} f={yazi.normal} r={renk.soluk}>Orta seviye</Yazi>
    </>
  );
}

/** Teniste puanlar 15, 30 ve 40 olarak ilerler; her adım bir öncekinin yerini alır. */
function Puan({ t, adimlar }: { t: Animated.Value; adimlar: [an: number, puan: string][] }) {
  return (
    <View style={s.puan}>
      {adimlar.map(([an, puan], i) => {
        const sonraki = adimlar[i + 1]?.[0];
        const gelen = i === 0 ? 1 : gel(t, an, an + 0.05);
        return (
          <Animated.View key={puan} style={[StyleSheet.absoluteFill, s.orta, { opacity: sonraki ? Animated.multiply(gelen, gel(t, sonraki, sonraki + 0.04, 1, 0)) : gelen }]}>
            <Yazi boy={20}>{puan}</Yazi>
          </Animated.View>
        );
      })}
    </View>
  );
}

/** İki oyuncu eşleşir, top gidip gelir ve skor ilerler. */
export function RakipSahnesi(o: Ozellik) {
  const t = useSahne(o, 4600);
  const top = useDongu(o, 2200);
  const satir = (ad: string, setler: string[], adimlar: [number, string][]) => (
    <View style={[s.satir, { height: 44 }]}>
      <Yazi boy={17} r="#FFFFFF" stil={{ flex: 1 }}>{ad}</Yazi>
      {setler.map((x, i) => <Yazi key={i} boy={26} f={yazi.ince} r="#FFFFFF" stil={{ width: 38, textAlign: 'center' }}>{x}</Yazi>)}
      <Puan t={t} adimlar={adimlar} />
    </View>
  );
  return (
    <>
      <Animated.View style={[s.oyuncu, { left: 45, opacity: gel(t, 0, 0.08), transform: [{ translateX: gel(t, 0, 0.14, -120, 0) }] }]}><Oyuncu ad="Ayşe" kisaltma="AY" zemin={renk.lime} /></Animated.View>
      <Animated.View style={[s.oyuncu, { left: 201, opacity: gel(t, 0.04, 0.12), transform: [{ translateX: gel(t, 0.04, 0.18, 120, 0) }] }]}><Oyuncu ad="Mert" kisaltma="MC" zemin={renk.ders} /></Animated.View>
      <Animated.View style={[s.yer, { left: 101, top: 22, opacity: gel(t, 0.16, 0.22), transform: [{ translateX: top.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 156, 0] }) }, { translateY: Animated.add(zipla(top, 46, 0, 0.5), zipla(top, 46, 0.5, 1)) }] }]}><Top boy={32} /></Animated.View>
      <Rozet ad="Teklif kabul edildi" olcek={patla(t, 0.26, 0.35)} stil={{ alignSelf: 'center', top: 196 }} />
      <Animated.View style={[s.kart, s.koyu, { top: 246, paddingVertical: 14, opacity: gel(t, 0.4, 0.47), transform: [{ translateY: gel(t, 0.4, 0.52, 60, 0) }] }]}>
        {satir('Ayşe', ['6', '3'], [[0, '0'], [0.58, '15'], [0.76, '30'], [0.86, '40']])}
        {satir('Mert', ['4', '2'], [[0, '0'], [0.67, '15']])}
      </Animated.View>
    </>
  );
}

const ANILAR = [
  { an: 0.42, foto: require('../../../assets/tanitim/toprak.jpg'), sol: 45, ust: 216, aci: '-7deg', video: false },
  { an: 0.58, foto: require('../../../assets/tanitim/sert.jpg'), sol: 145, ust: 204, aci: '2deg', video: true },
  { an: 0.74, foto: require('../../../assets/tanitim/cim.jpg'), sol: 245, ust: 216, aci: '8deg', video: false },
] as const;
/** Rezervasyonsuz bir maçın skoru ilerler, kameranın her çekimi maçın anılarına eklenir. */
export function MacAnilariSahnesi(o: Ozellik) {
  const t = useSahne(o, 4600);
  const satir = (ad: string, oyun: string, adimlar: [number, string][]) => (
    <View style={[s.satir, { height: 42 }]}>
      <Yazi boy={17} r="#FFFFFF" stil={{ flex: 1 }}>{ad}</Yazi>
      <Yazi boy={26} f={yazi.ince} r="#FFFFFF" stil={{ width: 38, textAlign: 'center' }}>{oyun}</Yazi>
      <Puan t={t} adimlar={adimlar} />
    </View>
  );
  const basis = [0, ...ANILAR.flatMap(({ an }) => [an - 0.06, an - 0.03, an]), 1];
  return (
    <>
      <Animated.View style={[s.kart, s.koyu, { top: 0, height: 162, paddingVertical: 12, opacity: gel(t, 0, 0.1), transform: [{ translateY: gel(t, 0, 0.14, 40, 0) }] }]}>
        <View style={[s.satir, { marginBottom: 2 }]}>
          <Yazi r="#FFFFFF">Mahalle kortu</Yazi>
          <Yazi boy={14} f={yazi.normal} r="#C9C9D0">Rezervasyonsuz maç</Yazi>
        </View>
        {satir('Ayşe', '4', [[0, '15'], [0.2, '30'], [0.5, '40']])}
        {satir('Mert', '3', [[0, '0'], [0.34, '15'], [0.66, '30']])}
      </Animated.View>
      {ANILAR.map(({ an, foto, sol, ust, aci, video }) => (
        <Animated.View key={an} style={[s.ani, { left: sol, top: ust, opacity: gel(t, an, an + 0.04), transform: [{ translateX: gel(t, an, an + 0.12, 145 - sol, 0) }, { translateY: gel(t, an, an + 0.12, -50, 0) }, { rotate: aci }, { scale: patla(t, an, an + 0.12) }] }]}>
          <View style={s.aniResmi}>
            <Image source={foto} fadeDuration={0} style={{ width: '100%', height: '100%' }} />
            {video && <View style={{ position: 'absolute', left: 6, bottom: 6 }}><SimgeKutu ad="oynat" boy={28} zemin={renk.kart} /></View>}
          </View>
        </Animated.View>
      ))}
      <Animated.View style={[s.kamera, { opacity: gel(t, 0.14, 0.2), transform: [{ scale: Animated.multiply(patla(t, 0.14, 0.26), t.interpolate({ inputRange: basis, outputRange: [1, ...ANILAR.flatMap(() => [1, 0.8, 1]), 1] })) }] }]}>
        <Cizim ad="kamera" boy={30} />
      </Animated.View>
      <Rozet ad="Maç anılarına eklendi" olcek={patla(t, 0.88, 0.97)} stil={{ alignSelf: 'center', top: 342 }} />
    </>
  );
}

const Kutu = ({ ad, x, y, stil }: { ad: string; x: number; y: number; stil?: object }) => (
  <Animated.View style={[s.kutu, { left: x, top: y }, stil]}><Yazi boy={14}>{ad}</Yazi></Animated.View>
);

/** Ders hakları işlenir, turnuva tablosu tamamlanır. */
export function DersTurnuvaSahnesi(o: Ozellik) {
  const t = useSahne(o, 4000);
  const cizgi = (bas: number, d: string) => (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: gel(t, bas, bas + 0.06) }]}>
      <Svg width={300} height={168}><Path d={d} fill="none" stroke={renk.murekkep} strokeWidth={2} strokeLinejoin="round" /></Svg>
    </Animated.View>
  );
  const kazanan = (bas: number) => ({ backgroundColor: renk.turnuva, opacity: gel(t, bas, bas + 0.06), transform: [{ translateX: gel(t, bas, bas + 0.1, -22, 0) }] });
  return (
    <>
      <Animated.View style={[s.kart, { top: 24, opacity: gel(t, 0, 0.1), transform: [{ translateY: gel(t, 0, 0.14, 40, 0) }] }]}>
        <View style={s.satir}>
          <View><Yazi boy={20}>Ders paketi</Yazi><Yazi boy={14} f={yazi.normal} r={renk.soluk}>5 dersin 2 dersi tamamlandı</Yazi></View>
          <SimgeKutu ad="dersler" boy={42} zemin={renk.ders} />
        </View>
        <View style={[s.satir, { gap: 6, marginTop: 16 }]}>
          {[0, 1, 2, 3, 4].map((i) => (
            <View key={i} style={s.hak}>
              {i < 2 && <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: 6, backgroundColor: renk.murekkep, transform: [{ translateX: gel(t, 0.18 + i * 0.12, 0.28 + i * 0.12, -50, 0) }] }]} />}
            </View>
          ))}
        </View>
      </Animated.View>
      <Animated.View style={[s.kart, { top: 178, height: 168, padding: 0, opacity: gel(t, 0.1, 0.2), transform: [{ translateY: gel(t, 0.1, 0.26, 50, 0) }] }]}>
        {cizgi(0.46, 'M86 32h12v32h-12M98 48h12M86 104h12v32h-12M98 120h12')}
        {cizgi(0.68, 'M180 48h14v72h-14M194 84h16')}
        {['Ayşe', 'Can', 'Deniz', 'Mert'].map((ad, i) => <Kutu key={ad} ad={ad} x={16} y={[17, 49, 89, 121][i]} />)}
        <Kutu ad="Ayşe" x={110} y={33} stil={kazanan(0.5)} />
        <Kutu ad="Mert" x={110} y={105} stil={kazanan(0.56)} />
        <Animated.View style={[s.kupa, { opacity: gel(t, 0.74, 0.78), transform: [{ scale: patla(t, 0.74, 0.88) }] }]}><Cizim ad="kupa" boy={36} /></Animated.View>
      </Animated.View>
    </>
  );
}

const s = StyleSheet.create({
  yer: { position: 'absolute' },
  orta: { alignItems: 'center', justifyContent: 'center' },
  kart: { position: 'absolute', left: 45, width: 300, borderRadius: 28, padding: 18, backgroundColor: renk.kart },
  koyu: { backgroundColor: renk.murekkep },
  satir: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  saat: { width: 60, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.zemin, overflow: 'hidden' },
  parmak: { position: 'absolute', left: 80, top: 4, width: 36, height: 36, borderRadius: 18, borderWidth: 3, borderColor: renk.murekkep, backgroundColor: 'rgba(20,20,22,0.14)' },
  rozet: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 5, height: 34, paddingHorizontal: 13, borderRadius: 17, backgroundColor: renk.lime },
  oyuncu: { position: 'absolute', top: 40, width: 144, height: 172, borderRadius: 28, alignItems: 'center', paddingTop: 20, backgroundColor: renk.kart },
  avatar: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  puan: { width: 48, height: 36, marginLeft: 8, borderRadius: 12, backgroundColor: renk.lime },
  hak: { width: 48, height: 12, borderRadius: 6, overflow: 'hidden', backgroundColor: renk.pasif },
  kamera: { position: 'absolute', left: 161, top: 134, width: 68, height: 68, borderRadius: 34, borderWidth: 4, borderColor: renk.kart, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.lime },
  ani: { position: 'absolute', width: 100, height: 118, borderRadius: 20, padding: 6, backgroundColor: renk.kart },
  aniResmi: { flex: 1, borderRadius: 14, overflow: 'hidden' },
  kutu: { position: 'absolute', width: 70, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.zemin },
  kupa: { position: 'absolute', left: 212, top: 50, width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.lime },
});
