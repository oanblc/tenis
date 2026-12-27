import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { type Region } from 'react-native-maps';

import { ilMerkezi, uzaklikKm, type Nokta } from '@/konum/iller';
import { konumOku } from '@/konum/Konum';
import { ANDROID } from '@/tasarim/guvenli';
import { Cizim } from '@/tasarim/simge';
import { renk, yazi } from '@/tasarim/tema';

const YAKIN = 0.004;
/** Bundan uzak görünümde iğnenin gösterdiği yer doğrulanamayacak kadar kabadır. */
const EN_GENIS = 0.03;
const bolge = (n: Nokta, genislik: number): Region => ({ latitude: n.enlem, longitude: n.boylam, latitudeDelta: genislik, longitudeDelta: genislik });

/** Android adres aramasını yalnızca konum izniyle yapar. */
async function aramaIzni(): Promise<boolean> {
  if (!ANDROID) return true;
  const { granted, canAskAgain } = await Location.getForegroundPermissionsAsync();
  return granted || (canAskAgain && (await Location.requestForegroundPermissionsAsync()).granted);
}
async function adresAra(adres: string): Promise<Nokta | null> {
  const sure = new Promise<[]>((bitti) => setTimeout(() => bitti([]), 6_000));
  const [yer] = await Promise.race([Location.geocodeAsync(adres), sure]).catch(() => []);
  return yer ? { enlem: yer.latitude, boylam: yer.longitude } : null;
}

/**
 * Harita seçilen il ve ilçeye, ardından yazılan adrese kendiliğinden gider; iğne ortada sabit durur.
 * Yer, kişi doğrulayana kadar kaydedilmez. Doğrulanan harita kilitlenir ki sayfa kaydırılırken yer değişmesin.
 */
