import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { geriGit } from '@/tasarim/geri';
import { hataMetni, useOturum } from '@/giris/oturum';
import { telefonBicimle, telefonGecerli, telefonSade } from '@/giris/telefon';
import { Adim, AnaDugme, Hata } from '@/tasarim/parcalar';
import { renk, yazi } from '@/tasarim/tema';

export default function Telefon() {
  const { telefon, kodIste } = useOturum();
  const [no, setNo] = useState(telefon);
  const [hata, setHata] = useState('');
  const [bekliyor, setBekliyor] = useState(false);
  const mesgul = useRef(false);
  const yanlisBas = no.length > 0 && no[0] !== '5';

  const gonder = async () => {
    if (mesgul.current || !telefonGecerli(no)) return;
    mesgul.current = true;
    setBekliyor(true);
    setHata('');
    try {
      await kodIste(no);
      router.push('/kod');
    } catch (e) {
      setHata(hataMetni(e));
    } finally {
      mesgul.current = false;
      setBekliyor(false);
    }
  };

  return (
    <Adim
      baslik="Telefon numarası"
      aciklama="Numaranızı doğrulamak için 6 haneli bir kod gönderilecektir. Tesis, gerektiğinde size bu numaradan ulaşır."
      geri={geriGit}
      alt={<AnaDugme ad="Doğrulama kodu gönder" bas={gonder} pasif={!telefonGecerli(no)} bekliyor={bekliyor} />}>
      <View style={s.kutu}>
        <Text style={s.ulke} maxFontSizeMultiplier={1.2}>+90</Text>
        <TextInput
          maxFontSizeMultiplier={1.2}
          accessibilityLabel="Telefon numarası"
          autoFocus
          autoComplete="tel"
          textContentType="telephoneNumber"
          keyboardType="phone-pad"
          editable={!bekliyor}
          placeholder="5__ ___ __ __"
          placeholderTextColor="#8A8A94"
          value={telefonBicimle(no)}
          onChangeText={(t) => {
            setNo(telefonSade(t));
            setHata('');
          }}
          style={s.giris}
        />
      </View>
      <Hata metin={yanlisBas ? 'Cep telefonu numarası 5 ile başlamalıdır.' : hata} />
      <Pressable accessibilityRole="link" onPress={() => router.push('/aydinlatma')} style={s.kvkk}>
        <Text style={s.kvkkYazi}>Kişisel verileriniz hakkında <Text style={s.baglanti}>Aydınlatma metni</Text></Text>
      </Pressable>
    </Adim>
  );
}

const s = StyleSheet.create({
  kutu: { minHeight: 76, borderRadius: 28, paddingHorizontal: 20, backgroundColor: renk.kart, flexDirection: 'row', alignItems: 'center', gap: 12 },
  ulke: { fontFamily: yazi.ince, fontSize: 28, color: renk.soluk },
  kvkk: { marginTop: 8, minHeight: 48, justifyContent: 'center', paddingHorizontal: 4 },
  kvkkYazi: { fontFamily: yazi.normal, fontSize: 15, lineHeight: 21, color: renk.soluk },
  baglanti: { color: renk.murekkep, textDecorationLine: 'underline' },
  giris: { flex: 1, height: 76, fontFamily: yazi.ince, fontSize: 28, letterSpacing: -0.5, color: renk.murekkep },
});
