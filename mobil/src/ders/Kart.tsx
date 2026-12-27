import { StyleSheet, Text, View } from 'react-native';

import type { Rezervasyon } from '@/rezervasyon/kurallar';
import { gruplanir } from '@/tasarim/grup';
import { SatirDugme } from '@/tasarim/form';
import { renk, yazi } from '@/tasarim/tema';
import { gunKisa, gunParcala, saatYaz } from '@/tesis/saat';

import { dersNotu, katilimBekler, paketDurumu, type PaketOzeti } from './kurallar';

/** Kalan dersleri büyük rakamla ve ders başına bir noktayla gösterir. */
export function SayimKarti({ ozet, simdi }: { ozet: PaketOzeti; simdi: number }) {
  const { paket, sayim } = ozet;
  const durum = paketDurumu(ozet, simdi);
  const talep = durum === 'talep' || durum === 'reddedildi' || durum === 'geri-cekildi' || durum === 'iptal';
  const tarih = paket.sonGun ? gunParcala(paket.sonGun).kisaTarih : '';
  return (
    <View style={[s.kart, { backgroundColor: durum === 'aktif' ? renk.ders : durum === 'talep' ? renk.bekleme : '#E3E3E8' }]}>
      <View style={s.ust}>
        <Text style={s.sayi} maxFontSizeMultiplier={1.3}>{talep ? paket.ders : sayim.kalan}</Text>
        <View style={{ flex: 1 }}>
          <Text style={s.etiket}>{talep ? 'derslik paket' : 'ders hakkı kaldı'}</Text>
          {!talep && <Text style={s.metin}>{durum === 'suresi-doldu' ? `Kullanım süresi ${tarih} tarihinde sona erdi` : `Son kullanım tarihi ${tarih}`}</Text>}
        </View>
      </View>
      {!talep && (
        <>
          <View style={s.noktalar} accessible={false}>
            {Array.from({ length: paket.ders }, (_, i) => (
              <View key={i} style={[s.nokta, i < sayim.kullanilan ? s.dolu : i < sayim.kullanilan + sayim.ayrilan ? s.yari : null]} />
            ))}
          </View>
          <Text style={s.metin}>{sayim.kullanilan} kullanıldı, {sayim.ayrilan} ayrıldı, {sayim.bos} kullanılabilir</Text>
        </>
      )}
    </View>
  );
}

export const DersSatiri = gruplanir(function DersSatiri({ r, simdi, bas }: { r: Rezervasyon; simdi: number; bas: () => void }) {
  return <SatirDugme sol={{ buyuk: saatYaz(r.saat), kucuk: gunKisa(r.gun, simdi) }} ad={r.kortAd} not={`${r.ders?.antrenorAd}\n${dersNotu(r, simdi)}`} zemin={katilimBekler(r, simdi) ? renk.bekleme : undefined} bas={bas} />;
});

const s = StyleSheet.create({
  kart: { marginBottom: 20, padding: 16, borderRadius: 24, gap: 6 },
  ust: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  sayi: { fontFamily: yazi.ince, fontSize: 56, lineHeight: 60, letterSpacing: -2.5, color: renk.murekkep },
  etiket: { fontFamily: yazi.orta, fontSize: 17, lineHeight: 22, color: renk.murekkep },
  noktalar: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 4 },
  nokta: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: renk.murekkep },
  dolu: { backgroundColor: renk.murekkep },
  yari: { backgroundColor: 'rgba(20,20,22,0.28)' },
  metin: { fontFamily: yazi.normal, fontSize: 15, lineHeight: 21, color: renk.murekkep },
});
