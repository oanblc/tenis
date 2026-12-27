import { useRef, useState } from 'react';
import { StyleSheet, TextInput } from 'react-native';

import { adGecerli, adSade } from '@/giris/ad';
import { hataMetni, useOturum } from '@/giris/oturum';
import { Adim, AnaDugme, Hata } from '@/tasarim/parcalar';
import { renk, yazi } from '@/tasarim/tema';

export default function Ad() {
  const { kaydol, tesisNiyeti } = useOturum();
  // Tesisini ekleyen kişi buraya tesisin adını yazmasın diye kimin adının istendiği açıkça belirtilir.
  const baslik = tesisNiyeti ? 'Yetkilinin adı ve soyadı' : 'Ad ve soyad';
  const [ad, setAd] = useState('');
  const [hata, setHata] = useState('');
  const [bekliyor, setBekliyor] = useState(false);
  const mesgul = useRef(false);

  const kaydet = async () => {
    if (mesgul.current || !adGecerli(ad)) return;
    mesgul.current = true;
    setBekliyor(true);
    setHata('');
    try {
      await kaydol(adSade(ad));
    } catch (e) {
      setHata(hataMetni(e));
      mesgul.current = false;
      setBekliyor(false);
    }
  };

  return (
    <Adim
      baslik={baslik}
      aciklama={tesisNiyeti ? 'Tesisi yönetecek kişinin adını giriniz. Tesisinizin adı bir sonraki ekranda sorulacaktır.' : 'Rezervasyonlarınız bu ad ile oluşturulur ve ilgili tesisle paylaşılır.'}
      alt={<AnaDugme simge={tesisNiyeti ? undefined : 'onay'} ad={tesisNiyeti ? 'Devam et' : 'Kaydı tamamla'} bas={kaydet} pasif={!adGecerli(ad)} bekliyor={bekliyor} />}>
      <TextInput
        maxFontSizeMultiplier={1.4}
        accessibilityLabel={baslik}
        autoFocus
        autoCapitalize="words"
        autoComplete="name"
        autoCorrect={false}
        textContentType="name"
        editable={!bekliyor}
        maxLength={60}
        placeholder="Adınız ve soyadınız"
        placeholderTextColor="#8A8A94"
        returnKeyType="done"
        submitBehavior="submit"
        value={ad}
        onChangeText={setAd}
        onSubmitEditing={kaydet}
        style={s.giris}
      />
      <Hata metin={hata} />
    </Adim>
  );
}

const s = StyleSheet.create({
  giris: { minHeight: 76, borderRadius: 28, paddingHorizontal: 20, backgroundColor: renk.kart, fontFamily: yazi.ince, fontSize: 26, letterSpacing: -0.4, color: renk.murekkep },
});
