import { useKeepAwake } from 'expo-keep-awake';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { geriGit } from '@/tasarim/geri';
import { useOturum } from '@/giris/oturum';
import { AniOzeti } from '@/ani/AniOzeti';
import { KRITIK_ADI, KURAL, ONAY_SURESI_SAAT, acikSetler, kritikSayi, sonucAdi, SURE_UYARISI_MS, formatAdi, macDurumu, macSaati, skorHesapla, sonucDurumu, type MacGorunumu, type Skor, type SonucDurumu, type Taraf } from '@/mac/kurallar';
import { useMacSorulari } from '@/mac/MacSorulari';
import { galip } from '@/mac/sirali';
import { PaylasDugmesi } from '@/rakip/PaylasDugmesi';
import { islemHatasi } from '@/rezervasyon/islem';
import { Liste } from '@/tasarim/grup';
import { BilgiKutusu } from '@/tasarim/BilgiKutusu';
import { useAltBosluk } from '@/tasarim/guvenli';
import { bildir, sor } from '@/tasarim/Popup';
import { Adim, AnaDugme, Durum, Hata, Ikincil, Ok } from '@/tasarim/parcalar';
import { Cizim, type SimgeAdi } from '@/tasarim/simge';
import { renk, yazi } from '@/tasarim/tema';
import { Avatar } from '@/tasarim/form';
import { Vurgu } from '@/tasarim/Vurgu';
import { gunParcala } from '@/tesis/saat';
import { macServisi, useSimdi, useVeri } from '@/tesis/veri';
import { YAYIN_ACIKLAMASI, YayinTercihi, useYayinIzni } from '@/yayin/YayinTercihi';

const YOKLAMA_MS = 3000;
const SONUC_SIMGESI: Record<SonucDurumu, SimgeAdi> = { bekliyor: 'gecmis', onaylandi: 'onay', itiraz: 'uyari', onaysiz: 'bilgi' };
const sureYaz = (ms: number) => {
  const dk = Math.ceil(ms / 60_000);
  return dk < 60 ? `${dk} dk` : `${Math.floor(dk / 60)} sa${dk % 60 ? ` ${dk % 60} dk` : ''}`;
};

export default function MacEkrani() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { kullanici } = useOturum();
  const telefon = kullanici?.telefon ?? '';
  const { veri, hata, yenile, tazele } = useVeri(`mac:${telefon}:${id}`, () => macServisi.mac(telefon, id));
  useEffect(() => {
    const sayac = setInterval(tazele, YOKLAMA_MS);
    return () => clearInterval(sayac);
  }, []);
  if (veri) return <Tahta m={veri} telefon={telefon} ad={kullanici?.ad ?? ''} tazele={tazele} />;
  return (
    <Adim baslik="Maç" aciklama="" geri={geriGit}>
      {hata ? (
        <Durum baslik="Maç bilgileri yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : veri === null ? (
        <Durum baslik="Maç bulunamadı" metin="Bu maçı görüntülemek için maç koduyla katılmanız gerekmektedir." />
      ) : (
        <Durum />
      )}
    </Adim>
  );
}

