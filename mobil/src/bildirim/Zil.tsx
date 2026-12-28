import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { useOturum } from '@/giris/oturum';
import { gorunumler } from '@/giris/servis';
import { Cizim } from '@/tasarim/simge';
import { renk, yazi } from '@/tasarim/tema';
import { bildirimServisi, useVeri } from '@/tesis/veri';

import { hedefi } from './kurallar';

const YOKLAMA_MS = 15_000;

/** Açık görünümün bildirimleri; gönderim altyapısı kurulana kadar düzenli sorulur. */
export function useBildirimler() {
  const { kullanici, gorunum } = useOturum();
  const hedef = kullanici ? hedefi(kullanici, gorunum) : '';
  const sonuc = useVeri(`bildirim:${hedef}`, () => (hedef ? bildirimServisi.liste(hedef) : Promise.resolve([])));
  // Kişinin açık olmayan görünümlerindeki gelişmeler de zilde sayılır.
  const oteki = kullanici ? gorunumler(kullanici).filter((g) => g !== gorunum) : [];
  const digerleri = useVeri(`bildirim-diger:${hedef}:${oteki.join()}`, async () =>
    (await Promise.all(oteki.map(async (g) => ({ gorunum: g, adet: (await bildirimServisi.liste(hedefi(kullanici!, g))).filter((b) => !b.okundu).length })))).filter((d) => d.adet > 0));
  const tazele = useRef(() => {});
  tazele.current = () => { sonuc.tazele(); if (oteki.length > 0) digerleri.tazele(); };
  useEffect(() => {
    const sayac = setInterval(() => tazele.current(), YOKLAMA_MS);
    return () => clearInterval(sayac);
  }, []);
  return { hedef, ...sonuc, digerleri: digerleri.veri ?? [], okunmamis: sonuc.veri?.filter((b) => !b.okundu).length ?? 0 };
}

/** Ana sayfaların başlığındaki bildirim düğmesi. */
export function Zil() {
  const { okunmamis: kendi, digerleri } = useBildirimler();
  const okunmamis = digerleri.reduce((n, d) => n + d.adet, kendi);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={okunmamis > 0 ? `Bildirimler, ${okunmamis} okunmamış` : 'Bildirimler'}
      onPress={() => router.push('/bildirimler')}
      hitSlop={6}
      style={({ pressed }) => [s.zil, okunmamis > 0 && { backgroundColor: renk.lime }, pressed && { opacity: 0.75 }]}>
      <Cizim ad="zil" boy={22} />
      {okunmamis > 0 && <Text style={s.adet} maxFontSizeMultiplier={1.2}>{okunmamis > 99 ? '99+' : okunmamis}</Text>}
    </Pressable>
  );
}

const s = StyleSheet.create({
  zil: { height: 48, minWidth: 48, borderRadius: 24, paddingHorizontal: 13, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.kart },
  adet: { fontFamily: yazi.orta, fontSize: 16, color: renk.murekkep, fontVariant: ['tabular-nums'] },
});
