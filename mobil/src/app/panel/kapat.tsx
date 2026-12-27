import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { geriGit } from '@/tasarim/geri';
import { TesisleAc } from '@/panel/ayar';
import { useIslem } from '@/rezervasyon/islem';
import { usePanel } from '@/panel/talepler';
import { NEDEN_ADI, baslangicMs, type KapatmaIstegi, type KapatmaNedeni, type PlanSatiri } from '@/rezervasyon/kurallar';
import { Bolum, Cipler, Sayac } from '@/tasarim/form';
import { bildir, sor } from '@/tasarim/Popup';
import { Adim, AnaDugme, Durum, GelistirmeNotu, Hata } from '@/tasarim/parcalar';
import { renk, yazi } from '@/tasarim/tema';
import { aralikYaz, gunParcala, saatYaz, trSimdi } from '@/tesis/saat';
import type { Tesis } from '@/tesis/tipler';
import { panelServisi, useSimdi, useVeri } from '@/tesis/veri';

export default function KortKapat() {
  return <TesisleAc baslik="Kort kapat">{(tesis) => <Form tesis={tesis} />}</TesisleAc>;
}

function Form({ tesis }: { tesis: Tesis }) {
  const p = useLocalSearchParams<{ gun?: string }>();
  const simdi = useSimdi();
  const gun = p.gun ?? trSimdi(simdi).gun;
  const panel = usePanel();
  const { bekliyor, hata, calistir } = useIslem();
  // Çalışma saatleri kısaltıldıysa dışarıda kalan kayıtların saatleri de kapatılabilir.
  const { veri: takvim } = useVeri(`kapat-takvim:${tesis.id}:${gun}`, () => panelServisi.takvim(tesis.id, gun));
  const dolu = takvim?.map((k) => k.saat) ?? [];
  const [ilk, son] = [Math.min(tesis.acilis, ...dolu), Math.max(tesis.kapanis, ...dolu.map((x) => x + 1))];
  const saatler = Array.from({ length: son - ilk }, (_, i) => ilk + i).filter((x) => simdi < baslangicMs(gun, x));
  const acikHava = tesis.kortlar.filter((k) => !k.kapali).map((k) => k.id);
  const [neden, setNeden] = useState<KapatmaNedeni>('yagmur');
  const [kortIdler, setKortlar] = useState(acikHava);
  const [secilenBas, setBas] = useState(saatler.find((x) => x >= tesis.acilis) ?? saatler[0] ?? 0);
  const [secilenBit, setBit] = useState(tesis.kapanis);
  // Ekran açıkken saat başı geçerse başlangıç kendiliğinden ilerler.
  const bas = Math.max(secilenBas, saatler[0] ?? 0);
  const bit = Math.max(secilenBit, bas + 1);
  const istek: KapatmaIstegi = { tesisId: tesis.id, gun, bas, bit, kortIdler, neden };
  const hazir = saatler.length > 0 && kortIdler.length > 0;
  const plan = useVeri(`plan:${JSON.stringify(istek)}`, async () => (hazir ? panelServisi.kapatmaPlani(istek) : []));

  const nedenSec = (n: KapatmaNedeni) => {
    setNeden(n);
    setKortlar(n === 'yagmur' ? acikHava : []);
  };
  const kapat = () => {
    const gorulen = plan.veri;
    if (!gorulen) return;
    if (gorulen.length === 0) return uygula(gorulen);
    const tasinan = gorulen.filter((p) => p.yeniKort).length;
    const mac = gorulen.filter((p) => p.turnuva && !p.yeniKort).length;
    const kisalan = gorulen.filter((p) => p.kisalir).length;
    const iptal = gorulen.length - tasinan - kisalan - mac;
    const etki = [tasinan > 0 && `${tasinan} kayıt başka korta taşınacak`, kisalan > 0 && `devam eden ${kisalan} rezervasyon erken bitirilecek`, iptal > 0 && `${iptal} rezervasyon iptal edilecek`, mac > 0 && `${mac} turnuva maçı için yeni saat belirlenmesi gerekecek`].filter(Boolean).join(', ');
    sor('Kortları kapat', `${etki}.`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Kapat', style: 'destructive', onPress: () => uygula(gorulen) },
    ]);
  };
  const uygula = async (gorulen: PlanSatiri[]) => {
    await calistir(
      () => panelServisi.kapat(istek, gorulen),
      () => {
        panel.tazele();
        geriGit();
        bildir('Kortlar belirtilen saatlerde kapatıldı.');
      },
    );
    plan.tazele();
  };

  return (
    <Adim
      baslik="Kort kapat"
      aciklama={`${gunParcala(gun).uzun}. Kapatılan saatler yeni rezervasyona açık olmaz.`}
      geri={geriGit}
      alt={
        saatler.length > 0 && (
          <>
            <Hata metin={hata} />
            <AnaDugme ad={kortIdler.length > 0 ? `${kortIdler.length} kortu kapat` : 'Kort seçiniz'} pasif={!hazir || !plan.veri} bekliyor={bekliyor} bas={kapat} />
          </>
        )
      }>
      {saatler.length === 0 ? (
        <Durum baslik="Kapatılabilecek saat bulunmuyor" metin="Bugünün çalışma saatleri tamamlanmıştır." dugme="Takvime dön" bas={geriGit} />
      ) : (
        <>
          <Bolum ad="Neden">
            <Cipler secenekler={(Object.keys(NEDEN_ADI) as KapatmaNedeni[]).map((deger) => ({ deger, ad: NEDEN_ADI[deger] }))} secili={[neden]} sec={nedenSec} />
          </Bolum>
          <Bolum ad="Kortlar">
            <Cipler secenekler={tesis.kortlar.map((k) => ({ deger: k.id, ad: k.ad }))} secili={kortIdler} sec={(id) => setKortlar((l) => tesis.kortlar.map((k) => k.id).filter((x) => (x === id ? !l.includes(x) : l.includes(x))))} />
          </Bolum>
          <Bolum ad="Saat aralığı">
            <Sayac ad="Başlangıç" degerler={saatler} deger={bas} yaz={saatYaz} degis={setBas} />
            <Sayac ad="Bitiş" degerler={saatler.map((x) => x + 1).filter((x) => x > bas)} deger={bit} yaz={(n) => (n === 24 ? '24:00' : saatYaz(n))} degis={setBit} />
          </Bolum>
          <Bolum ad="Etkilenen rezervasyonlar" not={`${neden === 'yagmur' ? 'Uygun kapalı kort' : 'Uygun başka kort'} varsa rezervasyon taşınır, yoksa iptal edilir.${plan.veri?.some((p) => p.turnuva) ? ' Turnuva maçları iptal edilmez, uygun kort yoksa yeni saat bekler.' : ''}`}>
            {plan.hata ? (
              <Durum baslik="Liste yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={plan.yenile} />
            ) : !plan.veri ? (
              <Durum />
            ) : plan.veri.length === 0 ? (
              <Text style={s.metin}>Bu aralıkta etkilenen rezervasyon bulunmamaktadır.</Text>
            ) : (
              plan.veri.map((p) => (
                <View key={p.id} style={s.satir} accessible>
                  <View style={{ flex: 1 }}>
                    <Text style={s.ad}>{aralikYaz(p.saat, p.bit)}, {p.ad}</Text>
                    <Text style={s.metin}>{p.kortAd}{p.ders ? ', ders' : p.turnuva ? ', turnuva maçı' : ''}</Text>
                  </View>
                  <Text style={[s.sonuc, { backgroundColor: p.yeniKort || p.kisalir ? renk.lime : renk.bekleme }]}>{p.yeniKort ? `Yeni kort: ${p.yeniKort.ad}` : p.kisalir ? `${saatYaz(bas)} itibarıyla biter` : p.turnuva ? 'Yeni saat bekler' : p.ders ? 'İptal, ders iade edilir' : 'İptal edilir'}</Text>
                </View>
              ))
            )}
            <GelistirmeNotu metin="Geliştirme sürümü: takvimdeki örnek kayıtlar listeye girmez" />
          </Bolum>
        </>
      )}
    </Adim>
  );
}

const s = StyleSheet.create({
  satir: { borderRadius: 24, padding: 16, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, backgroundColor: renk.kart },
  ad: { fontFamily: yazi.orta, fontSize: 16, color: renk.murekkep },
  metin: { fontFamily: yazi.normal, fontSize: 15, lineHeight: 21, color: renk.soluk },
  sonuc: { overflow: 'hidden', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 5, fontFamily: yazi.orta, fontSize: 14, color: renk.murekkep },
});
