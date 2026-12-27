import { StyleSheet, Text, View } from 'react-native';

import { router } from 'expo-router';
import { Bolum, SatirDugme } from '@/tasarim/form';
import { gruplanir } from '@/tasarim/grup';
import { SimgeKutu } from '@/tasarim/simge';
import { renk, yazi } from '@/tasarim/tema';
import { gunParcala } from '@/tesis/saat';

import { RAKIP_GIZLI, SONUC_YAZISI, gunOzeti, gunlereAyir, macNotu, setYazisi, type PaylasilanMac } from './paylasim';

const Satir = gruplanir(function Satir({ m }: { m: PaylasilanMac }) {
  const kazandi = m.sonuc === 'galibiyet';
  const rakip = m.rakip ?? RAKIP_GIZLI;
  return (
    <View accessible accessibilityLabel={`${SONUC_YAZISI[m.sonuc]}, ${setYazisi(m)}, rakip: ${rakip}, ${macNotu(m)}`} style={s.satir}>
      <SimgeKutu ad={kazandi ? 'kupa' : 'top'} boy={40} zemin={kazandi ? renk.lime : renk.zemin} />
      <View style={{ flex: 1 }}>
        <Text style={s.ad}>{rakip}</Text>
        <Text style={s.not}>{macNotu(m)}</Text>
      </View>
      <View style={s.sag}>
        <Text style={[s.skor, m.setler.length > 1 && s.cokSet]} maxFontSizeMultiplier={1.2}>{setYazisi(m)}</Text>
        <Text style={s.not} maxFontSizeMultiplier={1.3}>{SONUC_YAZISI[m.sonuc]}</Text>
      </View>
    </View>
  );
});

/** Oyuncunun paylaştığı maçlar; aynı gün aynı tesiste veya aynı turnuvada oynananlar tek kartta. */
export function PaylasilanMaclar({ liste, gorsel = false }: { liste: PaylasilanMac[]; /** Kişinin kendi profilinde her kartın altında görsel düğmesi. */ gorsel?: boolean }) {
  return gunlereAyir(liste).map((g) => (
    <Bolum key={g.anahtar} ad={gunOzeti(g.maclar)} not={`${g.turnuva ?? gunParcala(g.gun).uzun}, ${g.tesisAd}`}>
      {g.maclar.map((m) => <Satir key={m.id} m={m} />)}
      {gorsel && <SatirDugme simge="gorsel" ad="Görsel olarak paylaş" bas={() => router.push({ pathname: '/sonuc-gorseli', params: { ids: g.maclar.map((m) => m.id).join(',') } })} />}
    </Bolum>
  ));
}

const s = StyleSheet.create({
  satir: { minHeight: 64, paddingLeft: 12, paddingRight: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12 },
  ad: { fontFamily: yazi.orta, fontSize: 16, lineHeight: 22, color: renk.murekkep },
  not: { marginTop: 1, fontFamily: yazi.normal, fontSize: 14, lineHeight: 19, color: renk.soluk },
  sag: { flexShrink: 0, maxWidth: '45%', alignItems: 'flex-end' },
  skor: { fontFamily: yazi.ince, fontSize: 28, lineHeight: 32, letterSpacing: -0.5, color: renk.murekkep, fontVariant: ['tabular-nums'] },
  cokSet: { fontFamily: yazi.normal, fontSize: 17, lineHeight: 23, letterSpacing: 0 },
});
