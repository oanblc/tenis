import { router } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { Zil } from '@/bildirim/Zil';
import { DersSatiri } from '@/ders/Kart';
import { paketDurumu, type PaketOzeti } from '@/ders/kurallar';
import { usePanel } from '@/panel/talepler';
import { Bolum, SatirDugme } from '@/tasarim/form';
import { Adim, Durum, Ikincil } from '@/tasarim/parcalar';
import { renk, yazi } from '@/tasarim/tema';
import { gunParcala, tl } from '@/tesis/saat';
import { dersPaneli, useSimdi, useVeri } from '@/tesis/veri';

export default function PanelDersler() {
  const simdi = useSimdi();
  const { tesisId } = usePanel();
  const { veri, hata, yenile } = useVeri(`panel-dersler:${tesisId}`, async () => {
    const [paketler, dersler] = await Promise.all([dersPaneli.paketler(tesisId), dersPaneli.isaretlenecek(tesisId)]);
    return { paketler, dersler };
  });
  const git = (o: PaketOzeti) => () => router.push({ pathname: '/panel/paket/[id]', params: { id: o.paket.id } });
  const talepler = veri?.paketler.filter((o) => o.paket.kayit === 'talep' || o.paket.uzatma === 'istendi') ?? [];
  const acik = veri?.paketler.filter((o) => ['aktif', 'suresi-doldu'].includes(paketDurumu(o, simdi)) && o.paket.uzatma !== 'istendi') ?? [];

  return (
    <Adim baslik="Dersler" sag={<Zil />} aciklama="">
      {hata ? (
        <Durum baslik="Ders bilgileri yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : !veri ? (
        <Durum />
      ) : (
        <>
          {veri.dersler.length > 0 && (
            <Bolum ad="Katılım bilgisi bekleyenler">
              {veri.dersler.map((r) => <DersSatiri key={r.id} r={{ ...r, kortAd: `${r.ad}, ${r.kortAd}` }} simdi={simdi} bas={() => router.push({ pathname: '/panel/rezervasyon/[id]', params: { id: r.id } })} />)}
            </Bolum>
          )}
          {talepler.length > 0 && (
            <Bolum ad="Yanıt bekleyen talepler">
              {talepler.map((o) => (
                <SatirDugme key={o.paket.id} kisi ad={o.paket.ad} not={o.paket.kayit === 'talep' ? `${o.paket.ders} derslik paket, ${tl(o.paket.fiyat)}\n${o.paket.antrenorAd}` : `Süre uzatma talebi\n${o.sayim.kalan} ders hakkı kaldı`} zemin={renk.bekleme} bas={git(o)} />
              ))}
            </Bolum>
          )}
          <Bolum ad="Kullanımdaki paketler">
            {acik.map((o) => (
              <SatirDugme
                key={o.paket.id}
                kisi
                ad={o.paket.ad}
                not={`${o.paket.antrenorAd}\n${paketDurumu(o, simdi) === 'suresi-doldu' ? 'Süresi doldu' : `Son kullanım ${gunParcala(o.paket.sonGun!).kisaTarih}`}${o.paket.odeme ? '' : ', ödeme bekleniyor'}`}
                deger={`${o.sayim.kalan} / ${o.paket.ders}`}
                bas={git(o)}
              />
            ))}
            {acik.length === 0 && <Text style={s.metin}>Kullanımda olan ders paketi bulunmamaktadır.</Text>}
          </Bolum>
          <Ikincil simge="arti" ad="Müşteriye paket tanımla" bas={() => router.push('/panel/paket/yeni')} />
        </>
      )}
    </Adim>
  );
}

const s = StyleSheet.create({
  metin: { fontFamily: yazi.normal, fontSize: 15, lineHeight: 22, color: renk.soluk },
});
