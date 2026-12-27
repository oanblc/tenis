import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useDegisti } from '@/tasarim/ayrilma';
import { geriGit } from '@/tasarim/geri';
import { TesisleAc, tutarSade, tutarYaz, useAyarKaydet } from '@/panel/ayar';
import { Bolum, KaldirDugmesi, Sayac } from '@/tasarim/form';
import { Adim, AnaDugme, Durum, Hata, Ikincil, MetinAlani } from '@/tasarim/parcalar';
import type { Tesis } from '@/tesis/tipler';

export default function DersAyarlari() {
  return <TesisleAc baslik="Ders paketleri">{(tesis) => <Form tesis={tesis} />}</TesisleAc>;
}

function Form({ tesis }: { tesis: Tesis }) {
  const [paketler, setPaketler] = useState(tesis.paketler);
  const [paketGun, setPaketGun] = useState(tesis.paketGun);
  const degisti = useDegisti([paketler, paketGun]);
  const { bekliyor, hata, kaydet } = useAyarKaydet();
  const paketDegis = (i: number, yeni: Partial<(typeof paketler)[number]>) => setPaketler((l) => l.map((p, j) => (i === j ? { ...p, ...yeni } : p)));

  return (
    <Adim
      baslik="Ders paketleri"
      aciklama="Değişiklikler yeni paketlere uygulanır. Müşterilerinizin mevcut paketleri korunur."
      geri={geriGit}
      alt={
        <>
          <Hata metin={hata} />
          <AnaDugme simge="onay" ad="Değişiklikleri kaydet" pasif={!degisti} bekliyor={bekliyor} bas={() => kaydet({ paketler, paketGun })} />
        </>
      }>
      {tesis.antrenorler.length === 0 && (
        <View style={{ marginBottom: 24 }}>
          <Durum baslik="Tanımlı antrenör bulunmuyor" metin="Ders paketi sunabilmek için önce en az bir antrenör eklemeniz gerekmektedir." dugme="Antrenör ekle" bas={() => router.push('/panel/antrenor')} />
        </View>
      )}
      <Bolum ad="Paketler" not="Kort ücreti dahil toplam tutarı giriniz.">
        {paketler.map((p, i) => (
          <View key={i} style={s.satir}>
            <View style={{ flex: 1 }}>
              <MetinAlani ad="Ders" value={p.ders ? String(p.ders) : ''} onChangeText={(t) => paketDegis(i, { ders: Math.min(100, tutarSade(t)) })} keyboardType="number-pad" />
            </View>
            <View style={{ flex: 2 }}>
              <MetinAlani ad="Paket ücreti (TL)" value={tutarYaz(p.fiyat)} onChangeText={(t) => paketDegis(i, { fiyat: tutarSade(t) })} keyboardType="number-pad" />
            </View>
            <KaldirDugmesi ad={p.ders ? `${p.ders} derslik paketi kaldır` : 'Yeni paketi kaldır'} bas={() => setPaketler((l) => l.filter((_, j) => j !== i))} />
          </View>
        ))}
        {paketler.length < 5 && <Ikincil simge="arti" ad="Paket ekle" bas={() => setPaketler((l) => [...l, { ders: 0, fiyat: 0 }])} />}
      </Bolum>
      <Bolum ad="Geçerlilik süresi">
        <Sayac ad="Kullanım süresi" not="Paketin tanımlandığı günden itibaren hesaplanır." degerler={[30, 60, 90, 120, 180, 365]} deger={paketGun} yaz={(n) => `${n} gün`} degis={setPaketGun} />
      </Bolum>
    </Adim>
  );
}

const s = StyleSheet.create({ satir: { flexDirection: 'row', alignItems: 'center', gap: 6 } });