export function KonumHaritasi({ il, ilce, adres, nokta, degis }: { il: string | null; ilce: string; adres: string; nokta?: Nokta; degis: (n: Nokta | undefined) => void }) {
  const harita = useRef<MapView>(null);
  const merkez = il ? ilMerkezi(il) : null;
  const [ilk] = useState(() => (nokta ? bolge(nokta, YAKIN) : bolge(merkez ?? { enlem: 39, boylam: 35 }, merkez ? 0.5 : 12)));
  const [simdiki, setSimdiki] = useState(ilk);
  const [mesaj, setMesaj] = useState('');
  const [bekliyor, setBekliyor] = useState(false);
  const git = (n: Nokta, genislik = YAKIN) => {
    const b = bolge(n, genislik);
    setSimdiki(b);
    harita.current?.animateToRegion(b, 500);
  };

  const yazilan = adres.trim().length >= 5 ? adres.trim() : '';
  const anahtar = JSON.stringify([il, ilce, yazilan]);
  const aranan = useRef(nokta || !ilce ? anahtar : '');
  /** Yeni bir arama veya kişinin haritayı oynatması, süren aramanın sonucunu geçersiz kılar. */
  const tur = useRef(0);
  const iptal = () => {
    tur.current++;
    setBekliyor(false);
  };

  const adreseGit = async () => {
    if (!merkez) return;
    const benim = ++tur.current;
    const gecerli = () => benim === tur.current;
    setMesaj('');
    if (!ilce) return git(merkez, 0.5);
    setBekliyor(true);
    const izinli = await aramaIzni().catch(() => false);
    // Adres bulunamadığında bazı telefonlar başka bir ilin veya ülkenin yerini döndürür.
    const ara = async (metin: string) => {
      const n = izinli && gecerli() ? await adresAra(metin) : null;
      return n && uzaklikKm(n, merkez) < 250 ? n : null;
    };
    const tam = yazilan ? await ara(`${yazilan}, ${ilce}, ${il}`) : null;
    const cevre = tam ? null : ilce === 'Merkez' ? merkez : await ara(`${ilce}, ${il}`);
    if (!gecerli()) return;
    setBekliyor(false);
    git(tam ?? cevre ?? merkez, tam ? YAKIN : cevre ? 0.06 : 0.5);
    if (!izinli) setMesaj('Konum izni verilmediği için adres aranamadı. Haritayı kaydırarak yeri belirleyebilirsiniz.');
    else if (yazilan && !tam) setMesaj('Adres haritada bulunamadı. Haritayı kaydırarak yeri belirleyebilirsiniz.');
  };
  useEffect(() => {
    if (aranan.current === anahtar) return;
    const z = setTimeout(() => {
      aranan.current = anahtar;
      void adreseGit();
    }, 800);
    return () => clearTimeout(z);
  }, [anahtar]);
  useEffect(() => () => void tur.current++, []);

  const buradayim = async () => {
    const benim = ++tur.current;
    setMesaj('');
    setBekliyor(true);
    const sonuc = await konumOku(true);
    if (benim !== tur.current) return;
    setBekliyor(false);
    if (typeof sonuc === 'object') git(sonuc.nokta);
    else setMesaj(sonuc === 'izin' || sonuc === 'ayarlar' ? 'Konum izni verilmedi. Haritayı kaydırarak yeri belirleyebilirsiniz.' : 'Konumunuz belirlenemedi. Haritayı kaydırarak yeri belirleyebilirsiniz.');
  };

  const orta = { enlem: Number(simdiki.latitude.toFixed(5)), boylam: Number(simdiki.longitude.toFixed(5)) };
  const uzak = simdiki.latitudeDelta > EN_GENIS;
  const dugme = (ad: string, bas: () => void, koyu = false, pasif = false) => (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: pasif }} disabled={pasif} onPress={bas} style={({ pressed }) => [s.dugme, koyu && { backgroundColor: renk.murekkep }, (pressed || pasif) && { opacity: 0.6 }]}>
      <Text maxFontSizeMultiplier={1.4} numberOfLines={1} adjustsFontSizeToFit style={[s.dugmeYazi, koyu && { color: '#FFFFFF' }]}>{ad}</Text>
    </Pressable>
  );
  return (
    <View style={s.kart}>
      <View style={s.harita}>
        <MapView ref={harita} style={StyleSheet.absoluteFill} initialRegion={ilk} onRegionChangeComplete={setSimdiki} onPanDrag={() => bekliyor && iptal()} scrollEnabled={!nokta} zoomEnabled={!nokta} rotateEnabled={false} pitchEnabled={false} toolbarEnabled={false} accessibilityLabel="Harita. Tesisin yerini iğnenin altına getiriniz." />
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, s.orta]}>
          <View style={[s.igne, nokta && { backgroundColor: renk.murekkep }]}><Cizim ad={nokta ? 'onay' : 'konum'} boy={24} renk={nokta ? renk.lime : renk.murekkep} /></View>
          <View style={s.uc} />
        </View>
        {bekliyor && <View style={s.bekle}><ActivityIndicator accessibilityLabel="Yer aranıyor" color={renk.murekkep} /></View>}
      </View>
      <View style={s.alt}>
        <Text accessibilityLiveRegion="polite" style={s.metin}>{nokta ? 'Konum doğrulandı. Oyuncular size olan uzaklığını bu noktaya göre görür.' : mesaj || 'İğne tesisinizin üzerine gelene kadar haritayı kaydırınız, ardından konumu doğrulayınız.'}</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {nokta ? dugme('Konumu değiştir', () => degis(undefined)) : (
            <>
              {dugme('Tesisteyim', buradayim)}
              {uzak ? dugme('Yakınlaştır', () => { iptal(); git(orta, Math.max(YAKIN, simdiki.latitudeDelta / 4)); }) : dugme('Konumu doğrula', () => degis(orta), true, bekliyor)}
            </>
          )}
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  kart: { overflow: 'hidden', borderRadius: 24, backgroundColor: renk.kart },
  harita: { height: 280 },
  orta: { alignItems: 'center', justifyContent: 'center' },
  /* İğnenin ucu haritanın tam ortasına denk gelir. */
  igne: { marginTop: -58, width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.lime, borderWidth: 2, borderColor: renk.murekkep },
  uc: { width: 3, height: 12, backgroundColor: renk.murekkep },
  bekle: { position: 'absolute', right: 12, top: 12, width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.kart },
  alt: { padding: 16, gap: 14 },
  metin: { paddingHorizontal: 4, fontFamily: yazi.normal, fontSize: 15, lineHeight: 21, color: renk.soluk },
  dugme: { flex: 1, minHeight: 52, borderRadius: 26, paddingHorizontal: 12, paddingVertical: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.zemin },
  dugmeYazi: { textAlign: 'center', fontFamily: yazi.orta, fontSize: 16, color: renk.murekkep },
});
