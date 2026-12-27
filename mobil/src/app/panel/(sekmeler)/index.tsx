import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { Zil } from '@/bildirim/Zil';
import { DogrulamaKutusu } from '@/panel/DogrulamaKutusu';
import { usePanel } from '@/panel/talepler';
import { DURUM_ADI, NEDENIYLE, NEDEN_ADI, baslangicMs, kayitAcilabilir, type Kapatma, type TakvimKaydi } from '@/rezervasyon/kurallar';
import { sunucuda } from '@/sunucu/kimlik';
import { SatirDugme } from '@/tasarim/form';
import { bildir, sor } from '@/tasarim/Popup';
import { Cizim } from '@/tasarim/simge';
import { Adim, Durum, GelistirmeNotu } from '@/tasarim/parcalar';
import { renk, yazi } from '@/tasarim/tema';
import { GunSeridi } from '@/tesis/GunSeridi';
import { gunListesi, saatYaz } from '@/tesis/saat';
import type { Kort, Tesis } from '@/tesis/tipler';
import { panelServisi, tesisServisi, useSimdi, useVeri } from '@/tesis/veri';

const SAAT_EN = 50;
const ARA = 6;

export default function Takvim() {
  const simdi = useSimdi();
  const { tesisId, talepler } = usePanel();
  const gunler = gunListesi(simdi);
  const [secili, setGun] = useState(gunler[0]);
  const gun = gunler.includes(secili) ? secili : gunler[0];
  const [oncekiler, setOncekiler] = useState(false);
  const { veri, hata, yenile, tazele } = useVeri(`takvim:${tesisId}:${gun}`, async () => {
    const [tesis, kayitlar, kapatmalar, dogrulama] = await Promise.all([tesisServisi.tesis(tesisId), panelServisi.takvim(tesisId, gun), panelServisi.kapatmalar(tesisId, gun), panelServisi.dogrulama(tesisId)]);
    if (!tesis) throw new Error('Tesis bulunamadı');
    return { tesis, kayitlar, kapatmalar, dogrulama };
  });
  // Talepler düzenli sorulduğunda takvim de aynı anda tazelenir.
  useEffect(tazele, [talepler]);

  // Çalışma saatleri sonradan kısaltılsa da dışarıda kalan rezervasyonlar görünür.
  const saatler = veri
    ? [...new Set([...Array.from({ length: veri.tesis.kapanis - veri.tesis.acilis }, (_, i) => veri.tesis.acilis + i), ...veri.kayitlar.map((k) => k.saat)])].sort((a, b) => a - b)
    : [];
  const kortAcSor = (k: Kapatma) =>
    sor(
      'Kortları yeniden aç',
      `${veri?.tesis.kortlar.filter((x) => k.kortIdler.includes(x.id)).map((x) => x.ad).join(', ')}, ${NEDENIYLE[k.neden]} ${saatYaz(k.bas)} - ${k.bit === 24 ? '24:00' : saatYaz(k.bit)} arasında kapalıdır. Kortlar yeniden rezervasyona açılacaktır. Taşınan ve iptal edilen rezervasyonlar değişmez.`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Yeniden aç', onPress: () => panelServisi.kortAc(tesisId, k.id).then(() => { tazele(); bildir('Kortlar yeniden rezervasyona açıldı.'); }, () => sor('İşleminiz tamamlanamadı', 'Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz.')) },
      ],
    );
  const kalan = saatler.filter((s) => simdi < baslangicMs(gun, s + 1));
  const gecmisVar = kalan.length < saatler.length;
  const adet = talepler?.length ?? 0;

  return (
    <Adim baslik="Takvim" sag={<Zil />} aciklama={veri?.tesis.ad ?? ' '}>
      {veri && <DogrulamaKutusu tesisId={tesisId} dogrulama={veri.dogrulama} tazele={tazele} />}
      <GunSeridi gunler={gunler} secili={gun} sec={setGun} simdi={simdi}>
        <View style={s.araclar}>
          {gecmisVar && (
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: oncekiler }} onPress={() => setOncekiler(!oncekiler)} style={({ pressed }) => [s.arac, pressed && { opacity: 0.7 }]}>
              <Cizim ad="gecmis" boy={18} />
              <Text style={s.aracYazi} maxFontSizeMultiplier={1.3}>{oncekiler ? 'Geçmişi gizle' : 'Geçmiş saatler'}</Text>
            </Pressable>
          )}
          <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/panel/kapat', params: { gun } })} style={({ pressed }) => [s.arac, pressed && { opacity: 0.7 }]}>
            <Cizim ad="kapali" boy={18} />
            <Text style={s.aracYazi} maxFontSizeMultiplier={1.3}>Kort kapat</Text>
          </Pressable>
        </View>
      </GunSeridi>

      {adet > 0 && (
        <View style={{ marginBottom: 12 }}>
          <SatirDugme simge="talepler" zemin={renk.bekleme} ad={`${adet} onay talebi yanıt bekliyor`} bas={() => router.navigate('/panel/talepler')} />
        </View>
      )}

      {hata ? (
        <Durum baslik="Takvim yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : !veri ? (
        <Durum />
      ) : (
        <>
          {!oncekiler && kalan.length === 0 ? (
            <Durum baslik="Bugünkü çalışma saatleri sona erdi" metin="Diğer günlerin rezervasyonlarını yukarıdan gün seçerek görüntüleyebilirsiniz." />
          ) : (
            <Cizelge tesis={veri.tesis} kayitlar={veri.kayitlar} kapatmalar={veri.kapatmalar} kapaliBas={kortAcSor} gun={gun} saatler={oncekiler ? saatler : kalan} simdi={simdi} />
          )}
          <Text style={s.ipucu}>Telefonla veya tesiste alınan bir rezervasyonu eklemek için boş bir saate dokununuz.</Text>
          {!sunucuda(tesisId) && <GelistirmeNotu metin="Geliştirme sürümü: ayrıntısı açılmayan kayıtlar örnektir" />}
        </>
      )}
    </Adim>
  );
}

