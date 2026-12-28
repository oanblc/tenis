import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { yuzde, type Doluluk, type OzetDonemi, type TesisOzeti } from '@/panel/ozet';
import { usePanel } from '@/panel/talepler';
import { sunucuda } from '@/sunucu/kimlik';
import { BilgiKutusu } from '@/tasarim/BilgiKutusu';
import { Bolum, Bolumler, Cipler } from '@/tasarim/form';
import { geriGit } from '@/tasarim/geri';
import { Adim, Durum, GelistirmeNotu } from '@/tasarim/parcalar';
import { renk, yazi } from '@/tasarim/tema';
import { Olcumler } from '@/tasarim/Vurgu';
import { aralikYaz, gunAraligi, tl } from '@/tesis/saat';
import { panelServisi, useVeri } from '@/tesis/veri';

const DONEMLER: { deger: OzetDonemi; ad: string }[] = [{ deger: 'gecen7', ad: 'Son 7 gün' }, { deger: 'gecen30', ad: 'Son 30 gün' }, { deger: 'gelecek7', ad: 'Gelecek 7 gün' }];
const GUNLER = [['Pzt', 'Pazartesi'], ['Sal', 'Salı'], ['Çar', 'Çarşamba'], ['Per', 'Perşembe'], ['Cum', 'Cuma'], ['Cmt', 'Cumartesi'], ['Paz', 'Pazar']];
const oran = (d: Doluluk) => `%${yuzde(d)}`;

/** Tesisin doluluğu ve rezervasyonlardan doğan ücretler. */
export default function Ozet() {
  const { tesisId } = usePanel();
  const [donem, setDonem] = useState<OzetDonemi>('gecen7');
  const { veri: o, hata, yenile } = useVeri(`ozet:${tesisId}:${donem}`, () => panelServisi.ozet(tesisId, donem));
  return (
    <Adim baslik="Doluluk ve gelir" aciklama={o ? gunAraligi(o.bas, o.bit) : ' '} geri={geriGit}>
      <View style={{ marginBottom: 16 }}><Cipler esit secenekler={DONEMLER} secili={[donem]} sec={setDonem} /></View>
      {hata ? (
        <Durum baslik="Özet yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : !o ? (
        <Durum />
      ) : (
        <Icerik key={donem} o={o} gelecek={donem === 'gelecek7'} ornek={!sunucuda(tesisId)} />
      )}
    </Adim>
  );
}

function Icerik({ o, gelecek, ornek }: { o: TesisOzeti; gelecek: boolean; ornek: boolean }) {
  const { kiralama, ders, turnuva } = o.kullanim;
  const tutarlar: [string, string][] = [
    ['Kort kiralama', tl(o.kortTutari)],
    ...(gelecek ? [] : [[o.paketAdet > 0 ? `Ders paketi (${o.paketAdet} adet)` : 'Ders paketi', tl(o.paketTutari)] as [string, string]]),
    ...(!gelecek && o.odenmeyen > 0 ? [['Ödeme bekleyen paketler', tl(o.odenmeyen)] as [string, string]] : []),
  ];
  return (
    <>
      <Olcumler liste={[{ deger: oran(o.toplam), ad: o.onceki ? `doluluk (önceki ${oran(o.onceki)})` : 'doluluk' }, { deger: tl(o.kortTutari + o.paketTutari), ad: gelecek ? 'beklenen gelir' : 'gelir' }]} />
      {o.toplam.dolu > 0 && <Bolum ad="Yoğunluk"><Yogunluk o={o} /></Bolum>}
      <Bolum ad="Kortlar">
        <View style={s.kart}>
          {o.kortlar.map((k, i) => (
            <View key={k.id} accessible accessibilityLabel={`${k.ad}: ${oran(k)} dolu, ${tl(k.tutar)}`} style={[s.kort, i > 0 && s.cizgi]}>
              <View style={s.kortUst}>
                <Text style={s.kortAd} numberOfLines={1}>{k.ad}</Text>
                <Text style={s.kortOran} maxFontSizeMultiplier={1.3}>{oran(k)}</Text>
                <Text style={s.kortTutar} maxFontSizeMultiplier={1.3}>{tl(k.tutar)}</Text>
              </View>
              <View style={s.yatay}><View style={[s.yatayDolu, { width: `${yuzde(k)}%` }]} /></View>
            </View>
          ))}
        </View>
      </Bolum>
      <Bolum ad={gelecek ? 'Beklenen gelir' : 'Gelir'}>
        <BilgiKutusu satirlar={tutarlar} alt={`Ödemeler tesiste yapıldığından tutarlar, onaylanan rezervasyonlar${gelecek ? '' : ' ve tanımlanan paketler'} üzerinden hesaplanır. Turnuva katılım ücretleri dahil değildir.`} />
      </Bolum>
      <Bolum ad="Rezervasyonlar">
        <BilgiKutusu
          satirlar={[
            ['Kort rezervasyonu', String(o.rezervasyon)],
            ['Kiralanan saat', String(kiralama)],
            ...(ders > 0 ? [['Ders saati', String(ders)] as [string, string]] : []),
            ...(turnuva > 0 ? [['Turnuva saati', String(turnuva)] as [string, string]] : []),
            ['İptal edilen', String(o.iptal)],
            ...(o.yanitsiz > 0 ? [['Yanıtlanmadığı için sona eren talep', String(o.yanitsiz)] as [string, string]] : []),
          ]}
        />
      </Bolum>
      {ornek && <GelistirmeNotu metin="Geliştirme sürümü: örnek dolu saatler özete dahildir" />}
    </>
  );
}

