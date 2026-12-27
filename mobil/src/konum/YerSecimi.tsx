import { useState } from 'react';
import { Keyboard, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Bolum, SatirDugme, Yanyana } from '@/tasarim/form';
import { GrupDisi, gruplanir } from '@/tasarim/grup';
import { Adim, Durum, MetinAlani } from '@/tasarim/parcalar';
import { Cizim } from '@/tasarim/simge';
import { renk, yazi } from '@/tasarim/tema';

import { ilceBul, ilceleri } from './ilceler';
import { ILLER, ilBul, sade } from './iller';

type Tur = 'il' | 'ilce';

function SecimAlani({ ad, deger, bas }: { ad: string; deger: string; bas: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${ad}, ${deger || 'seçilmedi'}`} onPress={() => { Keyboard.dismiss(); bas(); }} style={({ pressed }) => [s.alan, pressed && { opacity: 0.6 }]}>
      <Text style={s.ad}>{ad}</Text>
      <View style={s.satir}>
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[s.deger, !deger && { fontFamily: yazi.normal, color: renk.soluk }]}>{deger || 'Seçiniz'}</Text>
        <View style={{ transform: [{ rotate: '90deg' }] }}><Cizim ad="sag" boy={18} renk="#8A8A94" kalin={2} /></View>
      </View>
    </Pressable>
  );
}

function YerListesi({ tur, il, secili, sec, geri }: { tur: Tur; il: string; secili: string | null; sec: (ad: string) => void; geri: () => void }) {
  const [arama, setArama] = useState('');
  const adi = tur === 'il' ? 'İl' : 'İlçe';
  const uyan = (tur === 'il' ? ILLER : ilceleri(il)).filter((x) => sade(x).startsWith(sade(arama)));
  return (
    <Adim baslik={`${adi} seçimi`} aciklama={tur === 'ilce' ? il : ''} geri={geri}>
      <View style={{ gap: 14, marginBottom: 24 }}>
        <MetinAlani ad={`${adi} arayın`} value={arama} onChangeText={setArama} autoCorrect={false} returnKeyType="search" />
        {uyan.length === 0 && <Durum simge="arama" baslik={`${adi} bulunamadı`} metin="Lütfen yazdığınız adı kontrol ediniz." />}
      </View>
      {uyan.length > 0 && (
        <Bolum ad={tur === 'il' ? 'İller' : 'İlçeler'}>
          {uyan.map((x) => <SatirDugme key={x} ad={x} etiket={x === secili ? { ad: 'Seçili', zemin: renk.lime } : undefined} bas={() => sec(x)} />)}
        </Bolum>
      )}
    </Adim>
  );
}

function Pencere({ acik, il, secili, sec, geri }: { acik: Tur | null; il: string; secili: string | null; sec: (ad: string) => void; geri: () => void }) {
  return (
    <Modal visible={acik !== null} animationType="slide" onRequestClose={geri} statusBarTranslucent navigationBarTranslucent>
      {acik && <GrupDisi><YerListesi key={acik} tur={acik} il={il} secili={secili} sec={sec} geri={geri} /></GrupDisi>}
    </Modal>
  );
}

/** Yalnızca il seçilen formlar için. */
export const IlSecAlani = gruplanir(function IlSecAlani({ il, degis }: { il: string; degis: (il: string) => void }) {
  const [acik, setAcik] = useState(false);
  return (
    <>
      <SecimAlani ad="İl" deger={il} bas={() => setAcik(true)} />
      <Pencere acik={acik ? 'il' : null} il={il} secili={ilBul(il)} sec={(x) => { degis(x); setAcik(false); }} geri={() => setAcik(false)} />
    </>
  );
});

/** İl değişince ilçe boşalır ve ilçe listesi kendiliğinden açılır. */
export const IlIlceAlani = gruplanir(function IlIlceAlani({ il, ilce, degis }: { il: string; ilce: string; degis: (il: string, ilce: string) => void }) {
  const [acik, setAcik] = useState<Tur | null>(null);
  const sec = (x: string) => {
    if (acik === 'ilce') {
      degis(il, x);
      setAcik(null);
      return;
    }
    const kalan = ilceBul(x, ilBul(il) === x ? ilce : '') ?? '';
    degis(x, kalan);
    setAcik(kalan ? null : 'ilce');
  };
  return (
    <>
      <Yanyana>
        <SecimAlani ad="İl" deger={il} bas={() => setAcik('il')} />
        <SecimAlani ad="İlçe" deger={ilce} bas={() => setAcik(ilBul(il) ? 'ilce' : 'il')} />
      </Yanyana>
      <Pencere acik={acik} il={il} secili={acik === 'il' ? ilBul(il) : ilceBul(il, ilce)} sec={sec} geri={() => setAcik(null)} />
    </>
  );
});

/* Ölçüler MetinAlani ile aynıdır. */
const s = StyleSheet.create({
  alan: { paddingHorizontal: 20, paddingTop: 12 },
  ad: { fontFamily: yazi.normal, fontSize: 14, color: renk.soluk },
  satir: { minHeight: 46, paddingBottom: 6, flexDirection: 'row', alignItems: 'center', gap: 8 },
  deger: { flex: 1, fontFamily: yazi.orta, fontSize: 19, color: renk.murekkep },
});