type CizelgeOzellik = { tesis: Tesis; kayitlar: TakvimKaydi[]; kapatmalar: Kapatma[]; kapaliBas: (k: Kapatma) => void; gun: string; saatler: number[]; simdi: number };

function Cizelge({ tesis, kayitlar, kapatmalar, kapaliBas, gun, saatler, simdi }: CizelgeOzellik) {
  const { width } = useWindowDimensions();
  const n = tesis.kortlar.length;
  // Üçten fazla kortta sütunlar daralmaz, çizelge yana kayar; saatler yerinde kalır.
  const en = Math.max(94, (width - 40 - SAAT_EN - ARA * (n - 1)) / n);
  const bul = new Map(kayitlar.map((k) => [`${k.kortId}|${k.saat}`, k]));
  return (
    <View style={{ flexDirection: 'row' }}>
      <View style={{ width: SAAT_EN, gap: ARA }}>
        <View style={s.kortBas} />
        {saatler.map((saat) => (
          <View key={saat} style={s.saatKutu}>
            <Text style={[s.saat, simdi >= baslangicMs(gun, saat) && simdi < baslangicMs(gun, saat + 1) && s.simdiki]} maxFontSizeMultiplier={1.2}>{saatYaz(saat)}</Text>
          </View>
        ))}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: ARA }}>
        {tesis.kortlar.map((kort) => (
          <View key={kort.id} style={{ width: en, gap: ARA }}>
            <View style={s.kortBas}>
              <Text accessibilityRole="header" style={s.kortAd} numberOfLines={1} maxFontSizeMultiplier={1.2}>{kort.ad}</Text>
            </View>
            {saatler.map((saat) => (
              <Hucre key={saat} kort={kort} gun={gun} saat={saat} kayit={bul.get(`${kort.id}|${saat}`)} kapatma={kapatmalar.find((k) => k.kortIdler.includes(kort.id) && saat >= k.bas && saat < k.bit)} kapaliBas={kapaliBas} eklenir={kayitAcilabilir(tesis, gun, saat, simdi)} />
            ))}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

type HucreOzellik = { kort: Kort; gun: string; saat: number; kayit?: TakvimKaydi; kapatma?: Kapatma; kapaliBas: (k: Kapatma) => void; eklenir: boolean };

function Hucre({ kort, gun, saat, kayit, kapatma, kapaliBas, eklenir }: HucreOzellik) {
  const yer = `${saatYaz(saat)}, ${kort.ad}`;
  if (!kayit && kapatma) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={`${yer}, kapalı, ${NEDEN_ADI[kapatma.neden]}`} accessibilityHint="Kortu yeniden açar" onPress={() => kapaliBas(kapatma)} style={({ pressed }) => [s.hucre, s.kapali, pressed && { opacity: 0.6 }]}>
        <Text style={s.ad} numberOfLines={1} maxFontSizeMultiplier={1.2}>Kapalı</Text>
        <Text style={s.not} numberOfLines={1} maxFontSizeMultiplier={1.2}>{NEDEN_ADI[kapatma.neden]}</Text>
      </Pressable>
    );
  }
  if (!kayit) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${yer}, boş`}
        accessibilityHint={eklenir ? 'Rezervasyon ekler' : undefined}
        accessibilityState={{ disabled: !eklenir }}
        disabled={!eklenir}
        onPress={() => router.push({ pathname: '/panel/kayit', params: { kort: kort.id, gun, saat: String(saat) } })}
        style={({ pressed }) => [s.hucre, s.bos, !eklenir && { backgroundColor: 'transparent' }, pressed && { opacity: 0.6 }]}>
        {eklenir && <Text style={s.arti} maxFontSizeMultiplier={1.2}>+</Text>}
      </Pressable>
    );
  }
  const { id, ad, durum, kaynak, ders, tasindi, turnuvaMac } = kayit;
  const acilir = Boolean(id || turnuvaMac);
  const not = durum === 'bekliyor' ? 'Onay bekliyor' : tasindi ? 'Kort değişti' : ders ? 'Ders' : turnuvaMac ? ad.split(' - ').map((x) => x.split(' ').at(-1)).join(' - ') : kaynak === 'telefon' ? 'Tesis kaydı' : null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${yer}, ${ad}, ${ders ? 'ders, ' : turnuvaMac ? 'turnuva maçı, ' : ''}${DURUM_ADI[durum]}`}
      accessibilityState={{ disabled: !acilir }}
      disabled={!acilir}
      onPress={() => (turnuvaMac ? router.push({ pathname: '/panel/turnuva/mac/[id]', params: { id: turnuvaMac } }) : id && router.push({ pathname: '/panel/rezervasyon/[id]', params: { id } }))}
      style={({ pressed }) => [s.hucre, { backgroundColor: durum === 'bekliyor' ? renk.bekleme : durum === 'onayli' ? (ders ? renk.ders : turnuvaMac ? renk.turnuva : renk.lime) : '#E3E3E8' }, pressed && { opacity: 0.75 }]}>
      <Text style={s.ad} numberOfLines={not ? 1 : 2} maxFontSizeMultiplier={1.2}>{turnuvaMac ? 'Turnuva' : ad}</Text>
      {not && <Text style={s.not} numberOfLines={1} maxFontSizeMultiplier={1.2}>{not}</Text>}
    </Pressable>
  );
}

