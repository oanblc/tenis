import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Zil } from '@/bildirim/Zil';
import { useOturum } from '@/giris/oturum';
import { kmYaz, uzaklikKm, yakinaGore } from '@/konum/iller';
import { useKonum } from '@/konum/Konum';
import { teklifDurumu } from '@/rakip/kurallar';
import { sunucuda } from '@/sunucu/kimlik';
import { Grup } from '@/tasarim/grup';
import { useKlavye } from '@/tasarim/klavye';
import { Kort } from '@/tasarim/Kort';
import { SatirDugme } from '@/tasarim/form';
import { Durum, GelistirmeNotu } from '@/tasarim/parcalar';
import { Cizim } from '@/tasarim/simge';
import { renk, yazi } from '@/tasarim/tema';
import { eslesir, gunAdi, enDusukFiyat, saatYaz, tl } from '@/tesis/saat';
import type { EnYakin, Tesis } from '@/tesis/tipler';
import { rakipServisi, tesisServisi, useSimdi, useVeri } from '@/tesis/veri';

export default function Tesisler() {
  const kenar = useSafeAreaInsets();
  const klavye = useKlavye();
  const simdi = useSimdi();
  const [arama, setArama] = useState('');
  const { hazir, il, nokta, araniyor: acilista, konumuKullan } = useKonum();
  const [araniyor, setAraniyor] = useState(false);
  const { veri, hata, yenile } = useVeri(`tesisler:${il}`, async () => (il ? tesisServisi.tesisler(0, il) : []));
  const { kullanici } = useOturum();
  const telefon = kullanici?.telefon ?? '';
  const { veri: teklifler } = useVeri(`gelen-teklif:${telefon}`, () => rakipServisi.teklifler(telefon));
  const bekleyen = teklifler?.filter((t) => t.gelen && teklifDurumu(t, simdi) === 'bekliyor').length ?? 0;
  const sonuc = yakinaGore(veri?.filter((s) => eslesir(s.tesis, arama)) ?? [], nokta, (x) => x.tesis.nokta);
  const ilSec = () => router.push('/il-sec');
  const konum = async () => {
    if (araniyor) return;
    setAraniyor(true);
    await konumuKullan();
    setAraniyor(false);
  };

  return (
    <FlatList
      style={{ marginTop: kenar.top, backgroundColor: renk.zemin }}
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24 + klavye, gap: 14 }}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      data={sonuc}
      keyExtractor={(s) => s.tesis.id}
      renderItem={({ item }) => <TesisKarti ornek={Boolean(kullanici?.sunucu) && !sunucuda(item.tesis.id)} tesis={item.tesis} enYakin={item.enYakin} simdi={simdi} km={nokta && item.tesis.nokta ? kmYaz(uzaklikKm(nokta, item.tesis.nokta)) : null} />}
      ListHeaderComponent={
        <View style={{ gap: 18, marginBottom: 4 }}>
          <View style={s.ust}>
            <Text accessibilityRole="header" style={s.baslik} maxFontSizeMultiplier={1.2}>Tesisler</Text>
            {il ? (
              <Pressable accessibilityRole="button" accessibilityLabel={`İl: ${il}. Değiştirmek için dokununuz.`} onPress={ilSec} style={({ pressed }) => [s.il, pressed && s.basili]}>
                <Cizim ad="konum" boy={18} />
                <Text style={s.ilYazi} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} maxFontSizeMultiplier={1.2}>{il}</Text>
              </Pressable>
            ) : <View style={{ flex: 1 }} />}
            <Zil />
          </View>
          {il && <View>
          <View pointerEvents="none" style={s.aramaSimge}><Cizim ad="arama" boy={20} renk={renk.soluk} /></View>
          <TextInput
            accessibilityLabel="Tesis veya semt arayın"
            autoCorrect={false}
            clearButtonMode="while-editing"
            placeholder="Tesis veya semt arayın"
            placeholderTextColor="#6F6F79"
            returnKeyType="search"
            value={arama}
            onChangeText={setArama}
            style={s.arama}
          />
          </View>}
          {il && arama === '' && (
            <Grup>
              <SatirDugme simge="top" zemin={renk.lime} ad="Rakip bul" not={bekleyen > 0 ? `Yanıtınızı bekleyen ${bekleyen} maç teklifi` : 'Seviyenize uygun oyuncular'} bas={() => router.push(bekleyen > 0 ? { pathname: '/rakip-bul', params: { bolum: 'teklifler' } } : '/rakip-bul')} />
              <SatirDugme simge="kupa" zemin={renk.turnuva} ad="Turnuvalar" not="Açık kayıtlar ve maç programları" bas={() => router.push('/turnuvalar')} />
              <SatirDugme simge="yayin" ad="Canlı skorlar" not="Turnuva maçları ve yayınlanan skorlar" bas={() => router.push('/skorlar')} />
            </Grup>
          )}
        </View>
      }
      ListEmptyComponent={
        !hazir || (acilista && !il) ? (
          <Durum />
        ) : !il ? (
          <Grup>
            <SatirDugme simge="konum" zemin={renk.lime} ad={araniyor ? 'Konumunuz belirleniyor' : 'Konumumu kullan'} not="Size en yakın tesisler başta listelenir." bas={konum} />
            <SatirDugme simge="arama" ad="İlinizi seçin" not="Seçtiğiniz ildeki tesisler listelenir." bas={ilSec} />
          </Grup>
        ) : hata ? (
          <Durum baslik="Tesisler yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
        ) : veri?.length === 0 ? (
          <Durum simge="bina" baslik={`${il} ilinde henüz tesis bulunmuyor`} metin="Başka bir ildeki tesisleri görüntüleyebilirsiniz." dugme="İli değiştir" bas={ilSec} />
        ) : veri ? (
          <Durum simge="arama" baslik="Tesis bulunamadı" metin={`${il} ilinde aramanızla eşleşen bir tesis yer almıyor. Farklı bir tesis veya semt adı girebilirsiniz.`} dugme="Aramayı temizle" bas={() => setArama('')} />
        ) : (
          <Durum />
        )
      }
      ListFooterComponent={veri && il ? <GelistirmeNotu metin={kullanici?.sunucu ? 'Geliştirme sürümü: “Örnek” yazan tesisler gerçek değildir' : 'Geliştirme sürümü: tesis ve saat bilgileri örnektir'} /> : undefined}
    />
  );
}

