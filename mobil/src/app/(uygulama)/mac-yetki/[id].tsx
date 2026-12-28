import * as Linking from 'expo-linking';
import { useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';

import { geriGit } from '@/tasarim/geri';
import { useGiriseYonlendir } from '@/giris/OrnekHesap';
import { useOturum } from '@/giris/oturum';
import { macDurumu, sonucDurumu } from '@/mac/kurallar';
import { useIslem } from '@/rezervasyon/islem';
import { sunucuda } from '@/sunucu/kimlik';
import { Bolum, SecimListesi } from '@/tasarim/form';
import { renk, yazi } from '@/tasarim/tema';
import { Vurgu } from '@/tasarim/Vurgu';
import { Adim, Durum, Hata, Ikincil } from '@/tasarim/parcalar';
import { KATILMA_YOLU, qrAdresi } from '@/mac/kodBaglantisi';
import { QrKod } from '@/tasarim/QrKod';
import { macServisi, useSimdi, useVeri } from '@/tesis/veri';
import { YayinTercihi } from '@/yayin/YayinTercihi';

const BEN = -1;

const s = StyleSheet.create({
  kart: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 12, borderRadius: 28, backgroundColor: renk.lime },
  not: { fontFamily: yazi.normal, fontSize: 15, lineHeight: 21, color: renk.murekkep },
  kod: { marginTop: 4, fontFamily: yazi.ince, fontSize: 40, lineHeight: 48, letterSpacing: -0.5, color: renk.murekkep, fontVariant: ['tabular-nums'] },
});

export default function MacYetkisi() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { kullanici } = useOturum();
  const telefon = kullanici?.telefon ?? '';
  const simdi = useSimdi();
  const yonlendir = useGiriseYonlendir();
  const yerel = !sunucuda(id);
  const { veri, hata: yuklenemedi, yenile, tazele } = useVeri(`mac:${telefon}:${id}`, () => macServisi.mac(telefon, id));
  const { hata, calistir } = useIslem();
  useEffect(() => {
    const sayac = setInterval(tazele, 3000);
    return () => clearInterval(sayac);
  }, []);
  const devam = veri ? macDurumu(veri, simdi) === 'devam' : false;
  const y = veri && (devam || sonucDurumu(veri, simdi) === 'bekliyor') ? veri.yonetim : null;
  return (
    <Adim baslik="Paylaş ve yetki" aciklama={veri?.sirali ? 'Maç koduyla katılanlar skoru canlı izler ve anı çekebilir. Sonucu, maçı kaybeden oyuncu onaylar.' : 'Maç koduyla katılanlar skoru canlı izler ve anı çekebilir. Rakibinizi belirttiğinizde maç sonucu onayına sunulur.'} geri={geriGit}>
      {yuklenemedi ? (
        <Durum baslik="Maç bilgileri yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : veri === undefined ? (
        <Durum />
      ) : !y ? (
        <Durum baslik="İşlem yapılamaz" metin="Bu maç için paylaşım, yetki ve rakip bilgisi artık değiştirilemez." />
      ) : (
        <>
          {yerel && <Vurgu simge="uyari" baslik="Bu maça başka telefondan katılınamaz" metin={`Maç örnek hesapla başlatıldığı için yalnızca bu telefondadır. ${kullanici?.sunucu ? 'Hesabınız sunucuya bağlıdır; bu maçı bitirip yeni bir maç başlatınız.' : 'SMS ile girişe açık bir numarayla giriş yaparak yeni bir maç başlatınız.'}`}>
            {!kullanici?.sunucu && <Ikincil ad="Numaramla giriş yap" bas={() => yonlendir('Oturumunuz kapatılacaktır. SMS ile gelen kodla giriş yaptıktan sonra yeni bir maç başlatabilirsiniz.')} />}
          </Vurgu>}
          <Bolum ad="Maç kodu" not="Katılmak için uygulamada Rezervasyon sekmesinin Maçlar bölümü açılır.">
            <View style={s.kart}>
              <QrKod ad="Maça katılım QR kodu" boy={156} metin={qrAdresi(Linking.createURL(KATILMA_YOLU, { queryParams: { kod: y.kod } }))} />
              <View style={{ flex: 1 }}>
                <Text style={s.not} maxFontSizeMultiplier={1.3}>QR kodu okutunuz veya bu kodu giriniz</Text>
                <Text selectable accessibilityLabel={`Maç kodu ${[...y.kod].join(' ')}`} style={s.kod} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>{y.kod.slice(0, 3)} {y.kod.slice(3)}</Text>
              </View>
            </View>
            {!yerel && <Ikincil ad="Kodu paylaş" bas={() => void Share.share({ message: `${kullanici?.ad} sizi tenis maçının canlı skoruna davet etmektedir. Uygulamada Rezervasyon sekmesindeki Maçlar bölümüne girerek ${y.kod} koduyla katılabilirsiniz.` }).catch(() => {})} />}
          </Bolum>
          {veri?.yayin && <View style={{ marginBottom: 24 }}><YayinTercihi m={veri} telefon={telefon} tazele={tazele} /></View>}
          {y.katilanlar.length === 0 && <Vurgu simge="kisiler" zemin={renk.kart} baslik="Henüz katılan bulunmuyor" metin={`Kişiler maç koduyla katıldığında ${veri?.sirali ? '' : 'rakibinizi belirtebilir ve '}skor girme yetkisi verebilirsiniz.`} />}
          {!veri?.sirali && y.katilanlar.length > 0 && <Bolum ad="Rakibiniz kim?" not="Maç sonucunu yalnızca burada belirttiğiniz kişi onaylayabilir.">
              <SecimListesi
                secenekler={[{ deger: BEN, ad: 'Henüz belirtilmedi' }, ...y.katilanlar.map((k) => ({ deger: k.no, ad: k.ad }))]}
                secili={y.rakipNo ?? BEN}
                sec={(no) => calistir(() => macServisi.rakipBelirle(telefon, id, no === BEN ? null : no).finally(tazele), undefined, 'Değişiklik kaydedildi.')}
              />
          </Bolum>}
          {devam && y.katilanlar.length > 0 && <Bolum ad="Skoru kim girecek?" not="Yetkiyi dilediğiniz zaman geri alabilirsiniz.">
            <SecimListesi
              secenekler={[{ deger: BEN, ad: 'Ben' }, ...y.katilanlar.map((k) => ({ deger: k.no, ad: k.ad }))]}
              secili={y.girenNo ?? BEN}
              sec={(no) => calistir(() => macServisi.yetkiVer(telefon, id, no === BEN ? null : no).finally(tazele), undefined, 'Değişiklik kaydedildi.')}
            />
          </Bolum>}
          <Hata metin={hata} />
        </>
      )}
    </Adim>
  );
}
