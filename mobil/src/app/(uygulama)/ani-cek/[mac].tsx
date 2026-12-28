import { CameraView, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import { useKeepAwake } from 'expo-keep-awake';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { KoyuDugme } from '@/ani/KoyuDugme';
import { aniDosyasiSil, aniSakla, aniYolu } from '@/ani/dosya';
import { EN_COK_ANI, EN_UZUN_VIDEO_SN, sureYazisi, type AniTuru, type MacAnilari } from '@/ani/kurallar';
import { useOturum } from '@/giris/oturum';
import { islemHatasi } from '@/rezervasyon/islem';
import { GirisHatasi } from '@/giris/servis';
import { RezervasyonHatasi, type Kisi } from '@/rezervasyon/kurallar';
import { geriGit } from '@/tasarim/geri';
import { useAltBosluk } from '@/tasarim/guvenli';
import { Adim, Durum } from '@/tasarim/parcalar';
import { Cizim } from '@/tasarim/simge';
import { renk, yazi } from '@/tasarim/tema';
import { aniServisi, useVeri } from '@/tesis/veri';

export default function AniCek() {
  const { mac } = useLocalSearchParams<{ mac: string }>();
  const { kullanici } = useOturum();
  const telefon = kullanici?.telefon ?? '';
  const [izin, izinIste] = useCameraPermissions();
  const { veri, hata, yenile, tazele } = useVeri(`ani-cek:${telefon}:${mac}`, () => aniServisi.mac(telefon, mac));
  if (kullanici && veri && izin?.granted && (veri.kalan > 0 || veri.anilar.length >= EN_COK_ANI)) return <Kamera m={veri} kisi={{ telefon, ad: kullanici.ad }} tazele={tazele} />;
  return (
    <Adim baslik="Anı çek" aciklama="" geri={geriGit}>
      {hata ? (
        <Durum baslik="Maç bilgileri yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : veri === undefined || !izin ? (
        <Durum />
      ) : !veri ? (
        <Durum baslik="Maç bulunamadı" metin="Anı çekebilmek için maça katılmanız gerekmektedir." />
      ) : veri.kalan === 0 ? (
        <Durum simge="kamera" baslik="Çekim yapılamıyor" metin="Bu maç için çekim süresi sona ermiş veya çekim sınırına ulaşılmıştır." />
      ) : izin.canAskAgain ? (
        <Durum simge="kamera" baslik="Kamera izni gerekiyor" metin="Çektiğiniz fotoğraf ve videolar maçın oyuncularına gösterilir. Çekimden önce sahadakilerin onayını alınız." dugme="Devam et" bas={() => void izinIste()} />
      ) : (
        <Durum simge="kamera" baslik="Kamera izni kapalı" metin="Fotoğraf ve video çekebilmek için telefonunuzun ayarlarından kameraya izin veriniz." dugme="Ayarları aç" bas={() => void Linking.openSettings()} />
      )}
    </Adim>
  );
}

function Kamera({ m, kisi, tazele }: { m: MacAnilari; kisi: Kisi; tazele: () => void }) {
  useKeepAwake();
  const kenar = useSafeAreaInsets();
  const altBosluk = useAltBosluk();
  const kamera = useRef<CameraView>(null);
  const [mikrofon, mikrofonIste] = useMicrophonePermissions();
  const [tur, setTur] = useState<AniTuru>('foto');
  const [yon, setYon] = useState<'back' | 'front'>('back');
  const [hazir, setHazir] = useState(false);
  const [mesgul, setMesgul] = useState(false);
  /** Kaydın başladığı an. */
  const [kayit, setKayit] = useState<number | null>(null);
  const [gecen, setGecen] = useState(0);
  const [uyari, setUyari] = useState('');
  // Hazır bildirimi gelmezse düğme kapalı kalmasın; kamera açılmadıysa çekim hatası gösterilir.
  useEffect(() => {
    const sayac = setTimeout(() => setHazir(true), 2500);
    return () => clearTimeout(sayac);
  }, []);
  useEffect(() => {
    if (kayit === null) return;
    const sayac = setInterval(() => setGecen((Date.now() - kayit) / 1000), 250);
    return () => clearInterval(sayac);
  }, [kayit]);

  const sakla = async (uri: string, sure?: number) => {
    const dosya = await aniSakla(uri);
    try {
      await aniServisi.ekle(kisi, m.macId, { tur, dosya, sure });
    } catch (e) {
      aniDosyasiSil(dosya);
      throw e;
    }
  };
  const cek = async () => {
    if (kayit !== null) return kamera.current?.stopRecording();
    if (mesgul || !kamera.current) return;
    setMesgul(true);
    setUyari('');
    try {
      if (tur === 'foto') {
        const foto = await kamera.current.takePictureAsync({ quality: 0.7 });
        await sakla(foto.uri);
      } else {
        const bas = Date.now();
        setGecen(0);
        setKayit(bas);
        const video = await kamera.current.recordAsync({ maxDuration: EN_UZUN_VIDEO_SN }).finally(() => setKayit(null));
        if (!video) throw new Error('Video kaydedilemedi');
        await sakla(video.uri, (Date.now() - bas) / 1000);
      }
    } catch (e) {
      console.warn('Çekim yapılamadı', e);
      setUyari(e instanceof RezervasyonHatasi || e instanceof GirisHatasi ? islemHatasi(e) : tur === 'foto' ? 'Fotoğraf çekilemedi. Lütfen tekrar deneyiniz.' : 'Video kaydedilemedi. Lütfen tekrar deneyiniz.');
    } finally {
      setMesgul(false);
      tazele();
    }
  };
  const turSec = async (yeni: AniTuru) => {
    setUyari('');
    if (yeni === 'video' && !mikrofon?.granted) {
      const sonuc = await mikrofonIste();
      if (!sonuc.granted) setUyari('Mikrofon izni bulunmadığı için video sessiz kaydedilecektir.');
    }
    setTur(yeni);
  };
  const son = m.anilar.at(-1);
  const kayitta = kayit !== null;
  const dolu = m.kalan === 0;
  return (
    <View style={s.zemin}>
      <StatusBar style="light" />
      <CameraView
        ref={kamera}
        style={StyleSheet.absoluteFill}
        mode={tur === 'foto' ? 'picture' : 'video'}
        facing={yon}
        mute={!mikrofon?.granted}
        videoQuality="720p"
        onCameraReady={() => setHazir(true)}
        onMountError={() => setUyari('Kamera açılamadı. Lütfen sayfayı kapatıp tekrar deneyiniz.')}
      />
      <View style={[s.ust, { top: kenar.top + 8 }]}>
        <KoyuDugme ad="Kapat" simge="carpi" pasif={kayitta} bas={geriGit} />
        <Text style={[s.sayac, kayitta && { backgroundColor: renk.hata }]} maxFontSizeMultiplier={1.2} accessibilityLabel={kayitta ? 'Kayıt sürüyor' : `${EN_COK_ANI - m.kalan} çekim yapıldı, ${m.kalan} çekim hakkı kaldı`}>
          {kayitta ? `${sureYazisi(gecen)} / ${sureYazisi(EN_UZUN_VIDEO_SN)}` : `${EN_COK_ANI - m.kalan} / ${EN_COK_ANI}`}
        </Text>
        <View style={{ width: 48 }} />
      </View>
      <View style={[s.alt, { paddingBottom: altBosluk }]}>
        {(uyari !== '' || dolu) && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={s.uyari}>{uyari || 'Bu maç için çekim sınırına ulaşılmıştır.'}</Text>}
        {!kayitta && (
          <View style={s.turler} accessibilityRole="radiogroup">
            {(['foto', 'video'] as const).map((t) => (
              <Pressable key={t} accessibilityRole="radio" accessibilityState={{ checked: tur === t }} disabled={mesgul} onPress={() => void turSec(t)} style={[s.tur, tur === t && { backgroundColor: renk.lime }]}>
                <Text style={[s.turYazi, tur === t && { color: renk.murekkep }]} maxFontSizeMultiplier={1.2}>{t === 'foto' ? 'Fotoğraf' : 'Video'}</Text>
              </Pressable>
            ))}
          </View>
        )}
        <View style={s.dugmeler}>
          {son && !kayitta ? (
            <Pressable accessibilityRole="button" accessibilityLabel={`Maç anılarını aç, ${m.anilar.length} çekim`} onPress={() => router.replace({ pathname: '/anilar', params: { mac: m.macId } })} style={({ pressed }) => [s.son, pressed && { opacity: 0.7 }]}>
              {son.tur === 'foto' ? <Image source={{ uri: aniYolu(son.dosya) }} style={StyleSheet.absoluteFill} /> : <Cizim ad="oynat" boy={24} renk="#FFFFFF" />}
            </Pressable>
          ) : <View style={{ width: 60 }} />}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={kayitta ? 'Kaydı bitir' : tur === 'foto' ? 'Fotoğraf çek' : 'Kaydı başlat'}
            disabled={!hazir || dolu || (mesgul && !kayitta)}
            onPress={() => void cek()}
            style={({ pressed }) => [s.deklansor, (pressed || !hazir || dolu) && { opacity: 0.6 }]}>
            {mesgul && !kayitta ? <ActivityIndicator color="#FFFFFF" /> : <View style={[s.ic, tur === 'video' && { backgroundColor: '#E5382C' }, kayitta && s.dur]} />}
          </Pressable>
          <KoyuDugme boy={60} ad="Kamerayı çevir" simge="degistir" pasif={mesgul} bas={() => setYon((y) => (y === 'back' ? 'front' : 'back'))} />
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  zemin: { flex: 1, backgroundColor: renk.murekkep },
  ust: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sayac: { overflow: 'hidden', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 7, backgroundColor: 'rgba(20,20,22,0.6)', fontFamily: yazi.orta, fontSize: 15, lineHeight: 20, color: '#FFFFFF', fontVariant: ['tabular-nums'] },
  alt: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 24, gap: 20, alignItems: 'center' },
  uyari: { overflow: 'hidden', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10, textAlign: 'center', backgroundColor: renk.bekleme, fontFamily: yazi.orta, fontSize: 15, lineHeight: 21, color: renk.murekkep },
  turler: { flexDirection: 'row', borderRadius: 26, padding: 4, backgroundColor: 'rgba(20,20,22,0.6)' },
  tur: { minHeight: 44, borderRadius: 22, paddingHorizontal: 20, justifyContent: 'center' },
  turYazi: { fontFamily: yazi.orta, fontSize: 16, color: '#FFFFFF' },
  dugmeler: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  son: { overflow: 'hidden', width: 60, height: 60, borderRadius: 20, borderWidth: 2, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', backgroundColor: renk.murekkep },
  deklansor: { width: 84, height: 84, borderRadius: 42, borderWidth: 4, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  ic: { width: 66, height: 66, borderRadius: 33, backgroundColor: '#FFFFFF' },
  dur: { width: 32, height: 32, borderRadius: 8 },
});