function TesisKarti({ ornek, tesis, enYakin, simdi, km }: { /** Gerçek tesislerle birlikte listelenen örnek tesis. */ ornek: boolean; tesis: Tesis; enYakin: EnYakin; simdi: number; /** Kuş uçuşu uzaklık. */ km: string | null }) {
  const yer = `${ornek ? 'Örnek, ' : ''}${tesis.semt}${km ? `, ${km}\n` : ', '}${tesis.kortlar.length} kort`;
  const bos = enYakin ? `${gunAdi(enYakin.gun, simdi)} ${saatYaz(enYakin.saat)}` : 'Uygun saat yok';
  const enAz = tl(enDusukFiyat(tesis));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${tesis.ad}, ${yer.replace('\n', ', ')}, ilk uygun saat ${bos}, başlangıç ücreti saatlik ${enAz}`}
      onPress={() => router.push({ pathname: '/tesis/[id]', params: { id: tesis.id } })}
      style={({ pressed }) => [s.kart, pressed && s.basili]}>
      <View style={s.resim}>
        <Kort zemin={tesis.kortlar.map((k) => k.zemin)} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.ad}>{tesis.ad}</Text>
        <Text style={s.soluk}>{yer}, en az <Text style={s.deger}>{enAz}</Text></Text>
        <View style={[s.etiket, enYakin && { backgroundColor: renk.lime }]}>
          <Cizim ad="gecmis" boy={14} />
          <Text style={s.etiketYazi} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.3}>{enYakin ? `İlk uygun: ${bos}` : bos}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  ust: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  il: { flexShrink: 1, marginLeft: 'auto', minHeight: 44, borderRadius: 22, paddingLeft: 12, paddingRight: 16, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: renk.kart },
  ilYazi: { flexShrink: 1, fontFamily: yazi.orta, fontSize: 16, color: renk.murekkep },
  basili: { opacity: 0.75 },
  baslik: { fontFamily: yazi.orta, fontSize: 34, lineHeight: 39, letterSpacing: -1, color: renk.murekkep },
  aramaSimge: { position: 'absolute', zIndex: 1, left: 20, top: 0, bottom: 0, justifyContent: 'center' },
  etiket: { marginTop: 8, alignSelf: 'flex-start', maxWidth: '100%', minHeight: 28, borderRadius: 14, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: renk.zemin },
  etiketYazi: { flexShrink: 1, fontFamily: yazi.orta, fontSize: 14, color: renk.murekkep },
  arama: { minHeight: 56, borderRadius: 28, paddingLeft: 50, paddingRight: 20, backgroundColor: renk.kart, fontFamily: yazi.normal, fontSize: 17, color: renk.murekkep },
  kart: { borderRadius: 24, padding: 8, flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: renk.kart },
  resim: { width: 96, height: 96, borderRadius: 18, overflow: 'hidden' },
  ad: { fontFamily: yazi.orta, fontSize: 18, lineHeight: 23, letterSpacing: -0.3, color: renk.murekkep },
  soluk: { marginTop: 1, fontFamily: yazi.normal, fontSize: 14, lineHeight: 19, color: renk.soluk },
  deger: { fontFamily: yazi.orta, color: renk.murekkep },
});
