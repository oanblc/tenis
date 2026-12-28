import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useOturum } from '@/giris/oturum';
import { islemHatasi } from '@/rezervasyon/islem';
import { Bolum } from '@/tasarim/form';
import { Cizim } from '@/tasarim/simge';
import { bildir, sor } from '@/tasarim/Popup';
import { renk, yazi } from '@/tasarim/tema';
import { rakipServisi, yayinServisi } from '@/tesis/veri';

import { YAYIN_DURUM_ADI, type YayinMaci } from './kurallar';

/** Herkese açık profil özetini açar; bakan kişi oyuncu listesini kullanabiliyorsa profilin tamamına geçebilir. */
function useProfilAc() {
  const telefon = useOturum().kullanici?.telefon;
  return async (no: string) => {
    try {
      const [p, tam] = await Promise.all([yayinServisi.oyuncu(no), telefon ? rakipServisi.oyuncu(telefon, no).catch(() => null) : null]);
      if (!p) return bildir('Bu oyuncunun profili görüntülenememektedir.');
      sor(p.ad, [`${p.seviye} seviye, ${p.sehir}`, p.tanitim].filter(Boolean).join('\n'), [
        { text: 'Kapat', style: 'cancel' },
        ...(tam ? [{ text: 'Profilin tamamını aç', onPress: () => router.push({ pathname: '/oyuncu/[no]', params: { no } }) }] : []),
      ], 'kisiler');
    } catch (e) {
      bildir(islemHatasi(e));
    }
  };
}

/** Herkese açık maç skoru; oyuncu adları kısaltılmış olarak gelir. */
export function YayinKarti({ m, turnuvasiz = false }: { m: YayinMaci; /** Turnuva sayfasında turnuva, tesis ve grup adı yinelenmez. */ turnuvasiz?: boolean }) {
  const profilAc = useProfilAc();
  const devam = m.durum === 'devam';
  const alt = [...(turnuvasiz ? [m.yer.split(', ').slice(1).join(', ')] : [m.turnuva?.ad, m.bicim, !m.turnuva && m.yer]), [(turnuvasiz || m.durum === 'bitti') && m.tarih, m.saat].filter(Boolean).join(' '), m.not].filter(Boolean).join(', ');
  const okunan = `${YAYIN_DURUM_ADI[m.durum]}. ${m.oyuncular.join(' ile ')}. ${m.setler.map((x) => x.join('-')).join(', ')}${m.puan ? `, sayı ${m.puan.join('-')}` : ''}. ${alt}`;
  return (
    <View accessible={!m.profiller} accessibilityLabel={m.profiller ? undefined : okunan} style={s.kart}>
      <View style={s.ust}>
        <Text style={s.alt}>{alt}</Text>
        {m.durum !== 'bitti' && (
          <View style={[s.durum, devam && { backgroundColor: renk.lime }]}>
            {devam && <Cizim ad="yayin" boy={15} />}
            <Text style={s.durumYazi} maxFontSizeMultiplier={1.2}>{YAYIN_DURUM_ADI[m.durum]}</Text>
          </View>
        )}
      </View>
      {m.setler.length === 0 && !m.puan && m.kazanan === null ? (
        <Text style={[s.ad, s.tek]}>{m.oyuncular.join(' - ')}</Text>
      ) : ([0, 1] as const).map((t) => (
        <View key={t} style={s.satir}>
          <OyuncuAdi ad={m.oyuncular[t]} yenik={m.kazanan === 1 - t} bas={m.profiller?.[t] ? () => void profilAc(m.profiller![t]!) : undefined} />
          {m.servis === t && <Cizim ad="top" boy={16} />}
          {m.setler.map((x, i) => <Text key={i} style={[s.sayi, x[t] < x[1 - t] && { color: renk.soluk }]} maxFontSizeMultiplier={1.2}>{x[t]}</Text>)}
          {m.puan && <Text style={s.puan} maxFontSizeMultiplier={1.2}>{m.puan[t]}</Text>}
        </View>
      ))}
    </View>
  );
}

function OyuncuAdi({ ad, yenik, bas }: { ad: string; yenik: boolean; bas?: () => void }) {
  const metin = <Text style={[s.ad, yenik && { fontFamily: yazi.normal, color: renk.soluk }, bas && s.baglanti]} numberOfLines={1}>{ad}</Text>;
  if (!bas) return metin;
  return <Pressable accessibilityRole="button" accessibilityLabel={`${ad}, profilini aç`} hitSlop={{ top: 5, bottom: 5 }} onPress={bas} style={({ pressed }) => [s.adYeri, pressed && { opacity: 0.6 }]}>{metin}</Pressable>;
}

export const YayinMaclari = ({ ad, not, maclar, turnuvasiz }: { ad: string; not?: string; maclar: YayinMaci[]; turnuvasiz?: boolean }) =>
  maclar.length > 0 ? <Bolum ad={ad} not={not}>{maclar.map((m) => <YayinKarti key={m.id} m={m} turnuvasiz={turnuvasiz} />)}</Bolum> : null;

const s = StyleSheet.create({
  kart: { borderRadius: 24, paddingHorizontal: 16, paddingVertical: 12, gap: 4, backgroundColor: renk.kart },
  ust: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 28 },
  alt: { flex: 1, fontFamily: yazi.normal, fontSize: 14, lineHeight: 19, color: renk.soluk },
  durum: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 14, minHeight: 28, paddingHorizontal: 10, backgroundColor: renk.zemin },
  durumYazi: { fontFamily: yazi.orta, fontSize: 13, color: renk.murekkep },
  satir: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 34 },
  ad: { flex: 1, fontFamily: yazi.orta, fontSize: 17, lineHeight: 23, color: renk.murekkep },
  adYeri: { flex: 1, flexDirection: 'row', minHeight: 34, alignItems: 'center' },
  baglanti: { flex: 0, flexShrink: 1, textDecorationLine: 'underline' },
  /** Skoru henüz bulunmayan maç tek satırda yazılır. */
  tek: { flex: 0 },
  sayi: { minWidth: 18, textAlign: 'center', fontFamily: yazi.orta, fontSize: 20, lineHeight: 26, color: renk.murekkep, fontVariant: ['tabular-nums'] },
  puan: { overflow: 'hidden', minWidth: 38, borderRadius: 10, paddingVertical: 2, textAlign: 'center', backgroundColor: renk.murekkep, fontFamily: yazi.orta, fontSize: 16, lineHeight: 24, color: '#FFFFFF', fontVariant: ['tabular-nums'] },
});
