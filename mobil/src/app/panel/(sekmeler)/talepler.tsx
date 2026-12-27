import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Zil } from '@/bildirim/Zil';
import { usePanel } from '@/panel/talepler';
import { bitisi, suresi, durumu, kalanSure } from '@/rezervasyon/kurallar';
import { Adim, Durum } from '@/tasarim/parcalar';
import { renk, yazi } from '@/tasarim/tema';
import { aralikYaz, gunAdi, saatYaz } from '@/tesis/saat';
import { useSimdi } from '@/tesis/veri';

export default function Talepler() {
  const simdi = useSimdi(1000);
  const { talepler, hata, yenile } = usePanel();
  const liste = talepler?.filter((r) => durumu(r, simdi) === 'bekliyor');

  return (
    <Adim baslik="Onay talepleri" sag={<Zil />} aciklama="Süresi içinde yanıtlanmayan talepler kapatılır ve saat yeniden kullanıma açılır.">
      {hata ? (
        <Durum baslik="Talepler yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : !liste ? (
        <Durum />
      ) : liste.length === 0 ? (
        <Durum simge="talepler" baslik="Bekleyen talep bulunmuyor" metin="Yeni rezervasyon talepleri bu bölümde listelenir." />
      ) : (
        <View style={{ gap: 12 }}>{liste.map((r) => (
          <Pressable
            key={r.id}
            accessibilityRole="button"
            accessibilityLabel={`${r.ad}, ${gunAdi(r.gun, simdi)} ${saatYaz(r.saat)}, ${suresi(r)} saat, ${r.kortAd}, onay bekliyor`}
            onPress={() => router.push({ pathname: '/panel/rezervasyon/[id]', params: { id: r.id } })}
            style={({ pressed }) => [s.kart, pressed && { opacity: 0.75 }]}>
            <View style={s.ust}>
              <Text style={s.saat} maxFontSizeMultiplier={1.3}>{saatYaz(r.saat)}</Text>
              <Text style={s.sure}>Kalan süre {kalanSure((r.sonYanit ?? 0) - simdi)}</Text>
            </View>
            <Text style={s.ad}>{r.ad}</Text>
            <Text style={s.yer}>{gunAdi(r.gun, simdi)} {aralikYaz(r.saat, bitisi(r))}, {r.kortAd}</Text>
          </Pressable>
        ))}</View>
      )}
    </Adim>
  );
}

const s = StyleSheet.create({
  kart: { padding: 18, borderRadius: 28, backgroundColor: renk.kart },
  ust: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  saat: { fontFamily: yazi.ince, fontSize: 44, lineHeight: 50, letterSpacing: -2, color: renk.murekkep },
  sure: { overflow: 'hidden', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: renk.bekleme, fontFamily: yazi.orta, fontSize: 14, color: renk.murekkep, fontVariant: ['tabular-nums'] },
  ad: { marginTop: 8, fontFamily: yazi.orta, fontSize: 17, color: renk.murekkep },
  yer: { marginTop: 2, fontFamily: yazi.normal, fontSize: 15, lineHeight: 21, color: renk.soluk },
});
