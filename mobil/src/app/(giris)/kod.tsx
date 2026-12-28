import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { geriGit } from '@/tasarim/geri';
import { hataMetni, useOturum } from '@/giris/oturum';
import { DENEME_KODU } from '@/giris/sahteServis';
import { telefonBicimle } from '@/giris/telefon';
import { Adim, AnaDugme, GelistirmeNotu, Hata } from '@/tasarim/parcalar';
import { renk, yazi } from '@/tasarim/tema';

const UZUNLUK = 6;

function useKalanSaniye(hedef: number) {
  const hesapla = () => Math.max(0, Math.ceil((hedef - Date.now()) / 1000));
  const [kalan, setKalan] = useState(hesapla);
  useEffect(() => {
    setKalan(hesapla());
    const sayac = setInterval(() => setKalan(hesapla()), 500);
    return () => clearInterval(sayac);
  }, [hedef]);
  return kalan;
}

export default function Kod() {
  const { telefon, tekrarZamani, smsGitti, kodIste, koduDogrula } = useOturum();
  const [kod, setKod] = useState('');
  const [hata, setHata] = useState('');
  const [bekliyor, setBekliyor] = useState(false);
  const mesgul = useRef(false);
  const giris = useRef<ComponentRef<typeof TextInput>>(null);
  const kalan = useKalanSaniye(tekrarZamani);

  const calistir = async (is: () => Promise<void>) => {
    if (mesgul.current) return;
    mesgul.current = true;
    setBekliyor(true);
    setHata('');
    try {
      await is();
    } catch (e) {
      setKod('');
      setHata(hataMetni(e));
    } finally {
      mesgul.current = false;
      setBekliyor(false);
    }
  };

  const dogrula = (girilen: string) =>
    calistir(async () => {
      const uye = await koduDogrula(girilen);
      // Üye olan kişiyi kök yerleşim kendiliğinden uygulamaya alır.
      if (!uye) router.replace('/ad');
    });

  const yeniKod = () =>
    calistir(async () => {
      await kodIste(telefon);
      setKod('');
      giris.current?.focus();
    });

  return (
    <Adim
      baslik="Doğrulama kodu"
      aciklama={`+90 ${telefonBicimle(telefon)} numaralı telefona gönderilen 6 haneli kodu giriniz.`}
      geri={geriGit}
      alt={<AnaDugme simge="onay" ad="Doğrula" bas={() => dogrula(kod)} pasif={kod.length < UZUNLUK} bekliyor={bekliyor} />}>
      <View>
        <View style={s.kutular} accessible={false} importantForAccessibility="no-hide-descendants">
          {Array.from({ length: UZUNLUK }, (_, i) => (
            <View key={i} style={[s.kutu, i === kod.length && s.siradaki, hata !== '' && s.hatali]}>
              <Text style={s.rakam} maxFontSizeMultiplier={1.2}>{kod[i] ?? ''}</Text>
            </View>
          ))}
        </View>
        {/* Tek giriş alanı kutuların üstünde durur; SMS'ten otomatik doldurma ve yapıştırma böyle çalışır. */}
        <TextInput
          ref={giris}
          accessibilityLabel="6 haneli doğrulama kodu"
          autoFocus
          caretHidden
          autoComplete="sms-otp"
          textContentType="oneTimeCode"
          keyboardType="number-pad"
          value={kod}
          onChangeText={(t) => {
            if (mesgul.current) return;
            const yeni = t.replace(/\D/g, '').slice(0, UZUNLUK);
            setKod(yeni);
            if (yeni) setHata('');
            if (yeni.length === UZUNLUK && yeni !== kod) dogrula(yeni);
          }}
          style={s.giris}
        />
      </View>
      <Hata metin={hata} />
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: kalan > 0 || bekliyor }}
        disabled={kalan > 0 || bekliyor}
        onPress={yeniKod}
        style={s.tekrar}>
        <Text style={[s.tekrarYazi, kalan > 0 && { color: renk.soluk }]}>{kalan > 0 ? `Yeni kod talebi için ${kalan} saniye` : 'Yeni kod talep et'}</Text>
      </Pressable>
      {!smsGitti && <GelistirmeNotu metin={`Geliştirme sürümü: Bu numara SMS ile girişe açık değildir. ${DENEME_KODU} koduyla örnek hesap açılır; maçlarınız başka telefonlarda görünmez.`} />}
    </Adim>
  );
}

const s = StyleSheet.create({
  kutular: { flexDirection: 'row', gap: 8 },
  kutu: { flex: 1, height: 68, borderRadius: 22, borderWidth: 2, borderColor: renk.kart, backgroundColor: renk.kart, alignItems: 'center', justifyContent: 'center' },
  siradaki: { borderColor: renk.murekkep },
  hatali: { borderColor: renk.hata },
  rakam: { fontFamily: yazi.ince, fontSize: 34, color: renk.murekkep },
  /* Android saydam yazı rengini yok sayar; rakamlar kutuların üstüne ikinci kez yazılmasın diye alanın kendisi saydamlaşır. */
  giris: { ...StyleSheet.absoluteFill, fontSize: 16, ...(Platform.OS === 'android' ? { color: renk.kart, opacity: 0.01 } : { color: 'transparent' }) },
  tekrar: { marginTop: 8, minHeight: 48, alignSelf: 'flex-start', justifyContent: 'center' },
  tekrarYazi: { fontFamily: yazi.orta, fontSize: 16, color: renk.murekkep, fontVariant: ['tabular-nums'] },
});
