import { StyleSheet, Text, View } from 'react-native';

import { geriGit } from '@/tasarim/geri';
import { Bolum } from '@/tasarim/form';
import { Adim, Durum } from '@/tasarim/parcalar';
import { renk, yazi } from '@/tasarim/tema';
import { gunParcala, trSimdi } from '@/tesis/saat';

import { kuralMetni, type Turnuva } from './kurallar';

export function KuralSayfasi({ turnuva, hata, yenile }: { turnuva: Turnuva | null | undefined; hata: boolean; yenile: () => void }) {
  return (
    <Adim baslik="Turnuva kuralları" aciklama={turnuva?.ad ?? ''} geri={geriGit}>
      {hata ? (
        <Durum baslik="Kurallar yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : turnuva === undefined ? (
        <Durum />
      ) : turnuva === null ? (
        <Durum baslik="Turnuva bulunamadı" metin="Görüntülemek istediğiniz turnuva yayında değildir." />
      ) : (
        <>
          {turnuva.kuralDegisti !== undefined && <Text style={s.degisti}>Tesisin ek kuralları {gunParcala(trSimdi(turnuva.kuralDegisti).gun).uzun} günü güncellenmiştir.</Text>}
          {kuralMetni(turnuva).map(({ baslik, maddeler }) => (
            <Bolum key={baslik} ad={baslik}>
              <View style={s.kutu}>
                {maddeler.map((m, i) => (
                  <View key={i} style={s.madde} accessible accessibilityLabel={m}>
                    <View style={s.nokta} />
                    <Text style={s.metin}>{m}</Text>
                  </View>
                ))}
              </View>
            </Bolum>
          ))}
        </>
      )}
    </Adim>
  );
}

const s = StyleSheet.create({
  degisti: { marginBottom: 20, borderRadius: 24, overflow: 'hidden', padding: 16, backgroundColor: renk.bekleme, fontFamily: yazi.normal, fontSize: 16, lineHeight: 23, color: renk.murekkep },
  kutu: { borderRadius: 26, padding: 18, gap: 12, backgroundColor: renk.kart },
  madde: { flexDirection: 'row', gap: 12 },
  nokta: { marginTop: 9, width: 6, height: 6, borderRadius: 3, backgroundColor: renk.murekkep },
  metin: { flex: 1, fontFamily: yazi.normal, fontSize: 16, lineHeight: 23, color: renk.murekkep },
});
