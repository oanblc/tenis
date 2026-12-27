import { useEffect, useRef, useState } from 'react';
import { Animated, FlatList, Keyboard, Modal, Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Yanyana } from '@/tasarim/form';
import { GrupDisi, gruplanir } from '@/tasarim/grup';
import { ANDROID, useAltBosluk } from '@/tasarim/guvenli';
import { useKlavye } from '@/tasarim/klavye';
import { useGecis } from '@/tasarim/Popup';
import { Cizim } from '@/tasarim/simge';
import { renk, yazi } from '@/tasarim/tema';

import { ilceBul, ilceleri } from './ilceler';
import { ILLER, ilBul, sade } from './iller';

type Tur = 'il' | 'ilce';

function SecimAlani({ ad, deger, okunan = deger, bas }: { ad: string; deger: string; /** Ekran okuyucuya söylenen değer. */ okunan?: string; bas: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${ad}, ${okunan || 'seçilmedi'}`} onPress={() => { Keyboard.dismiss(); bas(); }} style={({ pressed }) => [s.alan, pressed && { opacity: 0.6 }]}>
      <Text style={s.ad}>{ad}</Text>
      <View style={s.satir}>
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[s.deger, !deger && { fontFamily: yazi.normal, color: renk.soluk }]}>{deger || 'Seçiniz'}</Text>
        <View style={{ transform: [{ rotate: '90deg' }] }}><Cizim ad="sag" boy={18} renk="#8A8A94" kalin={2} /></View>
      </View>
    </Pressable>
  );
}

type ListeOzelligi = { tur: Tur; il: string; secili: string[]; sec: (ad: string) => void; kapat: () => void; /** Birden çok ilçe işaretlenir, liste "Tamam" ile kapanır. */ coklu?: boolean; /** Adın yanında "Tesis var" yazan ilçeler. */ tesisli?: string[]; /** İl listesinde bulunmayan eski kayıtlar da gösterilir. */ ek?: string[] };

function YerListesi({ tur, il, secili, sec, kapat, coklu = false, tesisli = [], ek = [] }: ListeOzelligi) {
  const [arama, setArama] = useState('');
  const adi = tur === 'il' ? 'İl' : 'İlçe';
  const hepsi = tur === 'il' ? ILLER : [...new Set([...ilceleri(il), ...ek])].sort((a, b) => a.localeCompare(b, 'tr'));
  const uyan = hepsi.filter((x) => sade(x).startsWith(sade(arama)));
  return (
    <>
      <View style={s.ust}>
        <Text accessibilityRole="header" style={s.baslik} maxFontSizeMultiplier={1.3}>{adi} seçimi</Text>
        {tur === 'ilce' && <Text style={s.ad}>{coklu && secili.length > 0 ? `${il}, ${secili.length} ilçe seçildi` : il}</Text>}
      </View>
      <TextInput accessibilityLabel={`${adi} arayın`} placeholder={`${adi} arayın`} placeholderTextColor="#6F6F79" value={arama} onChangeText={setArama} autoCorrect={false} returnKeyType="search" clearButtonMode="while-editing" style={s.arama} />
      <FlatList
        style={{ flex: 1, marginHorizontal: -22 }}
        data={uyan}
        keyExtractor={(x) => x}
        initialNumToRender={20}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={<Text style={[s.ad, { paddingHorizontal: 22, paddingTop: 12 }]}>{adi} bulunamadı. Lütfen yazdığınız adı kontrol ediniz.</Text>}
        renderItem={({ item: x }) => {
          const on = secili.includes(x);
          const not = tesisli.includes(x) ? 'Tesis var' : '';
          return (
            <Pressable accessibilityRole={coklu ? 'checkbox' : 'radio'} accessibilityState={{ checked: on }} accessibilityLabel={not ? `${x}, ${not}` : x} onPress={() => sec(x)} style={({ pressed }) => [s.secenek, pressed && { backgroundColor: renk.zemin }]}>
              <Text style={s.secenekAd}>{x}{not !== '' && <Text style={s.ad}>{`  ${not}`}</Text>}</Text>
              <View style={[s.isaret, coklu && { borderRadius: 8 }, on && s.isaretli]}>{on && <Cizim ad="onay" boy={16} kalin={2.4} />}</View>
            </Pressable>
          );
        }}
      />
      <Pressable accessibilityRole="button" onPress={kapat} style={({ pressed }) => [s.dugme, coklu && { backgroundColor: renk.murekkep }, pressed && { opacity: 0.8 }]}>
        <Text maxFontSizeMultiplier={1.5} style={[s.dugmeYazi, coklu && { color: '#FFFFFF' }]}>{coklu ? 'Tamam' : 'Vazgeç'}</Text>
      </Pressable>
    </>
  );
}

/** Uygulamanın popup tasarımıyla açılan liste; ilden ilçeye geçilirken pencere açık kalır. */
function Pencere({ acik, geri, sec, ...liste }: Omit<ListeOzelligi, 'tur' | 'kapat' | 'sec'> & { acik: Tur | null; /** true dönerse pencere kapanır. */ sec: (ad: string) => boolean; geri: () => void }) {
  return (
    <Modal transparent visible={acik !== null} animationType="none" onRequestClose={geri} statusBarTranslucent navigationBarTranslucent>
      {acik && <GrupDisi><Kutu tur={acik} geri={geri} sec={sec} {...liste} /></GrupDisi>}
    </Modal>
  );
}

function Kutu({ geri, sec, ...liste }: Omit<ListeOzelligi, 'kapat' | 'sec'> & { sec: (ad: string) => boolean; geri: () => void }) {
  const kenar = useSafeAreaInsets();
  const altBosluk = useAltBosluk(12);
  const klavye = useKlavye();
  const { height } = useWindowDimensions();
  const { d, git, kay } = useGecis();
  const kapaniyor = useRef(false);
  useEffect(() => git(1), []);
  const kapat = () => {
    if (kapaniyor.current) return;
    kapaniyor.current = true;
    Keyboard.dismiss();
    git(0, geri);
  };
  const alt = klavye > 0 ? klavye + 8 : ANDROID ? altBosluk : Math.max(kenar.bottom - 8, 12);
  return (
    <>
      <Animated.View style={[StyleSheet.absoluteFill, s.perde, { opacity: d }]}>
        <Pressable accessibilityLabel="Listeyi kapat" style={{ flex: 1 }} onPress={kapat} />
      </Animated.View>
      <View pointerEvents="box-none" style={[s.yer, { paddingTop: kenar.top + 12, paddingBottom: alt }]}>
        <Animated.View accessibilityViewIsModal style={[s.kutu, { height: height * 0.74, opacity: d, transform: [{ translateY: kay(64) }] }]}>
          <YerListesi key={liste.tur} {...liste} sec={(x) => { if (!kapaniyor.current && sec(x)) kapat(); }} kapat={kapat} />
        </Animated.View>
      </View>
    </>
  );
}

/** Oyuncunun ili ve oynayabileceği ilçeler; il değişince ilçe listesi kendiliğinden açılır. */
export const IlIlcelerAlani = gruplanir(function IlIlcelerAlani({ il, ilceler, tesisli, ek, ilDegis, ilceDegis }: { il: string; ilceler: string[]; tesisli: string[]; ek: string[]; ilDegis: (il: string) => void; ilceDegis: (ilce: string) => void }) {
  const [acik, setAcik] = useState<Tur | null>(null);
  const sirali = [...ilceler].sort((a, b) => a.localeCompare(b, 'tr'));
  return (
    <>
      <Yanyana>
        <SecimAlani ad="İl" deger={il} bas={() => setAcik('il')} />
        <SecimAlani ad="İlçe" deger={sirali.length > 2 ? `${sirali[0]} ve ${sirali.length - 1} ilçe` : sirali.join(', ')} okunan={sirali.join(', ')} bas={() => setAcik(ilBul(il) ? 'ilce' : 'il')} />
      </Yanyana>
      <Pencere
        acik={acik}
        il={il}
        coklu={acik === 'ilce'}
        tesisli={acik === 'ilce' ? tesisli : []}
        ek={ek}
        secili={acik === 'il' ? [ilBul(il) ?? ''] : ilceler}
        sec={(x) => {
          if (acik === 'il') {
            ilDegis(x);
            setAcik('ilce');
          } else ilceDegis(x);
          return false;
        }}
        geri={() => setAcik(null)}
      />
    </>
  );
});

/** İl değişince ilçe boşalır ve ilçe listesi kendiliğinden açılır. */
export const IlIlceAlani = gruplanir(function IlIlceAlani({ il, ilce, degis }: { il: string; ilce: string; degis: (il: string, ilce: string) => void }) {
  const [acik, setAcik] = useState<Tur | null>(null);
  const sec = (x: string) => {
    if (acik === 'ilce') {
      degis(il, x);
      return true;
    }
    const kalan = ilceBul(x, ilBul(il) === x ? ilce : '') ?? '';
    degis(x, kalan);
    if (!kalan) setAcik('ilce');
    return kalan !== '';
  };
  return (
    <>
      <Yanyana>
        <SecimAlani ad="İl" deger={il} bas={() => setAcik('il')} />
        <SecimAlani ad="İlçe" deger={ilce} bas={() => setAcik(ilBul(il) ? 'ilce' : 'il')} />
      </Yanyana>
      <Pencere acik={acik} il={il} secili={[(acik === 'il' ? ilBul(il) : ilceBul(il, ilce)) ?? '']} sec={sec} geri={() => setAcik(null)} />
    </>
  );
});

/* Ölçüler MetinAlani ile aynıdır. */
const s = StyleSheet.create({
  alan: { paddingHorizontal: 20, paddingTop: 12 },
  ad: { fontFamily: yazi.normal, fontSize: 14, color: renk.soluk },
  satir: { minHeight: 46, paddingBottom: 6, flexDirection: 'row', alignItems: 'center', gap: 8 },
  deger: { flex: 1, fontFamily: yazi.orta, fontSize: 19, color: renk.murekkep },
  /* Popup.tsx ile aynı görünüm. */
  perde: { backgroundColor: 'rgba(20,20,22,0.48)' },
  yer: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', paddingHorizontal: 12 },
  kutu: { width: '100%', maxWidth: 480, flexShrink: 1, borderRadius: 38, padding: 22, gap: 14, backgroundColor: renk.kart, overflow: 'hidden' },
  ust: { gap: 2 },
  baslik: { fontFamily: yazi.orta, fontSize: 26, lineHeight: 31, letterSpacing: -0.6, color: renk.murekkep },
  arama: { minHeight: 52, borderRadius: 26, paddingHorizontal: 20, backgroundColor: renk.zemin, fontFamily: yazi.normal, fontSize: 17, color: renk.murekkep },
  secenek: { minHeight: 52, paddingHorizontal: 22, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12 },
  secenekAd: { flex: 1, fontFamily: yazi.orta, fontSize: 17, color: renk.murekkep },
  isaret: { width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, borderColor: '#8A8A94', alignItems: 'center', justifyContent: 'center' },
  isaretli: { borderColor: renk.lime, backgroundColor: renk.lime },
  dugme: { minHeight: 56, borderRadius: 28, paddingHorizontal: 20, paddingVertical: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.zemin },
  dugmeYazi: { fontFamily: yazi.orta, fontSize: 17, color: renk.murekkep },
});
