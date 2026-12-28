import { router } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { DersSatiri } from '@/ders/Kart';

import { PAKET_DURUM_ADI, paketDurumu, type PaketOzeti } from '@/ders/kurallar';
import { useOturum } from '@/giris/oturum';
import { Bolum, SatirDugme } from '@/tasarim/form';
import { Adim, AnaDugme, Durum, Ikincil } from '@/tasarim/parcalar';
import { geriGit } from '@/tasarim/geri';
import { renk, yazi } from '@/tasarim/tema';
import { baslangicMs } from '@/rezervasyon/kurallar';
import { dersServisi, rezervasyonServisi, useSimdi, useVeri } from '@/tesis/veri';

export default function Derslerim() {
  const simdi = useSimdi();
  const telefon = useOturum().kullanici?.telefon ?? '';
  const { veri, hata, yenile } = useVeri(`paketler:${telefon}`, () => dersServisi.paketler(telefon));
  const acikMi = (o: PaketOzeti) => ['talep', 'aktif', 'suresi-doldu'].includes(paketDurumu(o, simdi));
  const satir = (o: PaketOzeti) => {
    const durum = paketDurumu(o, simdi);
    return (
      <SatirDugme
        key={o.paket.id}
        simge="dersler"
        ad={o.paket.tesisAd}
        not={`${o.paket.ders} derslik paket, ${o.paket.antrenorAd}\n${PAKET_DURUM_ADI[durum]}`}
        deger={durum === 'aktif' || durum === 'suresi-doldu' ? `${o.sayim.kalan} ders` : undefined}
        zemin={durum === 'aktif' ? renk.ders : durum === 'talep' ? renk.bekleme : undefined}
        bas={() => router.push({ pathname: '/paket/[id]', params: { id: o.paket.id } })}
      />
    );
  };
  const eski = veri?.filter((o) => !acikMi(o)) ?? [];
  const { veri: kayitlar } = useVeri(`kendi:${telefon}`, () => rezervasyonServisi.listele(telefon));
  const yaklasan = (kayitlar ?? []).filter((r) => r.ders && r.kayit === 'onayli' && simdi < baslangicMs(r.gun, r.saat)).sort((a, b) => baslangicMs(a.gun, a.saat) - baslangicMs(b.gun, b.saat));
  const ayrilabilir = veri?.filter((o) => paketDurumu(o, simdi) === 'aktif' && o.sayim.bos > 0) ?? [];

  return (
    <Adim
      baslik="Derslerim"
      geri={geriGit}
      aciklama=""
      alt={ayrilabilir.length === 1 && <AnaDugme ad="Ders tarihi seç" bas={() => router.push({ pathname: '/ders/[paket]', params: { paket: ayrilabilir[0].paket.id } })} />}>
      {hata ? (
        <Durum baslik="Paketleriniz yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : !veri ? (
        <Durum />
      ) : veri.length === 0 ? (
        <Durum simge="dersler" baslik="Ders paketiniz bulunmuyor" metin="Ders paketi sunan tesislerin sayfasından paket talebi oluşturabilirsiniz." dugme="Tesisleri görüntüle" bas={() => router.navigate('/(uygulama)/(sekmeler)')} />
      ) : (
        <>
          {yaklasan.length > 0 && (
            <Bolum ad="Yaklaşan dersler">
              {yaklasan.map((r) => <DersSatiri key={r.id} r={r} simdi={simdi} bas={() => router.push({ pathname: '/rezervasyon/[id]', params: { id: r.id } })} />)}
            </Bolum>
          )}
          <Bolum ad="Paketlerim">
            {veri.some(acikMi) ? veri.filter(acikMi).map(satir) : <Text style={s.metin}>Kullanımda olan ders paketiniz bulunmamaktadır.</Text>}
          </Bolum>
          {eski.length > 0 && <Bolum ad="Önceki kayıtlar">{eski.map(satir)}</Bolum>}
          <Ikincil simge="arama" ad="Ders paketi sunan tesisleri görüntüle" bas={() => router.navigate('/(uygulama)/(sekmeler)')} />
        </>
      )}
    </Adim>
  );
}

const s = StyleSheet.create({
  metin: { fontFamily: yazi.normal, fontSize: 15, lineHeight: 22, color: renk.soluk },
});