const s = StyleSheet.create({
  araclar: { flexDirection: 'row', gap: 6 },
  kapali: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: '#B9B9C2', borderStyle: 'dashed' },
  arac: { flex: 1, minHeight: 44, borderRadius: 20, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: renk.zemin },
  aracYazi: { fontFamily: yazi.orta, fontSize: 15, color: renk.murekkep },
  kortBas: { height: 32, justifyContent: 'center', alignItems: 'center' },
  kortAd: { fontFamily: yazi.orta, fontSize: 15, color: renk.murekkep },
  saatKutu: { height: 60, justifyContent: 'center' },
  saat: { fontFamily: yazi.normal, fontSize: 15, color: renk.soluk, fontVariant: ['tabular-nums'] },
  /** İçinde bulunulan saat. */
  simdiki: { fontFamily: yazi.orta, color: renk.murekkep },
  hucre: { height: 60, borderRadius: 18, paddingHorizontal: 10, justifyContent: 'center' },
  bos: { alignItems: 'center', backgroundColor: renk.kart },
  arti: { fontFamily: yazi.ince, fontSize: 24, color: '#6F6F79' },
  ad: { fontFamily: yazi.orta, fontSize: 14, lineHeight: 18, color: renk.murekkep },
  not: { fontFamily: yazi.normal, fontSize: 12, lineHeight: 16, color: renk.murekkep },
  ipucu: { marginTop: 16, fontFamily: yazi.normal, fontSize: 15, lineHeight: 22, color: renk.soluk },
});
