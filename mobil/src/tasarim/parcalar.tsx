import { type ComponentProps, type ComponentRef, type ReactNode, type Ref, type RefObject } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { gruplanir, useGrupta } from './grup';
import { ANDROID, useAltBosluk } from './guvenli';
import { useAlaniGoster, useKlavye } from './klavye';
import { Cizim, SimgeKutu, type SimgeAdi } from './simge';
import { renk, yazi } from './tema';

export function Ok({ geri = false, renk: r = renk.murekkep }: { geri?: boolean; renk?: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 20 20">
      <Path d={geri ? 'M16 10H4M9 5l-5 5 5 5' : 'M4 10h12M11 5l5 5-5 5'} fill="none" stroke={r} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** simge: ilerleten düğmelerde ok, kaydeden ve onaylayanlarda onay, yeni kayıt açanlarda artı. */
export function AnaDugme({ ad, bas, pasif = false, bekliyor = false, simge }: { ad: string; bas: () => void; pasif?: boolean; bekliyor?: boolean; simge?: 'onay' | 'arti' }) {
  const kapali = pasif || bekliyor;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={ad}
      accessibilityState={{ disabled: kapali, busy: bekliyor }}
      disabled={kapali}
      onPress={bas}
      style={({ pressed }) => [s.ana, pasif && s.anaPasif, pressed && s.basili]}>
      <Text maxFontSizeMultiplier={1.5} style={[s.anaYazi, pasif && { color: renk.soluk }]}>{ad}</Text>
      <View style={s.yuvarlak}>{bekliyor ? <ActivityIndicator color={renk.murekkep} /> : simge ? <Cizim ad={simge} boy={22} kalin={2} renk={pasif ? renk.soluk : renk.murekkep} /> : <Ok renk={pasif ? renk.soluk : renk.murekkep} />}</View>
    </Pressable>
  );
}

export function Ikincil({ ad, bas, simge, tehlikeli = false, tekSatir = false }: { ad: string; bas: () => void; simge?: SimgeAdi; /** Yan yana duran düğmeler aynı yükseklikte kalır. */ tekSatir?: boolean; /** İptal, silme ve çekilme gibi işlemler. */ tehlikeli?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={bas} style={({ pressed }) => [s.ikincil, pressed && { opacity: 0.75 }]}>
      {simge && <Cizim ad={simge} boy={20} renk={tehlikeli ? renk.hata : renk.murekkep} />}
      <Text maxFontSizeMultiplier={1.5} {...(tekSatir && { numberOfLines: 1, adjustsFontSizeToFit: true })} style={[s.ikincilYazi, tehlikeli && { color: renk.hata }]}>{ad}</Text>
    </Pressable>
  );
}

export const MetinAlani = gruplanir(function MetinAlani({ ad, ...giris }: { ad: string; ref?: Ref<ComponentRef<typeof TextInput>> } & ComponentProps<typeof TextInput>) {
  const grupta = useGrupta();
  return (
    <View style={[s.alan, grupta && { borderRadius: 0, backgroundColor: 'transparent' }]}>
      <Text style={s.alanAd}>{ad}</Text>
      <TextInput accessibilityLabel={ad} placeholderTextColor="#6F6F79" style={[s.alanGiris, giris.multiline && s.cokSatir]} {...giris} />
    </View>
  );
});

/** Kayan içeriğin sabit alana yumuşak geçişi. */
function Gecis({ yon }: { yon: 'ust' | 'alt' }) {
  const ust = yon === 'ust';
  return <View pointerEvents="none" style={[s.gecis, ust ? { top: 0, height: 12 } : { top: -20, height: 20 }, { experimental_backgroundImage: `linear-gradient(to ${ust ? 'bottom' : 'top'}, rgba(241,241,243,1), rgba(241,241,243,0))` }]} />;
}

type AdimOzelligi = { baslik: string; aciklama: string; geri?: () => void; children: ReactNode; alt?: ReactNode; /** Başlığın üstünde gösterilir. */ ust?: ReactNode; /** Başlığın solunda gösterilir; kişi sayfaları içindir. */ sol?: ReactNode; /** Başlığın sağında gösterilir. */ sag?: ReactNode; /** Sayfayı kaydırmak için; adimAdim.ts. */ kaydirici?: RefObject<ComponentRef<typeof ScrollView> | null> };

/** Konum ve tarih gibi kısa satırlar başlığın hemen altına yazılır; açıklama cümleleri içeriğin başında kalır. */
function ayir(aciklama: string): [kisa: string, uzun: string] {
  const satirlar = aciklama.split('\n');
  if (satirlar.length === 1) return aciklama.length <= 40 ? [aciklama, ''] : ['', aciklama];
  const ilkUzun = satirlar.findIndex((m) => m.length > 40 || m.endsWith('.'));
  const n = Math.min(ilkUzun < 0 ? satirlar.length : ilkUzun, 3);
  return [satirlar.slice(0, n).join('\n'), satirlar.slice(n).join('\n')];
}

/** Sayfaların ortak iskeleti: geri düğmesiyle aynı satırda başlık ve klavyenin üstünde duran düğme. */
export function Adim({ baslik, aciklama, geri, children, alt, ust, sol, sag, kaydirici }: AdimOzelligi) {
  const kenar = useSafeAreaInsets();
  const klavyeAcik = useKlavye() > 0;
  const altBosluk = useAltBosluk();
  // Klavye açıkken alttaki tuşları ve çizgiyi klavye kaplar.
  const dugmeAlti = klavyeAcik ? 12 : altBosluk;
  const { cerceve, cerceveOlaylari, kaydirma } = useAlaniGoster(klavyeAcik, kaydirici);
  // Android'de kayan içerik tuşların altından geçmesin; sekme sayfalarında bu alanı alt menü kaplar.
  const tuslar = ANDROID && !alt && geri && !klavyeAcik ? kenar.bottom : 0;
  const icerikAlti = ANDROID ? 24 : Math.max(kenar.bottom, 24);
  const yanYana = geri !== undefined || sol !== undefined;
  const [altYazi, metin] = yanYana ? ayir(aciklama) : ['', aciklama];
  const basliklar = (
    <View style={{ flex: 1 }}>
      <Text accessibilityRole="header" maxFontSizeMultiplier={yanYana ? 1.4 : 1.2} {...(sag && !geri ? { numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: 0.75 } : {})} style={[s.baslik, yanYana && s.yanBaslik]}>{baslik}</Text>
      {altYazi !== '' && <Text style={s.altYazi}>{altYazi}</Text>}
    </View>
  );
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, paddingTop: kenar.top, backgroundColor: renk.zemin }}>
      {geri && (
        <View style={s.cubuk}>
          <Pressable accessibilityRole="button" accessibilityLabel="Geri" onPress={geri} hitSlop={6} style={({ pressed }) => [s.geri, pressed && s.basili]}>
            <Ok geri />
          </Pressable>
          {basliklar}
          {sag}
        </View>
      )}
      <View ref={cerceve} collapsable={false} style={{ flex: 1, marginBottom: tuslar }} {...cerceveOlaylari}>
        <ScrollView {...kaydirma} keyboardShouldPersistTaps="handled" contentContainerStyle={[s.icerik, { paddingBottom: alt ? 28 : icerikAlti }]}>
          {ust}
          {!geri && <View style={s.baslikSatiri}>{sol}{basliklar}{sag}</View>}
          {metin ? <Text style={[s.aciklama, geri && { marginTop: 0 }]}>{metin}</Text> : !geri && <View style={{ height: 20 }} />}
          {children}
        </ScrollView>
        <Gecis yon="ust" />
      </View>
      {alt && (
        <View style={[s.alt, { paddingBottom: dugmeAlti }]}>
          <Gecis yon="alt" />
          {alt}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

/** Başlığın sağında, geri düğmesiyle aynı ölçüde simge düğmesi. */
export function BaslikDugmesi({ ad, simge, bas }: { /** Ekran okuyucuda okunur. */ ad: string; simge: SimgeAdi; bas: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={ad} onPress={bas} hitSlop={6} style={({ pressed }) => [s.geri, pressed && s.basili]}>
      <Cizim ad={simge} boy={22} />
    </Pressable>
  );
}

export function Hata({ metin }: { metin: string }) {
  if (!metin) return null;
  return <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={s.hata}>{metin}</Text>;
}

/** Yalnızca geliştirme sürümünde görünür. */
export function GelistirmeNotu({ metin }: { metin: string }) {
  return __DEV__ ? <Text style={s.not}>{metin}</Text> : null;
}

const s = StyleSheet.create({
  ana: { minHeight: 60, borderRadius: 30, paddingLeft: 24, paddingRight: 8, backgroundColor: renk.murekkep, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  anaPasif: { backgroundColor: renk.pasif },
  anaYazi: { flexShrink: 1, paddingVertical: 10, fontFamily: yazi.orta, fontSize: 17, color: '#FFFFFF' },
  yuvarlak: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  ikincil: { minHeight: 56, borderRadius: 28, paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.kart },
  ikincilYazi: { flexShrink: 1, textAlign: 'center', fontFamily: yazi.orta, fontSize: 17, color: renk.murekkep },
  alan: { paddingHorizontal: 20, paddingTop: 12, borderRadius: 24, backgroundColor: renk.kart },
  alanAd: { fontFamily: yazi.normal, fontSize: 14, color: renk.soluk },
  cokSatir: { paddingTop: 6, paddingBottom: 14, lineHeight: 25, textAlignVertical: 'top' },
  alanGiris: { minHeight: 46, paddingBottom: 6, fontFamily: yazi.orta, fontSize: 19, color: renk.murekkep },
  basili: { opacity: 0.75 },
  icerik: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 12 },
  cubuk: { minHeight: 60, paddingHorizontal: 20, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 12 },
  gecis: { position: 'absolute', left: 0, right: 0 },
  geri: { width: 44, height: 44, borderRadius: 22, backgroundColor: renk.kart, alignItems: 'center', justifyContent: 'center' },
  baslikSatiri: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  baslik: { fontFamily: yazi.orta, fontSize: 34, lineHeight: 39, letterSpacing: -1, color: renk.murekkep },
  yanBaslik: { fontSize: 22, lineHeight: 27, letterSpacing: -0.5 },
  altYazi: { marginTop: 1, fontFamily: yazi.normal, fontSize: 15, lineHeight: 20, color: renk.soluk },
  aciklama: { marginTop: 6, marginBottom: 20, fontFamily: yazi.normal, fontSize: 15, lineHeight: 21, color: renk.soluk },
  alt: { paddingHorizontal: 20, paddingTop: 8 },
  hata: { marginTop: 12, fontFamily: yazi.orta, fontSize: 15, lineHeight: 21, color: renk.hata },
  not: { marginTop: 20, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: '#B9B9C2', paddingHorizontal: 14, paddingVertical: 10, fontFamily: yazi.normal, fontSize: 13, lineHeight: 18, color: renk.soluk },
});

/** Veri beklerken, hata olunca ya da sonuç çıkmayınca gösterilen ortak kutu. */
export function Durum({ baslik, metin, dugme, bas, simge }: { baslik?: string; metin?: string; dugme?: string; bas?: () => void; simge?: SimgeAdi }) {
  if (!baslik) return <ActivityIndicator accessibilityLabel="Yükleniyor" color={renk.murekkep} style={{ minHeight: 160 }} />;
  const sorun = baslik.endsWith('yüklenemedi');
  return (
    <View style={d.kutu}>
      <View style={d.ust}>
        <SimgeKutu ad={simge ?? (sorun ? 'uyari' : 'bilgi')} zemin={sorun ? renk.bekleme : renk.zemin} />
        <View style={{ flex: 1 }}>
          <Text style={d.baslik} maxFontSizeMultiplier={1.4}>{baslik}</Text>
          {metin && <Text style={d.metin} maxFontSizeMultiplier={1.5}>{metin}</Text>}
        </View>
      </View>
      {dugme && (
        <Pressable accessibilityRole="button" onPress={bas} style={({ pressed }) => [d.dugme, pressed && s.basili]}>
          <Text style={d.dugmeYazi} maxFontSizeMultiplier={1.5}>{dugme}</Text>
        </Pressable>
      )}
    </View>
  );
}

const d = StyleSheet.create({
  kutu: { padding: 16, borderRadius: 24, backgroundColor: renk.kart },
  ust: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  baslik: { fontFamily: yazi.orta, fontSize: 17, lineHeight: 22, letterSpacing: -0.2, color: renk.murekkep },
  metin: { marginTop: 2, fontFamily: yazi.normal, fontSize: 15, lineHeight: 21, color: renk.soluk },
  dugme: { marginTop: 14, minHeight: 48, borderRadius: 24, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.murekkep },
  dugmeYazi: { paddingVertical: 8, textAlign: 'center', fontFamily: yazi.orta, fontSize: 16, color: '#FFFFFF' },
});