function Yogunluk({ o }: { o: TesisOzeti }) {
  const [tur, setTur] = useState<'saat' | 'gun'>('saat');
  const [secili, setSecili] = useState<number | null>(null);
  const sutunlar = tur === 'saat'
    ? o.saatler.map((x) => ({ ...x, kisa: String(x.saat).padStart(2, '0'), ad: aralikYaz(x.saat, x.saat + 1) }))
    : o.gunler.map((x, i) => ({ ...x, kisa: GUNLER[i][0], ad: GUNLER[i][1] }));
  // Seçim yapılana kadar en yoğun saat veya gün gösterilir.
  const no = secili ?? sutunlar.reduce((en, x, i) => (yuzde(x) > yuzde(sutunlar[en]) ? i : en), 0);
  const x = sutunlar[no];
  return (
    <View style={[s.kart, { paddingVertical: 16 }]}>
      <Bolumler secenekler={[{ deger: 'saat', ad: 'Saatlere göre' }, { deger: 'gun', ad: 'Günlere göre' }]} secili={tur} sec={(t) => { setTur(t); setSecili(null); }} />
      <View style={s.secim} accessibilityLiveRegion="polite">
        <Text style={s.secimAd}>{x.ad}</Text>
        <Text style={s.secimNot}>{oran(x)} dolu, {x.dolu} / {x.kapasite} saat</Text>
      </View>
      <View style={s.grafik}>
        {sutunlar.map((k, i) => (
          <Pressable key={k.kisa} accessibilityRole="button" accessibilityState={{ selected: i === no }} accessibilityLabel={`${k.ad}: ${oran(k)} dolu`} onPress={() => setSecili(i)} style={s.sutun}>
            <View style={s.iz}>
              {k.dolu > 0 && <View style={[s.cubuk, { height: `${Math.max(3, yuzde(k))}%` }, i === no && { backgroundColor: renk.murekkep }]} />}
            </View>
            <Text style={[s.sutunAd, i === no && { fontFamily: yazi.orta, color: renk.murekkep }]} numberOfLines={1} maxFontSizeMultiplier={1.1}>{k.kisa}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  kart: { borderRadius: 24, paddingHorizontal: 16, paddingVertical: 4, backgroundColor: renk.kart },
  cizgi: { borderTopWidth: 1, borderTopColor: renk.cizgi },
  kort: { paddingVertical: 12, gap: 8 },
  kortUst: { flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  kortAd: { flex: 1, fontFamily: yazi.orta, fontSize: 16, lineHeight: 22, color: renk.murekkep },
  kortOran: { fontFamily: yazi.normal, fontSize: 15, lineHeight: 22, color: renk.soluk, fontVariant: ['tabular-nums'] },
  kortTutar: { minWidth: 84, textAlign: 'right', fontFamily: yazi.orta, fontSize: 16, lineHeight: 22, color: renk.murekkep, fontVariant: ['tabular-nums'] },
  yatay: { height: 6, borderRadius: 3, backgroundColor: renk.zemin, overflow: 'hidden' },
  yatayDolu: { height: 6, borderRadius: 3, backgroundColor: renk.murekkep },
  secim: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: 10, marginTop: 14, marginBottom: 10 },
  secimAd: { fontFamily: yazi.orta, fontSize: 17, lineHeight: 23, color: renk.murekkep, fontVariant: ['tabular-nums'] },
  secimNot: { fontFamily: yazi.normal, fontSize: 15, lineHeight: 21, color: renk.soluk, fontVariant: ['tabular-nums'] },
  grafik: { flexDirection: 'row' },
  sutun: { flex: 1, alignItems: 'center', gap: 6 },
  iz: { width: '100%', height: 120, paddingHorizontal: 2, justifyContent: 'flex-end', borderBottomWidth: 1, borderBottomColor: renk.pasif },
  cubuk: { width: '100%', maxWidth: 28, alignSelf: 'center', borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: '#8E8E99' },
  sutunAd: { fontFamily: yazi.normal, fontSize: 12, lineHeight: 16, color: renk.soluk, fontVariant: ['tabular-nums'] },
});
