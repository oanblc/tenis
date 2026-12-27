import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { Grup, Liste, gruplanir, useGrupta } from './grup';
import { Cizim, SimgeKutu, type SimgeAdi } from './simge';
import { renk, yazi } from './tema';

export function Bolum({ ad, not, children }: { ad: string; not?: string; children: ReactNode }) {
  return (
    <View style={s.bolum}>
      <Text accessibilityRole="header" style={s.bolumAd}>{ad}</Text>
      {not && <Text style={[s.not, { paddingHorizontal: 4 }]}>{not}</Text>}
      <View style={{ marginTop: 8 }}><Liste>{children}</Liste></View>
    </View>
  );
}

type Secenek<T> = { deger: T; ad: string; not?: string };

/** Kısa seçenekler için yan yana düğmeler; birden fazla seçim için secili dizisi uzar. */
export function Cipler<T extends string | number>({ secenekler, secili, sec, esit = false, ikili = false }: { secenekler: Secenek<T>[]; secili: T[]; sec: (deger: T) => void; /** Tek satırda eşit genişlikte. */ esit?: boolean; /** Her satırda eşit genişlikte iki seçenek; büyük yazıda serbest dizilir. */ ikili?: boolean }) {
  const { fontScale } = useWindowDimensions();
  const cift = ikili && fontScale <= 1.1;
  return (
    <View style={[s.cipler, esit && { flexWrap: 'nowrap', gap: 5 }]}>
      {secenekler.map(({ deger, ad }) => {
        const on = secili.includes(deger);
        return (
          <Pressable key={deger} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => sec(deger)} style={({ pressed }) => [s.cip, esit && s.cipEsit, cift && s.cipCift, on && { backgroundColor: renk.murekkep }, pressed && { opacity: 0.75 }]}>
            <Text {...(esit && { maxFontSizeMultiplier: 1.2, numberOfLines: 1, adjustsFontSizeToFit: true })} style={[s.cipYazi, esit && { fontSize: 14 }, on && { color: '#FFFFFF' }]}>{ad}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Aynı sayfanın bölümleri arasında geçiş. */
export function Bolumler<T extends string>({ secenekler, secili, sec }: { secenekler: Secenek<T>[]; secili: T; sec: (deger: T) => void }) {
  return (
    <View style={s.bolumler}>
      {secenekler.map(({ deger, ad }) => (
        <Pressable key={deger} accessibilityRole="button" accessibilityState={{ selected: deger === secili }} onPress={() => sec(deger)} style={({ pressed }) => [s.bolumDugme, deger === secili && { backgroundColor: renk.murekkep }, pressed && { opacity: 0.75 }]}>
          <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2} style={[s.bolumYazi, deger === secili && { color: '#FFFFFF' }]}>{ad}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** Açıklama gerektiren tek seçimlik liste. */
export function SecimListesi<T extends string | number>({ secenekler, secili, sec }: { secenekler: Secenek<T>[]; secili: T; sec: (deger: T) => void }) {
  return (
    <Grup>
      {secenekler.map(({ deger, ad, not }) => {
        const on = deger === secili;
        return (
          <Pressable key={deger} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={not ? `${ad}, ${not}` : ad} onPress={() => sec(deger)} style={({ pressed }) => [s.satir, s.grupta, pressed && { opacity: 0.75 }]}>
            <View style={{ flex: 1 }}>
              <Text style={s.satirAd}>{ad}</Text>
              {not && <Text style={s.not}>{not}</Text>}
            </View>
            <View style={[s.halka, on && s.halkaSecili]}>{on && <View style={s.nokta} />}</View>
          </Pressable>
        );
      })}
    </Grup>
  );
}

export const OnayKutusu = gruplanir(function OnayKutusu({ ad, not, secili, degis }: { ad: string; not?: string; secili: boolean; degis: (secili: boolean) => void }) {
  const grupta = useGrupta();
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: secili }} accessibilityLabel={not ? `${ad}, ${not}` : ad} onPress={() => degis(!secili)} style={({ pressed }) => [s.satir, grupta && s.grupta, pressed && { opacity: 0.75 }]}>
      <View style={{ flex: 1 }}>
        <Text style={s.satirAd}>{ad}</Text>
        {not && <Text style={s.not}>{not}</Text>}
      </View>
      <View style={[s.halka, secili && s.halkaSecili, { borderRadius: 7 }]}>{secili && <View style={[s.nokta, { borderRadius: 3 }]} />}</View>
    </Pressable>
  );
});

/** Hemen uygulanan açık veya kapalı tercihi. */
export const AcKapa = gruplanir(function AcKapa({ ad, not, acik, degis }: { ad: string; not?: string; acik: boolean; degis: (acik: boolean) => void }) {
  const grupta = useGrupta();
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: acik }} accessibilityLabel={[ad, not].filter(Boolean).join(', ')} onPress={() => degis(!acik)} style={({ pressed }) => [s.satir, grupta && s.grupta, pressed && { opacity: 0.75 }]}>
      <View style={{ flex: 1 }}>
        <Text style={s.satirAd}>{ad}</Text>
        {not && <Text style={s.not}>{not}</Text>}
      </View>
      <View style={[s.anahtar, acik && { backgroundColor: renk.lime, alignItems: 'flex-end' }]}><View style={s.anahtarUcu} /></View>
    </Pressable>
  );
});

function Ayarla({ etiket: ad, degerler, deger, yaz, degis }: { etiket: string; degerler: number[]; deger: number; yaz: (n: number) => string; degis: (n: number) => void }) {
  const onceki = degerler.filter((n) => n < deger).at(-1);
  const sonraki = degerler.find((n) => n > deger);
  const dugme = (isaret: string, etiket: string, hedef?: number) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${ad}, ${etiket}`}
      accessibilityState={{ disabled: hedef === undefined }}
      disabled={hedef === undefined}
      onPress={() => hedef !== undefined && degis(hedef)}
      style={({ pressed }) => [s.isaret, (pressed || hedef === undefined) && { opacity: 0.4 }]}>
      <Text style={s.isaretYazi} maxFontSizeMultiplier={1.2}>{isaret}</Text>
    </Pressable>
  );
  return (
    <View style={s.sayac}>
      {dugme('−', 'azalt', onceki)}
      <Text accessibilityLabel={`${ad}: ${yaz(deger)}`} style={s.deger} maxFontSizeMultiplier={1.2}>{yaz(deger)}</Text>
      {dugme('+', 'artır', sonraki)}
    </View>
  );
}

/** Belirli değerler arasında artı ve eksi ile gezer. */
export const Sayac = gruplanir(function Sayac({ ad, not, degerler, deger, yaz, degis }: { ad: string; not?: string; degerler: number[]; deger: number; yaz: (n: number) => string; degis: (n: number) => void }) {
  const grupta = useGrupta();
  // Uzun açıklama düğmelerin yanında dar bir sütuna sıkışmaz, alt satıra geçer.
  const { fontScale } = useWindowDimensions();
  const uzun = (not?.length ?? 0) > (fontScale > 1.2 ? 0 : 32);
  return (
    <View style={[s.satir, s.sayacSatir, grupta && s.grupta]}>
      <View style={s.sayacUst}>
        <View style={{ flex: 1 }}>
          <Text style={s.satirAd}>{ad}</Text>
          {not && !uzun && <Text style={s.not}>{not}</Text>}
        </View>
        <Ayarla etiket={ad} degerler={degerler} deger={deger} yaz={yaz} degis={degis} />
      </View>
      {uzun && <Text style={s.not}>{not}</Text>}
    </View>
  );
});

export function KaldirDugmesi({ ad, bas, icte = false }: { ad: string; bas: () => void; /** Beyaz kartın içinde. */ icte?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={ad} onPress={bas} hitSlop={4} style={({ pressed }) => [s.isaret, !icte && { backgroundColor: renk.kart }, pressed && { opacity: 0.5 }]}>
      <Text style={s.isaretYazi} maxFontSizeMultiplier={1.2}>×</Text>
    </Pressable>
  );
}

/** Adın baş harfleri. */
export function Avatar({ ad, boy = 40, zemin = renk.zemin }: { ad: string; boy?: number; zemin?: string }) {
  const kelimeler = ad.split(',')[0].trim().split(/\s+/);
  const harfler = [kelimeler[0], kelimeler.length > 1 ? kelimeler.at(-1) : ''].map((k) => k?.[0] ?? '').join('').toLocaleUpperCase('tr');
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ width: boy, height: boy, borderRadius: boy / 2, backgroundColor: zemin, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: yazi.orta, fontSize: boy * 0.36, color: renk.murekkep }} allowFontScaling={false}>{harfler}</Text>
    </View>
  );
}

type SatirOzelligi = {
  ad: string; not?: string; deger?: string; zemin?: string; bas: () => void;
  /** Satırın solunda simge, kişinin baş harfleri veya büyük tarih/saat yer alır. */
  simge?: SimgeAdi; kisi?: boolean; sol?: { buyuk: string; kucuk?: string };
  /** Başlığın sağındaki durum bilgisi. */
  etiket?: { ad: string; zemin?: string };
};

/** Başka ekrana götüren ya da bir kaydı özetleyen satır. */
export const SatirDugme = gruplanir(function SatirDugme({ ad, not, deger, zemin: istenen, bas, simge, kisi, sol, etiket }: SatirOzelligi) {
  const grupta = useGrupta();
  // Birden çok satırlı kartta renk yalnızca simgede kalır; dolu satırlar listeyi bölmesin.
  const isaret = grupta === 'cok' ? istenen : undefined;
  const zemin = isaret ? undefined : istenen;
  const ic = isaret ?? (zemin ? renk.kart : renk.zemin);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={[sol && [sol.kucuk, sol.buyuk].filter(Boolean).join(' '), ad, not, deger, etiket?.ad].filter(Boolean).join(', ')} onPress={bas} style={({ pressed }) => [s.satir, grupta && s.grupta, (simge || kisi) && { paddingLeft: 12 }, zemin ? { backgroundColor: zemin } : null, pressed && { opacity: 0.75 }]}>
      {simge && <SimgeKutu ad={simge} boy={40} zemin={ic} />}
      {kisi && <Avatar ad={ad} zemin={ic} />}
      {sol && (
        <View style={s.sol}>
          <Text style={s.solBuyuk} maxFontSizeMultiplier={1} numberOfLines={1}>{sol.buyuk}</Text>
          {sol.kucuk && <Text style={[s.solKucuk, zemin ? { color: renk.murekkep } : null]} maxFontSizeMultiplier={1.2} numberOfLines={1} adjustsFontSizeToFit>{sol.kucuk}</Text>}
        </View>
      )}
      <View style={{ flex: 1 }}>
        <View style={s.adSatiri}>
          <Text style={[s.satirAd, { flexShrink: 1 }]}>{ad}</Text>
          {isaret && !simge && !kisi && !etiket && <View style={[s.isaretNokta, { backgroundColor: isaret }]} />}
          {etiket && <Text style={[s.etiket, { backgroundColor: etiket.zemin ?? (zemin ? renk.kart : renk.zemin) }]} maxFontSizeMultiplier={1.3}>{etiket.ad}</Text>}
        </View>
        {not && <Text style={[s.not, zemin ? { color: renk.murekkep } : null]}>{not}</Text>}
      </View>
      {deger ? <Text style={s.satirAd}>{deger}</Text> : !etiket && <Cizim ad="sag" boy={18} renk={zemin ? renk.murekkep : '#8A8A94'} kalin={2} />}
    </Pressable>
  );
});

/** Kişiyi ya da kaydı gösterir; istenirse yanında kaldırma düğmesi bulunur. */
export const KayitSatiri = gruplanir(function KayitSatiri({ ad, not, simge, kaldir }: { ad: string; not?: string; /** Verilmezse kişinin baş harfleri gösterilir. */ simge?: SimgeAdi; kaldir?: { ad: string; bas: () => void } }) {
  const grupta = useGrupta();
  return (
    <View style={[s.satir, grupta && s.grupta, { paddingLeft: 12 }]}>
      {simge ? <SimgeKutu ad={simge} boy={40} /> : <Avatar ad={ad} />}
      <View style={{ flex: 1 }}>
        <Text style={s.satirAd}>{ad}</Text>
        {not && <Text style={s.not}>{not}</Text>}
      </View>
      {kaldir && <KaldirDugmesi icte ad={kaldir.ad} bas={kaldir.bas} />}
    </View>
  );
});

/** Kısa iki alanı tek satırda gösterir; yazı büyütüldüğünde alanlar alt alta geçer. */
export const Yanyana = gruplanir(function Yanyana({ children }: { children: [ReactNode, ReactNode] }) {
  const { fontScale } = useWindowDimensions();
  const dikey = fontScale > 1.3;
  return (
    <View style={{ flexDirection: dikey ? 'column' : 'row' }}>
      <View style={dikey ? null : { flex: 1 }}>{children[0]}</View>
      <View style={dikey ? { borderTopWidth: 1, borderTopColor: renk.cizgi } : { flex: 1, borderLeftWidth: 1, borderLeftColor: renk.cizgi }}>{children[1]}</View>
    </View>
  );
});

/** Aynı kaydın başlangıç ve bitiş saatini tek kartta değiştirir. */
export function AralikKarti({ ad, uclar }: { ad: string; uclar: { ad: string; degerler: number[]; deger: number; yaz: (n: number) => string; degis: (n: number) => void }[] }) {
  return (
    <View style={s.aralik}>
      <Text style={[s.satirAd, { paddingHorizontal: 10 }]}>{ad}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {uclar.map((u) => (
          <View key={u.ad} style={s.uc}>
            <Ayarla {...u} etiket={`${ad}, ${u.ad}`} />
          </View>
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  bolumler: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 28, backgroundColor: renk.kart },
  bolumDugme: { flex: 1, paddingHorizontal: 6, minHeight: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  bolumYazi: { fontFamily: yazi.orta, fontSize: 16, color: renk.murekkep },
  bolum: { marginBottom: 24 },
  bolumAd: { paddingHorizontal: 4, fontFamily: yazi.orta, fontSize: 16, lineHeight: 21, color: renk.soluk },
  not: { marginTop: 1, fontFamily: yazi.normal, fontSize: 14, lineHeight: 19, color: renk.soluk },
  cipler: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cip: { minHeight: 48, borderRadius: 24, paddingHorizontal: 18, paddingVertical: 8, justifyContent: 'center', backgroundColor: renk.kart },
  cipEsit: { flex: 1, alignItems: 'center', paddingHorizontal: 3 },
  cipCift: { flexGrow: 1, flexBasis: '45%', alignItems: 'center', paddingHorizontal: 4 },
  cipYazi: { fontFamily: yazi.orta, fontSize: 16, color: renk.murekkep },
  grupta: { borderRadius: 0, backgroundColor: 'transparent' },
  halkaSecili: { backgroundColor: renk.lime },
  adSatiri: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 8 },
  isaretNokta: { width: 14, height: 14, borderRadius: 7 },
  etiket: { overflow: 'hidden', borderRadius: 12, paddingHorizontal: 9, paddingVertical: 3, fontFamily: yazi.orta, fontSize: 13, lineHeight: 18, color: renk.murekkep },
  satir: { minHeight: 60, borderRadius: 24, paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: renk.kart },
  satirAd: { fontFamily: yazi.orta, fontSize: 16, lineHeight: 22, color: renk.murekkep },
  halka: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: renk.murekkep, alignItems: 'center', justifyContent: 'center' },
  nokta: { width: 12, height: 12, borderRadius: 6, backgroundColor: renk.murekkep },
  anahtar: { width: 56, height: 32, borderRadius: 16, padding: 4, backgroundColor: renk.pasif },
  anahtarUcu: { width: 24, height: 24, borderRadius: 12, backgroundColor: renk.murekkep },
  sayac: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sayacSatir: { flexDirection: 'column', alignItems: 'stretch', gap: 2 },
  sayacUst: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  aralik: { borderRadius: 26, padding: 8, paddingTop: 14, gap: 10, backgroundColor: renk.kart },
  uc: { flex: 1, minWidth: 148, borderRadius: 24, backgroundColor: renk.zemin },
  sol: { width: 72, alignItems: 'flex-start' },
  solBuyuk: { fontFamily: yazi.ince, fontSize: 28, lineHeight: 33, letterSpacing: -1, color: renk.murekkep, fontVariant: ['tabular-nums'] },
  solKucuk: { fontFamily: yazi.normal, fontSize: 14, lineHeight: 19, color: renk.soluk },
  isaret: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.zemin },
  isaretYazi: { fontFamily: yazi.normal, fontSize: 22, lineHeight: 26, color: renk.murekkep },
  deger: { minWidth: 58, textAlign: 'center', fontFamily: yazi.orta, fontSize: 16, color: renk.murekkep, fontVariant: ['tabular-nums'] },
});