function Tahta({ m, telefon, ad, tazele }: { m: MacGorunumu; telefon: string; ad: string; tazele: () => void }) {
  const yayinIzni = useYayinIzni();
  useKeepAwake();
  const kenar = useSafeAreaInsets();
  const altBosluk = useAltBosluk();
  const simdi = useSimdi(15_000);
  const [hata, setHata] = useState('');
  // İki oyuncunun sayısı aynı boyda kalsın diye küçük olan oran ikisinde de kullanılır.
  const [oranlar, setOranlar] = useState<[number, number]>([1, 1]);
  const olc = useCallback((t: Taraf, oran: number) => setOranlar((o) => (o[t] === oran ? o : t === 0 ? [oran, o[1]] : [o[0], oran])), []);
  /** Dokunuş hemen görünür, kayıt sırayla arkadan yapılır; art arda dokunuşlar kaybolmaz. */
  const [yerel, setYerel] = useState<string | null>(null);
  const son = useRef<string | null>(null);
  const kuyruk = useRef<Promise<unknown>>(Promise.resolve());
  const bekleyen = useRef(0);
  useEffect(() => {
    if (bekleyen.current > 0) return;
    son.current = null;
    setYerel(null);
  }, [m]);

  const sayilar = yerel ?? m.sayilar;
  const durum = macDurumu({ ...m, sayilar }, simdi);
  useMacSorulari({ m, telefon, ad, tazele, acik: durum === 'devam' || sonucDurumu({ ...m, sayilar }, simdi) === 'bekliyor' });
  const skor = skorHesapla(m.format, m.ilkServis, sayilar);
  /** Yarıda kalan maçın galibi önde olan oyuncudur. */
  const galipNo = galip({ ...m, sayilar });
  const yaz = (degistir: (onceki: string) => string) => {
    const onceki = son.current ?? m.sayilar;
    const yeni = degistir(onceki);
    son.current = yeni;
    setYerel(yeni);
    setHata('');
    bekleyen.current += 1;
    kuyruk.current = kuyruk.current
      .then(() => macServisi.skorYaz(telefon, m.id, onceki, yeni))
      .catch((e) => setHata(islemHatasi(e)))
      .finally(() => {
        bekleyen.current -= 1;
        if (bekleyen.current === 0) tazele();
      });
  };
  const ekle = (t: Taraf) => yaz((x) => (skorHesapla(m.format, m.ilkServis, x).kazanan === null ? x + t : x));
  const geriAl = () => yaz((x) => x.slice(0, -1));
  const bitirSor = () =>
    sor('Maçı bitir', `Maç, mevcut skorla kaydedilecek ve yeni sayı girilemeyecektir.${sayilar === '' ? '' : galipNo === null ? ' Oyun sayısı eşit olduğu için maç berabere sayılacaktır.' : ` Galip sayılacak oyuncu: ${m.oyuncular[galipNo]}.`}`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Maçı bitir', style: 'destructive', onPress: () => kuyruk.current.then(() => macServisi.bitir(telefon, m.id)).catch((e) => setHata(islemHatasi(e))).finally(tazele) },
    ]);

  const yayinSor = () => {
    const acik = m.yayin?.ben;
    if (!acik && !yayinIzni()) return;
    const degis = () => macServisi.yayinla(telefon, m.id, !acik).then(() => bildir(acik ? 'Skor yayından kaldırılmıştır.' : 'Skor yayınlanmaktadır.')).catch((e) => setHata(islemHatasi(e))).finally(tazele);
    sor(acik ? 'Yayını kaldır' : 'Skoru yayınla', acik ? 'Adınız, canlı skorlar sayfasından kaldırılacaktır.' : YAYIN_ACIKLAMASI, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: acik ? 'Kaldır' : 'Yayınla', onPress: () => void degis() },
    ]);
  };

  if (durum !== 'devam') {
    const kazanan = skor.kazanan;
    const sonuc = sonucDurumu({ ...m, sayilar }, simdi);
    const yanitla = (yanit: 'onaylandi' | 'itiraz') => macServisi.sonucYanitla(telefon, m.id, sayilar, yanit).then(() => setHata('')).catch((e) => setHata(islemHatasi(e))).finally(tazele);
    const itirazSor = () =>
      sor('Sonuca itiraz et', `Sonucun doğru olmadığı ${m.sirali ? 'diğer oyunculara' : 'maçı başlatan kişiye'} bildirilecektir. İtirazınızı daha sonra onaya çevirebilirsiniz.`, [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'İtiraz et', style: 'destructive', onPress: () => yanitla('itiraz') },
      ]);
    const siralama = () => m.sirali && router.dismissTo({ pathname: '/sirali/[id]', params: { id: m.sirali } });
    const rakipSec = m.sahibi && sonuc === 'bekliyor' && !m.rakipBelirli;
    const geriAlinir = kazanan !== null && m.giriyor && !m.bitirildi && (sonuc === 'bekliyor' || sonuc === 'itiraz');
    const yenidenAcilir = !geriAlinir && (m.sahibi || (m.sirali !== null && m.giriyor)) && (sonuc === 'bekliyor' || sonuc === 'itiraz');
    const yenidenAc = () => macServisi.yenidenAc(telefon, m.id).then(() => setHata('')).catch((e) => setHata(islemHatasi(e))).finally(tazele);
    const aciklama = !sonuc ? '' : sonuc === 'bekliyor' ? (m.rakibi ? 'Maçın sonucunu kontrol ederek onaylayınız.' : rakipSec ? 'Sonucun onaylanabilmesi için rakibinizi belirtiniz.' : m.sirali ? (galipNo === null ? 'Maç berabere sayılmıştır.' : 'Sonucu, maçı kaybeden oyuncu onaylar.') : m.rakipBelirli ? 'Sonuç, rakibin onayına sunulmuştur.' : 'Maçı başlatan kişi henüz rakibi belirtmemiştir.') : sonuc === 'onaysiz' ? `Sonuç ${ONAY_SURESI_SAAT} saat içinde onaylanmamıştır.` : sonuc === 'itiraz' ? m.rakibi ? `İtirazınız ${m.sirali ? 'diğer oyunculara' : 'maçı başlatan kişiye'} bildirilmiştir. Sonucu daha sonra onaylayabilirsiniz.` : `${m.onaylayanAd ?? 'Rakip'}, sonucun doğru olmadığını bildirmiştir.${geriAlinir || yenidenAcilir ? ' Skoru düzelterek yeniden onaya sunabilirsiniz.' : ''}` : 'Sonuç her iki oyuncu tarafından kabul edilmiştir.';
    return (
      <Adim
        baslik="Maç sonucu"
        aciklama={`${formatAdi(m.format)}, ${gunParcala(m.yer.gun).uzun} ${macSaati(m)}`}
        geri={geriGit}
        alt={
          <Liste>
            <Hata metin={hata} />
            {m.rakibi && (sonuc === 'bekliyor' || sonuc === 'itiraz') && <AnaDugme simge="onay" ad="Sonucu onayla" bas={() => yanitla('onaylandi')} />}
            {m.rakibi && sonuc === 'bekliyor' && <Ikincil tehlikeli ad="Sonuca itiraz et" bas={itirazSor} />}
            {m.sirali && (m.rakibi && sonuc === 'bekliyor' ? <Ikincil ad="Sıralamaya dön" bas={siralama} /> : <AnaDugme ad="Sıralamaya dön" bas={siralama} />)}
            {rakipSec && <AnaDugme ad="Rakibi belirt" bas={() => router.push({ pathname: '/mac-yetki/[id]', params: { id: m.id } })} />}
            {geriAlinir && <Ikincil ad="Son sayıyı geri al" bas={geriAl} />}
            {yenidenAcilir && <Ikincil ad="Skoru düzelt" bas={yenidenAc} />}
          </Liste>
        }>
        <Sonuc skor={skor} oyuncular={m.oyuncular} galipNo={galipNo} />
        {sonuc && <Vurgu simge={SONUC_SIMGESI[sonuc]} zemin={sonuc === 'itiraz' ? renk.hataZemin : sonuc === 'bekliyor' ? renk.bekleme : renk.kart} bosluk={12} baslik={sonucAdi(sonuc, m.rakibi, m.onaylayanAd)} metin={aciklama} />}
        {sayilar !== '' && <Dagilim sayilar={sayilar} oyuncular={m.oyuncular} />}
        <AniOzeti telefon={telefon} macId={m.id} />
        {m.yayin && sonuc && sonuc !== 'itiraz' && <View style={{ marginBottom: 12 }}><YayinTercihi m={m} telefon={telefon} tazele={tazele} /></View>}
        <BilgiKutusu satirlar={m.basladi ? [['Yer', m.yer.tesisAd]] : [['Tesis', m.yer.tesisAd], ['Kort', m.yer.kortAd]]} />
        {sonuc && sonuc !== 'itiraz' && <View style={{ marginTop: 12 }}><PaylasDugmesi telefon={telefon} macId={m.id} sonuc={sonuc} /></View>}
      </Adim>
    );
  }

  /** Rezervasyonsuz maçta kort süresi bilinmediği için geçen süre gösterilir. */
  const gecen = m.basladi === undefined ? null : Math.max(0, simdi - m.basladi);
  const kalan = gecen === null ? m.sureSonu - simdi : Infinity;
  const kritik = kritikSayi(m.format, m.ilkServis, sayilar);
  const esit = !skor.tiebreak && skor.puan[0] === '40' && skor.puan[1] === '40';
  return (
    <View style={{ flex: 1, paddingTop: kenar.top + 8, paddingBottom: altBosluk, paddingHorizontal: 12, gap: 8, backgroundColor: renk.zemin }}>
      {/* Hızlı dokunuşta kenardan kaydırma ekranı kapatmasın. */}
      <Stack.Screen options={{ gestureEnabled: !m.giriyor }} />
      <View style={s.ust}>
        <Pressable accessibilityRole="button" accessibilityLabel="Geri" onPress={geriGit} style={({ pressed }) => [s.yuvarlak, pressed && s.basili]}><Ok geri /></Pressable>
        <View style={{ flex: 1 }}>
          <Text accessibilityRole="header" style={s.baslik} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} maxFontSizeMultiplier={1.2}>{formatAdi(m.format)}</Text>
          <Text style={s.soluk} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} maxFontSizeMultiplier={1.1}>{m.giriyor ? 'Skor yetkisi sizde' : `Skoru giren: ${m.girenAd}`}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Anı çek" onPress={() => router.push({ pathname: '/ani-cek/[mac]', params: { mac: m.id } })} style={({ pressed }) => [s.yuvarlak, pressed && s.basili]}><Cizim ad="kamera" boy={23} /></Pressable>
        {/* Maçı başlatan kişi bu tercihi Paylaş sayfasında bulur. */}
        {m.yayin && !m.sahibi && <Pressable accessibilityRole="button" accessibilityLabel={m.yayin.ben ? 'Skor yayınlanıyor. Yayını kaldırmak için dokununuz.' : 'Skoru yayınla'} onPress={yayinSor} style={({ pressed }) => [s.yuvarlak, m.yayin?.ben && { backgroundColor: renk.lime }, pressed && s.basili]}><Cizim ad="yayin" boy={23} /></Pressable>}
        {m.sahibi && (
          <Pressable accessibilityRole="button" accessibilityLabel="Maçı paylaş ve skor yetkisi ver" onPress={() => router.push({ pathname: '/mac-yetki/[id]', params: { id: m.id } })} style={({ pressed }) => [s.hap, pressed && s.basili]}>
            <Cizim ad="kisiler" boy={20} renk="#FFFFFF" />
            <Text style={s.hapYazi} maxFontSizeMultiplier={1.1}>Paylaş</Text>
          </Pressable>
        )}
      </View>
      <View style={{ flex: 1 }}>
        <Yari t={0} oran={Math.min(...oranlar)} olc={olc} skor={skor} ad={m.oyuncular[0]} kritik={kritik?.taraf === 0 ? KRITIK_ADI[kritik.tur] : undefined} bas={m.giriyor ? () => ekle(0) : undefined} />
        <View style={s.serit}>
          <Text style={s.seritYazi} maxFontSizeMultiplier={1.2}>{skor.tiebreak ? 'Tie-break' : esit ? 'Eşitlik' : KURAL[m.format].set > 1 ? `${skor.setler.length + 1}. set` : `${skor.oyun[0] + skor.oyun[1] + 1}. oyun`}</Text>
          {skor.setler.map((x, i) => <Text key={i} style={s.onceki} maxFontSizeMultiplier={1.2} accessibilityLabel={`${i + 1}. set ${x.join('-')}`}>{x.join('-')}</Text>)}
          <Text
            accessibilityLiveRegion={kalan <= SURE_UYARISI_MS ? 'polite' : 'none'}
            accessibilityLabel={gecen !== null ? `Maç ${sureYaz(gecen)} önce başlamıştır.` : kalan > 0 ? `Kort süresinin bitmesine ${sureYaz(kalan)} kalmıştır.` : 'Kort kullanım süresi sona ermiştir.'}
            style={[s.sure, kalan <= SURE_UYARISI_MS && s.sureAz]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
            maxFontSizeMultiplier={1.1}>
            {gecen !== null ? `Geçen süre: ${sureYaz(gecen)}` : kalan > 0 ? `Kalan süre: ${sureYaz(kalan)}` : 'Kort süresi doldu'}
          </Text>
        </View>
        <Yari t={1} oran={Math.min(...oranlar)} olc={olc} skor={skor} ad={m.oyuncular[1]} kritik={kritik?.taraf === 1 ? KRITIK_ADI[kritik.tur] : undefined} bas={m.giriyor ? () => ekle(1) : undefined} />
      </View>
      <Hata metin={hata} />
      {m.giriyor && sayilar.length === 0 && <Text style={[s.soluk, { textAlign: 'center' }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>Sayıyı kazanan oyuncunun alanına dokununuz.</Text>}
      {(m.giriyor || m.sahibi) && (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {m.giriyor && sayilar.length > 0 && <View style={{ flex: 1 }}><Ikincil simge="geri" ad="Geri al" bas={geriAl} /></View>}
          {(m.sahibi || m.sirali) && <View style={{ flex: 1 }}><Ikincil ad="Maçı bitir" bas={bitirSor} /></View>}
        </View>
      )}
    </View>
  );
}

/** Sayının en büyük ölçüsü; kart kısaldıkça orantılı küçülür. */
const PUAN = { yazi: 140, satir: 152, aralik: -8 };

/** Değişen sayı kısa bir büyüme hareketiyle gösterilir. */
function Puan({ deger, oran }: { deger: string; oran: number }) {
  const [olcek] = useState(() => new Animated.Value(1));
  const ilk = useRef(true);
  useEffect(() => {
    if (ilk.current) {
      ilk.current = false;
      return;
    }
    let iptal = false;
    AccessibilityInfo.isReduceMotionEnabled().then((az) => {
      if (az || iptal) return;
      olcek.setValue(0.88);
      Animated.spring(olcek, { toValue: 1, speed: 28, bounciness: 7, useNativeDriver: true }).start();
    });
    return () => {
      iptal = true;
    };
  }, [deger]);
  return (
    <Animated.View style={{ transform: [{ scale: olcek }], transformOrigin: 'right bottom' }}>
      <Text style={[s.puan, { fontSize: PUAN.yazi * oran, lineHeight: PUAN.satir * oran, letterSpacing: PUAN.aralik * oran }]} numberOfLines={1} maxFontSizeMultiplier={1}>{deger}</Text>
    </Animated.View>
  );
}

function Yari({ t, skor, ad, kritik, oran, olc, bas }: { t: Taraf; skor: Skor; ad: string; kritik?: string; oran: number; /** Karta sığan sayı oranını bildirir. */ olc: (t: Taraf, oran: number) => void; bas?: () => void }) {
  const servis = skor.servis === t;
  const [boy, setBoy] = useState(0);
  const [ustBoy, setUstBoy] = useState(0);
  const dolgu = t === 0 ? s.yariIlk : s.yariSon;
  // Küçük ekranda, uzun adda ve büyük yazıda sayı kartın dışına taşmasın.
  const sigan = boy && ustBoy ? Math.min(1, Math.max(0.6, (boy - dolgu.paddingTop - dolgu.paddingBottom - ustBoy) / PUAN.satir)) : 1;
  useEffect(() => olc(t, sigan), [t, sigan, olc]);
  const setler = skor.setler.map((x) => x[t]).join(' ');
  return (
    <Pressable
      accessibilityRole={bas ? 'button' : undefined}
      accessible
      accessibilityLabel={`${ad}, ${servis ? 'servis atıyor, ' : ''}${kritik ? `${kritik}, ` : ''}${setler ? `setler ${setler}, ` : ''}oyun ${skor.oyun[t]}, sayı ${skor.puan[t]}`}
      accessibilityHint={bas ? 'Sayıyı bu oyuncuya yazar' : undefined}
      disabled={!bas}
      onPress={bas}
      onLayout={(e) => setBoy(e.nativeEvent.layout.height)}
      style={({ pressed }) => [s.yari, dolgu, pressed && s.basili]}>
      <View style={s.yariUst} onLayout={(e) => setUstBoy(e.nativeEvent.layout.height)}>
        <Avatar ad={ad} boy={44} zemin={t === 0 ? renk.kart : renk.zemin} />
        <Text style={s.ad} numberOfLines={2} maxFontSizeMultiplier={1.2}>{ad}</Text>
        {servis && (
          <View style={s.servis}>
            <Cizim ad="top" boy={16} renk={renk.lime} />
            <Text style={s.servisYazi} maxFontSizeMultiplier={1.2}>Servis</Text>
          </View>
        )}
      </View>
      <View style={s.yariAlt}>
        <View>
          {kritik && <Text style={s.kritik} maxFontSizeMultiplier={1.2}>{kritik}</Text>}
          <View style={s.oyunlar}>
            <Text style={s.oyun} maxFontSizeMultiplier={1.1}>{skor.oyun[t]}</Text>
            <Text style={s.etiket} maxFontSizeMultiplier={1.2}>Oyun</Text>
          </View>
        </View>
        <Puan deger={skor.puan[t]} oran={oran} />
      </View>
    </Pressable>
  );
}

function Sonuc({ skor, oyuncular, galipNo }: { skor: Skor; oyuncular: [string, string]; galipNo: Taraf | null }) {
  const setler = acikSetler(skor);
  return (
    <View style={s.sonuc}>
      <View style={s.kazanan} accessible>
        <View style={s.kupa}><Cizim ad={galipNo === null ? 'top' : 'kupa'} boy={26} renk={renk.lime} /></View>
        <View style={{ flex: 1 }}>
          <Text style={s.etiket}>{galipNo === null ? 'Maç sona erdi' : 'Kazanan'}</Text>
          <Text style={s.kazananAd} maxFontSizeMultiplier={1.3}>{galipNo === null ? 'Berabere' : oyuncular[galipNo]}</Text>
        </View>
      </View>
      <View style={s.sonucTablo}>
        {([0, 1] as const).map((t) => (
          <View key={t} style={[s.sonucSatir, t === 1 && s.sonucCizgi]} accessible accessibilityLabel={`${oyuncular[t]}: ${setler.map((x) => x[t]).join(', ')}`}>
            <Text style={[s.sonucAd, galipNo !== null && galipNo !== t && { fontFamily: yazi.normal, color: renk.soluk }]} numberOfLines={2}>{oyuncular[t]}</Text>
            {setler.map((x, i) => <Text key={i} style={[s.sonucSayi, x[t] < x[1 - t] && { color: renk.soluk }]} maxFontSizeMultiplier={1.2}>{x[t]}</Text>)}
          </View>
        ))}
      </View>
    </View>
  );
}

/** Maç boyunca iki oyuncunun kazandığı sayılar. */
function Dagilim({ sayilar, oyuncular }: { sayilar: string; oyuncular: [string, string] }) {
  const ilk = [...sayilar].filter((x) => x === '0').length;
  const adet = [ilk, sayilar.length - ilk];
  return (
    <View style={s.dagilim} accessible accessibilityLabel={`Kazanılan sayılar: ${oyuncular[0]} ${adet[0]}, ${oyuncular[1]} ${adet[1]}`}>
      <Text style={s.soluk}>Kazanılan sayılar</Text>
      <View style={s.dagilimSatir}>
        {adet.map((n, i) => <Text key={i} style={s.dagilimSayi} maxFontSizeMultiplier={1.2}>{n}</Text>)}
      </View>
      <View style={s.cubuk}>
        {adet.map((n, i) => n > 0 && <View key={i} style={{ flex: n, borderRadius: 5, backgroundColor: i === 0 ? renk.lime : renk.murekkep }} />)}
      </View>
      <View style={s.dagilimSatir}>
        {oyuncular.map((ad, i) => <Text key={i} style={[s.dagilimAd, i === 1 && { textAlign: 'right' }]}>{ad}</Text>)}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  ust: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 8 },
  yuvarlak: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.kart },
  basili: { opacity: 0.7 },
  baslik: { fontFamily: yazi.orta, fontSize: 19, lineHeight: 24, color: renk.murekkep },
  soluk: { fontFamily: yazi.normal, fontSize: 15, lineHeight: 21, color: renk.soluk },
  hap: { minHeight: 48, borderRadius: 24, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: renk.murekkep },
  hapYazi: { fontFamily: yazi.orta, fontSize: 15, color: '#FFFFFF' },
  yari: { flex: 1, borderRadius: 36, paddingHorizontal: 18, justifyContent: 'space-between' },
  /* Ortadaki şerit iki alanın kenarına biner. */
  yariIlk: { paddingTop: 16, paddingBottom: 32, backgroundColor: renk.lime },
  yariSon: { paddingTop: 38, paddingBottom: 12, backgroundColor: renk.kart },
  yariUst: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  yariAlt: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  serit: { zIndex: 1, minHeight: 52, marginVertical: -22, marginHorizontal: 14, borderRadius: 26, paddingLeft: 18, paddingRight: 6, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: renk.murekkep },
  seritYazi: { fontFamily: yazi.orta, fontSize: 16, lineHeight: 22, color: '#FFFFFF' },
  onceki: { fontFamily: yazi.normal, fontSize: 16, lineHeight: 22, color: '#C9C9D1', fontVariant: ['tabular-nums'] },
  sure: { overflow: 'hidden', flexShrink: 1, marginLeft: 'auto', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 9, fontFamily: yazi.normal, fontSize: 15, lineHeight: 21, color: '#FFFFFF', fontVariant: ['tabular-nums'] },
  sureAz: { fontFamily: yazi.orta, backgroundColor: renk.bekleme, color: renk.murekkep },
  ad: { flex: 1, fontFamily: yazi.orta, fontSize: 20, lineHeight: 25, letterSpacing: -0.3, color: renk.murekkep },
  servis: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 17, paddingLeft: 9, paddingRight: 13, height: 34, backgroundColor: renk.murekkep },
  servisYazi: { fontFamily: yazi.orta, fontSize: 14, color: '#FFFFFF' },
  kritik: { overflow: 'hidden', marginBottom: 6, alignSelf: 'flex-start', borderRadius: 14, paddingHorizontal: 11, paddingVertical: 5, backgroundColor: renk.murekkep, fontFamily: yazi.orta, fontSize: 14, lineHeight: 19, color: '#FFFFFF' },
  etiket: { fontFamily: yazi.normal, fontSize: 15, lineHeight: 20, color: renk.murekkep },
  oyunlar: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  oyun: { fontFamily: yazi.ince, fontSize: 60, lineHeight: 64, letterSpacing: -2, paddingRight: 4, color: renk.murekkep, fontVariant: ['tabular-nums'] },
  puan: { fontFamily: yazi.ince, /* Negatif aralık son rakamı kırpmasın. */ paddingRight: 12, marginRight: -4, color: renk.murekkep, fontVariant: ['tabular-nums'] },
  sonuc: { marginBottom: 12, borderRadius: 32, padding: 12, gap: 14, backgroundColor: renk.lime },
  kazanan: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 2, paddingRight: 6 },
  kupa: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.murekkep },
  kazananAd: { fontFamily: yazi.orta, fontSize: 25, lineHeight: 31, letterSpacing: -0.5, color: renk.murekkep },
  sonucTablo: { borderRadius: 24, paddingHorizontal: 16, paddingVertical: 4, backgroundColor: renk.kart },
  sonucSatir: { minHeight: 70, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 6 },
  sonucCizgi: { borderTopWidth: 1, borderTopColor: renk.cizgi },
  sonucAd: { flex: 1, fontFamily: yazi.orta, fontSize: 18, lineHeight: 24, color: renk.murekkep },
  dagilim: { marginBottom: 12, borderRadius: 28, padding: 18, gap: 8, backgroundColor: renk.kart },
  dagilimSatir: { flexDirection: 'row', justifyContent: 'space-between', gap: 16 },
  dagilimSayi: { fontFamily: yazi.ince, fontSize: 40, lineHeight: 46, letterSpacing: -1, color: renk.murekkep, fontVariant: ['tabular-nums'] },
  dagilimAd: { flex: 1, fontFamily: yazi.orta, fontSize: 15, lineHeight: 21, color: renk.murekkep },
  cubuk: { flexDirection: 'row', gap: 3, height: 10 },
  sonucSayi: { minWidth: 32, textAlign: 'right', fontFamily: yazi.ince, fontSize: 48, lineHeight: 54, color: renk.murekkep, fontVariant: ['tabular-nums'] },
});
