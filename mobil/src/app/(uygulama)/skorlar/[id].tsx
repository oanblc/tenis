import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { sunucuda } from '@/sunucu/kimlik';
import { Bolum, Cipler } from '@/tasarim/form';
import { geriGit } from '@/tasarim/geri';
import { Adim, BaslikDugmesi, Durum } from '@/tasarim/parcalar';
import { renk, yazi } from '@/tasarim/tema';
import { useVeri, yayinServisi } from '@/tesis/veri';
import { YayinMaclari } from '@/yayin/YayinKarti';
import { skorlariPaylas } from '@/yayin/adres';
import type { YayinGrubu } from '@/yayin/kurallar';

/** Turnuvanın herkese açık grup sıralaması ve maç sonuçları. */
export default function TurnuvaSkorlari() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { veri: t, hata, yenile, tazele } = useVeri(`skorlar:${id}`, () => yayinServisi.turnuva(id));
  const [kategori, setKategori] = useState(0);
  useEffect(() => {
    const sayac = setInterval(tazele, 15_000);
    return () => clearInterval(sayac);
  }, []);
  const k = t?.kategoriSonuclari[kategori];
  return (
    <Adim baslik={t?.ad ?? 'Turnuva'} aciklama={t ? `${t.tesisAd}, ${t.sehir}\n${t.tarih}, ${t.durumAd.toLocaleLowerCase('tr')}` : ''} geri={geriGit} sag={t && sunucuda(t.id) ? <BaslikDugmesi ad="Turnuva sayfasını paylaş" simge="paylas" bas={() => skorlariPaylas(t)} /> : undefined}>
      {!t ? (
        hata ? <Durum baslik="Turnuva yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
          : t === null ? <Durum simge="kupa" baslik="Turnuva yayında değil" metin="Turnuva kaldırılmış veya yayından alınmış olabilir." /> : <Durum />
      ) : !k ? (
        <Durum simge="takvim" baslik="Maç programı yayımlanmadı" metin="Gruplar ve maç saatleri tesis tarafından yayımlandığında bu sayfada gösterilir." />
      ) : (
        <>
          {t.kategoriSonuclari.length > 1 && <View style={{ marginBottom: 20 }}><Cipler secenekler={t.kategoriSonuclari.map((x, i) => ({ deger: i, ad: x.ad }))} secili={[kategori]} sec={setKategori} /></View>}
          {[...k.eleme].reverse().map((e) => <YayinMaclari key={e.ad} turnuvasiz ad={e.ad} maclar={e.maclar} />)}
          {k.gruplar.map((g) => (
            <View key={g.ad}>
              <Bolum ad={g.ad}><Tablo g={g} /></Bolum>
              <YayinMaclari turnuvasiz ad={`${g.ad} maçları`} maclar={g.maclar} />
            </View>
          ))}
        </>
      )}
    </Adim>
  );
}

const SUTUN = [32, 60, 40];

function Tablo({ g }: { g: YayinGrubu }) {
  return (
    <View style={s.tablo}>
      <View style={s.satir} accessible={false}>
        <Text style={[s.ad, s.baslik]}>Oyuncu</Text>
        {['Maç', 'Galibiyet', 'Oyun farkı'].map((x, j) => <Text key={x} style={[s.sutun, { width: SUTUN[j] }, s.baslik]} maxFontSizeMultiplier={1.1}>{x}</Text>)}
      </View>
      {g.tablo.map((x, i) => (
        <View key={i} style={[s.satir, s.cizgi]} accessible accessibilityLabel={`${i + 1}. ${x.ad}, ${x.oynanan} maç, ${x.galibiyet} galibiyet, oyun farkı ${x.oyunFarki}${x.cikar ? ', elemelere kalan sırada' : ''}`}>
          <View style={[s.sira, x.cikar && { backgroundColor: renk.lime }]}><Text style={s.siraYazi} maxFontSizeMultiplier={1}>{i + 1}</Text></View>
          <Text style={s.ad} numberOfLines={1}>{x.ad}</Text>
          {[x.oynanan, x.galibiyet, x.oyunFarki > 0 ? `+${x.oyunFarki}` : x.oyunFarki].map((n, j) => <Text key={j} style={[s.sutun, { width: SUTUN[j] }]} maxFontSizeMultiplier={1.2}>{n}</Text>)}
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  tablo: { borderRadius: 24, paddingHorizontal: 14, paddingVertical: 4, backgroundColor: renk.kart },
  satir: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8 },
  cizgi: { borderTopWidth: 1, borderTopColor: renk.cizgi },
  baslik: { fontFamily: yazi.normal, fontSize: 13, lineHeight: 17, color: renk.soluk },
  sira: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.zemin },
  siraYazi: { fontFamily: yazi.orta, fontSize: 14, color: renk.murekkep },
  ad: { flex: 1, fontFamily: yazi.orta, fontSize: 16, lineHeight: 22, color: renk.murekkep },
  sutun: { textAlign: 'center', fontFamily: yazi.normal, fontSize: 16, lineHeight: 22, color: renk.murekkep, fontVariant: ['tabular-nums'] },
});
