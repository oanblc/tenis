import { useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { StatusBar } from 'expo-status-bar';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useState } from 'react';
import { FlatList, Image, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { KoyuDugme } from '@/ani/KoyuDugme';
import { aniIndir, aniYolu } from '@/ani/dosya';
import type { AniGorunumu } from '@/ani/kurallar';
import { useOturum } from '@/giris/oturum';
import { useIslem } from '@/rezervasyon/islem';
import { RezervasyonHatasi } from '@/rezervasyon/kurallar';
import { geriGit } from '@/tasarim/geri';
import { useAltBosluk } from '@/tasarim/guvenli';
import { Adim, Durum } from '@/tasarim/parcalar';
import { bildir, sor } from '@/tasarim/Popup';
import { renk, yazi } from '@/tasarim/tema';
import { saatDakika } from '@/tesis/saat';
import { aniServisi, useVeri } from '@/tesis/veri';

/** Maçın çekimleri tam ekranda, yana kaydırılarak gezilir. */
export default function AniEkrani() {
  const { id, mac } = useLocalSearchParams<{ id: string; mac: string }>();
  const telefon = useOturum().kullanici?.telefon ?? '';
  const { veri, hata, yenile, tazele } = useVeri(`ani:${telefon}:${mac}`, () => aniServisi.mac(telefon, mac));
  if (veri && veri.anilar.length > 0) return <Gezinti anilar={veri.anilar} ilk={id} telefon={telefon} tazele={tazele} />;
  return (
    <Adim baslik="Maç anıları" aciklama="" geri={geriGit}>
      {hata ? <Durum baslik="Çekim yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
        : veri === undefined ? <Durum /> : <Durum simge="gorsel" baslik="Çekim bulunamadı" metin="Bu çekim kaldırılmış olabilir." />}
    </Adim>
  );
}

function Gezinti({ anilar, ilk, telefon, tazele }: { anilar: AniGorunumu[]; ilk: string; telefon: string; tazele: () => void }) {
  const kenar = useSafeAreaInsets();
  const altBosluk = useAltBosluk();
  const { width, height } = useWindowDimensions();
  const [sira, setSira] = useState(() => Math.max(0, anilar.findIndex((a) => a.id === ilk)));
  const { hata, calistir } = useIslem();
  const no = Math.min(sira, anilar.length - 1);
  const ani = anilar[no];

  const paylas = () =>
    calistir(async () => {
      if (!(await Sharing.isAvailableAsync())) throw new RezervasyonHatasi('degistirilemez', 'Bu cihazda paylaşım özelliği kullanılamamaktadır.');
      await Sharing.shareAsync(await aniIndir(ani.dosya, `${ani.id}.${ani.tur === 'foto' ? 'jpg' : 'mp4'}`), { mimeType: ani.tur === 'foto' ? 'image/jpeg' : 'video/mp4', dialogTitle: 'Anıyı paylaş' });
    });
  const sil = () =>
    calistir(async () => {
      await aniServisi.sil(telefon, ani.id);
      bildir(ani.tur === 'foto' ? 'Fotoğraf silindi.' : 'Video silindi.');
      if (anilar.length === 1) geriGit();
      else tazele();
    });
  const silSor = () =>
    sor(ani.tur === 'foto' ? 'Fotoğrafı sil' : 'Videoyu sil', 'Bu çekim, maçın bütün oyuncuları için kalıcı olarak silinecektir.', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => void sil() },
    ]);

  return (
    <View style={s.zemin}>
      <StatusBar style="light" />
      <FlatList
        horizontal
        pagingEnabled
        data={anilar}
        keyExtractor={(a) => a.id}
        initialScrollIndex={no}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setSira(Math.round(e.nativeEvent.contentOffset.x / width))}
        extraData={no}
        renderItem={({ item, index }) => (
          <View style={{ width, height }}>
            {item.tur === 'foto' ? (
              <Image accessible accessibilityLabel={`Fotoğraf, ${item.cekenAd}, ${saatDakika(item.zaman)}`} source={{ uri: aniYolu(item.dosya) }} style={StyleSheet.absoluteFill} resizeMode="contain" />
            ) : (
              <Video uri={aniYolu(item.dosya)} oynat={index === no} />
            )}
          </View>
        )}
      />
      <View style={[s.ust, { top: kenar.top + 8 }]} pointerEvents="box-none">
        <KoyuDugme ad="Kapat" simge="carpi" bas={geriGit} />
        <View style={s.bilgi}>
          <Text style={s.ad} numberOfLines={1} maxFontSizeMultiplier={1.2}>{ani.cekenAd}</Text>
          <Text style={s.not} numberOfLines={1} maxFontSizeMultiplier={1.2}>{`${saatDakika(ani.zaman)}${anilar.length > 1 ? `, ${no + 1} / ${anilar.length}` : ''}`}</Text>
        </View>
        <KoyuDugme ad="Paylaş" simge="paylas" bas={paylas} />
        <KoyuDugme ad="Sil" simge="sil" bas={silSor} />
      </View>
      {hata !== '' && <Text accessibilityRole="alert" style={[s.hata, { bottom: altBosluk + 70 }]}>{hata}</Text>}
    </View>
  );
}

function Video({ uri, oynat }: { uri: string; oynat: boolean }) {
  const oynatici = useVideoPlayer(uri, (p) => { p.loop = true; });
  const kenar = useSafeAreaInsets();
  useEffect(() => {
    if (oynat) oynatici.play();
    else oynatici.pause();
  }, [oynat, oynatici]);
  // Oynatıcının kendi düğmeleri üstteki düğmelerle çakışmasın.
  return <VideoView player={oynatici} style={[StyleSheet.absoluteFill, { top: kenar.top + 64, bottom: kenar.bottom }]} contentFit="contain" />;
}

const s = StyleSheet.create({
  zemin: { flex: 1, backgroundColor: renk.murekkep },
  ust: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
  bilgi: { flex: 1, minHeight: 48, borderRadius: 24, paddingHorizontal: 18, justifyContent: 'center', backgroundColor: 'rgba(20,20,22,0.6)' },
  ad: { fontFamily: yazi.orta, fontSize: 15, lineHeight: 19, color: '#FFFFFF' },
  not: { fontFamily: yazi.normal, fontSize: 13, lineHeight: 17, color: '#C9C9D1', fontVariant: ['tabular-nums'] },
  hata: { position: 'absolute', left: 20, right: 20, borderRadius: 20, overflow: 'hidden', padding: 14, textAlign: 'center', fontFamily: yazi.orta, fontSize: 15, lineHeight: 21, color: renk.hata, backgroundColor: renk.hataZemin },
});
