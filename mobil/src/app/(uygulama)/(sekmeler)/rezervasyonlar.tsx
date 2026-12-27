import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import type { DavetliKayit } from '@/davet/kurallar';
import { Zil } from '@/bildirim/Zil';
import { useOturum } from '@/giris/oturum';
import { Maclar } from '@/mac/Maclar';
import { suresi, DURUM_ADI, ayir, durumu, type Durum as RezervasyonDurumu, type Rezervasyon } from '@/rezervasyon/kurallar';
import { islemHatasi } from '@/rezervasyon/islem';
import type { SaatTakibi } from '@/rezervasyon/takip';
import { Bolum, Bolumler, KayitSatiri, SatirDugme } from '@/tasarim/form';
import { Liste, gruplanir } from '@/tasarim/grup';
import { Adim, Durum, Ikincil } from '@/tasarim/parcalar';
import { bildir, sor } from '@/tasarim/Popup';
import { renk } from '@/tasarim/tema';
import { gunOrta, saatYaz } from '@/tesis/saat';
import { davetServisi, rezervasyonServisi, takipServisi, useSimdi, useVeri } from '@/tesis/veri';

type Sekme = 'yaklasan' | 'gecmis' | 'maclar';
const BOLUMLER: { deger: Sekme; ad: string }[] = [{ deger: 'yaklasan', ad: 'Yaklaşan' }, { deger: 'gecmis', ad: 'Geçmiş' }, { deger: 'maclar', ad: 'Maçlar' }];
const ZEMIN: Partial<Record<RezervasyonDurumu, string>> = { onayli: renk.lime, bekliyor: renk.bekleme };

export default function Rezervasyonlar() {
  const { kullanici } = useOturum();
  const simdi = useSimdi(15_000);
  const [bolum, setBolum] = useState<Sekme>('yaklasan');
  const { yeni } = useLocalSearchParams<{ yeni?: string }>();
  // Geçmiş bölümü açıkken yapılan yeni rezervasyon gözden kaçmasın.
  useEffect(() => {
    if (yeni) setBolum('yaklasan');
  }, [yeni]);
  const telefon = kullanici?.telefon ?? '';
  const { veri, hata, yenile } = useVeri(`rezervasyonlar:${telefon}`, async (): Promise<(Rezervasyon | DavetliKayit)[]> => {
    const [kendi, davetli] = await Promise.all([rezervasyonServisi.listele(telefon), davetServisi.listele(telefon)]);
    return [...kendi, ...davetli];
  });
  const { veri: takipler, tazele } = useVeri(`takipler:${telefon}`, () => takipServisi.listele(telefon));
  const birak = (t: SaatTakibi) => takipServisi.birak(telefon, t.id).then(() => { tazele(); bildir('Saat takibi sona erdi.'); }, (e) => sor('İşleminiz tamamlanamadı', islemHatasi(e)));
  const liste = veri && bolum !== 'maclar' ? ayir(veri, simdi)[bolum] : [];

  return (
    <Adim baslik="Rezervasyonlarım" sag={<Zil />} aciklama="">
      <View style={{ gap: 12 }}>
      <Bolumler secenekler={BOLUMLER} secili={bolum} sec={setBolum} />
      {bolum === 'yaklasan' && <Ikincil simge="bilet" ad="Davet koduyla katıl" bas={() => router.push('/davet-katil')} />}
      {bolum === 'maclar' ? (
        <Maclar telefon={telefon} simdi={simdi} />
      ) : hata ? (
        <Durum baslik="Rezervasyonlarınız yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : !veri ? (
        <Durum />
      ) : liste.length > 0 ? (
        <Liste>{liste.map((r) => <Satir key={r.id} r={r} simdi={simdi} />)}</Liste>
      ) : bolum === 'yaklasan' ? (
        <Durum simge="takvim" baslik="Yaklaşan rezervasyonunuz bulunmuyor" metin="Tesislerin uygun saatlerini inceleyerek yeni bir rezervasyon oluşturabilirsiniz." dugme="Tesisleri görüntüle" bas={() => router.navigate('/(uygulama)/(sekmeler)')} />
      ) : (
        <Durum simge="gecmis" baslik="Geçmiş rezervasyonunuz bulunmuyor" metin="Tamamlanan ve iptal edilen rezervasyonlarınız bu bölümde listelenir." />
      )}
      {bolum === 'yaklasan' && takipler && takipler.length > 0 && (
        <Bolum ad="Takip ettiğiniz saatler" not="Saat boşaldığında size bildirim gönderilir.">
          {takipler.map((t) => (
            <KayitSatiri key={t.id} simge="zil" ad={`${gunOrta(t.gun, simdi)} ${saatYaz(t.saat)}`} not={`${t.tesisAd}, ${t.kortAd}`} kaldir={{ ad: `${gunOrta(t.gun, simdi)} ${saatYaz(t.saat)} takibini bırak`, bas: () => birak(t) }} />
          ))}
        </Bolum>
      )}
      </View>
    </Adim>
  );
}

const Satir = gruplanir(function Satir({ r, simdi }: { r: Rezervasyon | DavetliKayit; simdi: number }) {
  const davetli = 'davetli' in r;
  const durum = durumu(r, simdi);
  return (
    <SatirDugme
      sol={{ buyuk: saatYaz(r.saat), kucuk: `${suresi(r)} saat` }}
      ad={gunOrta(r.gun, simdi)}
      etiket={{ ad: DURUM_ADI[durum], zemin: r.ders && durum === 'onayli' ? renk.ders : ZEMIN[durum] }}
      not={[`${r.tesisAd}, ${r.kortAd.replace(/ (?=\d+$)/, '\u00A0')}`, r.ders && `Ders: ${r.ders.antrenorAd}`, davetli && `Davet eden: ${r.ad}`].filter(Boolean).join('\n')}
      bas={() => router.push({ pathname: davetli ? '/davet/[id]' : '/rezervasyon/[id]', params: { id: r.id } })}
    />
  );
});
