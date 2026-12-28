import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { geriGit } from '@/tasarim/geri';
import { bildirimSayfasiniAc } from '@/bildirim/ac';
import { BILDIRIM, SAKLAMA_GUN, gunlereAyir, saatDakika, type Bildirim } from '@/bildirim/kurallar';
import { useBildirimler } from '@/bildirim/Zil';
import { GORUNUM_ADI } from '@/giris/Gorunumler';
import { useOturum } from '@/giris/oturum';
import { gruplanir, useGrupta } from '@/tasarim/grup';
import { Bolum, SatirDugme } from '@/tasarim/form';
import { Adim, Durum } from '@/tasarim/parcalar';
import { SimgeKutu } from '@/tasarim/simge';
import { renk, yazi } from '@/tasarim/tema';
import { bildirimServisi, useSimdi, useVeri } from '@/tesis/veri';

export default function Bildirimler() {
  const simdi = useSimdi();
  const { kullanici, gorunumSec } = useOturum();
  const telefon = kullanici?.telefon ?? '';
  const { hedef, veri, hata, yenile, tazele, okunmamis, digerleri } = useBildirimler();
  const { veri: ayar } = useVeri(`bildirim-ayar:${telefon}`, () => bildirimServisi.ayar(telefon));
  const ac = (b: Bildirim) => {
    bildirimServisi.okundu(hedef, b.id).catch(() => {}); // Okundu bilgisi yazılamazsa sayfa yine açılır.
    bildirimSayfasiniAc(b.yol);
  };
  return (
    <Adim baslik="Bildirimler" aciklama={veri?.length ? `Son ${SAKLAMA_GUN} günün bildirimleri` : ''} geri={geriGit}>
      {ayar && ayar.izin !== 'verildi' && (
        <View style={{ marginBottom: 20 }}>
          <SatirDugme simge="zil" zemin={renk.bekleme} ad="Telefon bildirimleri kapalı" not="Gelişmeleri anında öğrenmek için bildirimlere izin verebilirsiniz." bas={() => router.push('/bildirim-izni')} />
        </View>
      )}
      {digerleri.length > 0 && (
        <Bolum ad="Diğer görünümler">
          {digerleri.map((d) => <SatirDugme key={d.gorunum} simge="degistir" zemin={renk.lime} ad={GORUNUM_ADI[d.gorunum][0]} not={`${d.adet} okunmamış bildirim`} bas={() => gorunumSec(d.gorunum)} />)}
        </Bolum>
      )}
      {hata ? (
        <Durum baslik="Bildirimler yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : !veri ? (
        <Durum />
      ) : veri.length === 0 ? (
        <Durum simge="zil" baslik="Bildiriminiz bulunmuyor" metin="Hesabınızla ilgili gelişmeler bu bölümde listelenir." />
      ) : (
        <>
          {okunmamis > 0 && (
            <View style={s.ust}>
              <Text style={s.adet}>{okunmamis} okunmamış bildirim</Text>
              <Pressable accessibilityRole="button" onPress={() => bildirimServisi.hepsiOkundu(hedef).then(tazele, () => {})} style={({ pressed }) => [s.hepsi, pressed && { opacity: 0.75 }]}>
                <Text style={s.hepsiYazi}>Tümünü okundu say</Text>
              </Pressable>
            </View>
          )}
          {gunlereAyir(veri, simdi).map((g) => (
            <Bolum key={g.ad} ad={g.ad}>
              {g.liste.map((b) => <Satir key={b.id} b={b} bas={() => ac(b)} />)}
            </Bolum>
          ))}
        </>
      )}
    </Adim>
  );
}

const Satir = gruplanir(function Satir({ b, bas }: { b: Bildirim; bas: () => void }) {
  const grupta = useGrupta();
  const saat = saatDakika(b.zaman);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={[b.okundu ? null : 'Okunmamış', b.baslik, b.metin, saat].filter(Boolean).join(', ')} onPress={bas} style={({ pressed }) => [s.satir, grupta && { borderRadius: 0, backgroundColor: 'transparent' }, pressed && { opacity: 0.75 }]}>
      <SimgeKutu ad={BILDIRIM[b.kod].simge} boy={40} zemin={b.okundu ? renk.zemin : renk.lime} />
      <View style={{ flex: 1 }}>
        <View style={s.baslikSatiri}>
          <Text maxFontSizeMultiplier={1.4} style={[s.baslik, b.okundu && { fontFamily: yazi.normal }]}>{b.baslik}</Text>
          <Text style={s.saat} maxFontSizeMultiplier={1.2}>{saat}</Text>
        </View>
        <Text style={s.metin} maxFontSizeMultiplier={1.5}>{b.metin}</Text>
      </View>
    </Pressable>
  );
});

const s = StyleSheet.create({
  ust: { marginBottom: 16, flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' },
  adet: { fontFamily: yazi.normal, fontSize: 16, color: renk.soluk },
  hepsi: { minHeight: 44, borderRadius: 22, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: renk.kart },
  hepsiYazi: { fontFamily: yazi.orta, fontSize: 15, color: renk.murekkep },
  satir: { borderRadius: 24, paddingLeft: 12, paddingRight: 16, paddingVertical: 12, flexDirection: 'row', gap: 12, backgroundColor: renk.kart },
  baslikSatiri: { flexDirection: 'row', gap: 10, alignItems: 'baseline' },
  baslik: { flex: 1, fontFamily: yazi.orta, fontSize: 16, lineHeight: 22, color: renk.murekkep },
  saat: { fontFamily: yazi.normal, fontSize: 14, color: renk.soluk, fontVariant: ['tabular-nums'] },
  metin: { marginTop: 1, fontFamily: yazi.normal, fontSize: 14, lineHeight: 19, color: renk.soluk },
});
