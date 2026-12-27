import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { BackHandler, View } from 'react-native';

import { geriGit } from '@/tasarim/geri';
import { useOturum } from '@/giris/oturum';
import { telefonBicimle, tesisTelefonuYaz } from '@/giris/telefon';
import { AntrenorFormu } from '@/panel/AntrenorFormu';
import { KortFormu } from '@/panel/KortFormu';
import { useKonum } from '@/konum/Konum';
import { BilgiAlanlari, OnayAlani, SaatAlanlari, kapanisYaz, onaySecenekleri } from '@/panel/TesisAlanlari';
import { useIslem } from '@/rezervasyon/islem';
import { antrenorHatasi, bilgiHatasi } from '@/rezervasyon/kurallar';
import { Liste } from '@/tasarim/grup';
import { Bolum, SatirDugme } from '@/tasarim/form';
import { sor } from '@/tasarim/Popup';
import { Adim, AnaDugme, Durum, Hata, Ikincil } from '@/tasarim/parcalar';
import { renk } from '@/tasarim/tema';
import { Vurgu } from '@/tasarim/Vurgu';
import { kortNotu, saatYaz, tl } from '@/tesis/saat';
import type { YeniTesis } from '@/tesis/tipler';
import { panelServisi } from '@/tesis/veri';

const BOS: YeniTesis = { ad: '', semt: '', sehir: '', adres: '', acilis: 8, kapanis: 23, aksam: 18, onay: 'otomatik', kortlar: [], antrenorler: [] };
const ADIMLAR = ['Tesis bilgileri', 'Çalışma düzeni', 'Kortlar', 'Antrenörler', 'Kontrol ve onay'];
const ANTRENORLER = 3;

export default function TesisEkle() {
  const { kullanici, yetkileriYenile } = useOturum();
  const { il } = useKonum();
  const [bos] = useState({ ...BOS, sehir: il ?? '', iletisimAd: kullanici?.ad ?? '' });
  const [t, setT] = useState(bos);
  const degis = (yeni: Partial<YeniTesis>) => setT((x) => ({ ...x, ...yeni }));
  const [adim, setAdim] = useState(0);
  // Ders paketleri sunucuya taşınana kadar antrenör adımı yalnızca örnek üyelikte görünür.
  const adimlar = ADIMLAR.filter((_, i) => i !== ANTRENORLER || !kullanici?.sunucu);
  const sira = adimlar.indexOf(ADIMLAR[adim]);
  const adimaGit = (yeni: number) => setAdim(ADIMLAR.indexOf(adimlar[yeni]));
  /** Açık alt form; sira, listenin dışındaysa yeni kayıttır. */
  const [form, setForm] = useState<{ tur: 'kort' | 'antrenor'; sira: number } | null>(null);
  const { bekliyor, hata, setHata, calistir } = useIslem();

  const geri = () => {
    if (bekliyor) return;
    setHata('');
    if (form) setForm(null);
    else if (sira > 0) adimaGit(sira - 1);
    else if (JSON.stringify(t) === JSON.stringify(bos)) geriGit();
    else
      sor('Tesis kaydından çık', 'Girdiğiniz bilgiler kaydedilmeyecektir.', [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Çık', style: 'destructive', onPress: geriGit },
      ]);
  };
  useEffect(() => {
    const dinle = BackHandler.addEventListener('hardwareBackPress', () => {
      geri();
      return true;
    });
    return () => dinle.remove();
  });

  if (!kullanici) return null;
  const ileri = (sorun: string | null = null) => {
    setHata(sorun ?? '');
    if (!sorun) adimaGit(sira + 1);
  };
  const saatSorunu = t.acilis >= t.kapanis ? 'Kapanış saati açılış saatinden sonra olmalıdır.' : t.aksam < t.acilis || t.aksam > t.kapanis ? 'Akşam tarifesi çalışma saatleri içinde başlamalıdır.' : null;
  // Kayıt tamamlanınca kişi doğrudan tesis görünümüne geçer; bu ekran kapanır.
  const tamamla = () =>
    calistir(async () => {
      await panelServisi.tesisEkle({ telefon: kullanici.telefon, ad: kullanici.ad }, t);
      await yetkileriYenile('tesis');
    });

  const govde = () => {
    if (form?.tur === 'kort') {
      const mevcut = t.kortlar[form.sira];
      return (
        <KortFormu
          mevcut={mevcut}
          adet={t.kortlar.length}
          aksam={t.aksam}
          hata={hata}
          geri={geri}
          kaydet={(k) => {
            if (t.kortlar.some((x) => x.id !== k.id && x.ad.toLocaleLowerCase('tr') === k.ad.toLocaleLowerCase('tr'))) return setHata('Aynı ada sahip birden fazla kort tanımlanamaz.');
            degis({ kortlar: mevcut ? t.kortlar.map((x) => (x.id === k.id ? k : x)) : [...t.kortlar, k] });
            geri();
          }}
          kaldir={() => {
            degis({ kortlar: t.kortlar.filter((_, i) => i !== form.sira) });
            geri();
          }}
        />
      );
    }
    if (form) {
      const mevcut = t.antrenorler[form.sira];
      return (
        <AntrenorFormu
          mevcut={mevcut}
          hata={hata}
          geri={geri}
          kaydet={(a) => {
            const liste = mevcut ? t.antrenorler.map((x, i) => (i === form.sira ? a : x)) : [...t.antrenorler, a];
            const sorun = antrenorHatasi(liste);
            if (sorun) return setHata(sorun);
            degis({ antrenorler: liste });
            geri();
          }}
          cikar={() => {
            degis({ antrenorler: t.antrenorler.filter((_, i) => i !== form.sira) });
            geri();
          }}
        />
      );
    }
    const alt = [
      <AnaDugme key="0" ad="Devam et" bas={() => ileri(bilgiHatasi(t) ?? (t.nokta ? null : 'Lütfen tesisinizin haritadaki yerini doğrulayınız.'))} />,
      <AnaDugme key="1" ad="Devam et" bas={() => ileri(saatSorunu)} />,
      <AnaDugme key="2" ad="Devam et" pasif={t.kortlar.length === 0} bas={() => ileri()} />,
      <AnaDugme key="3" ad={t.antrenorler.length === 0 ? 'Antrenör eklemeden devam et' : 'Devam et'} bas={() => ileri()} />,
      <AnaDugme key="4" ad="İncelemeye gönder" bekliyor={bekliyor} bas={tamamla} />,
    ][adim];
    return (
      <Adim key={adim} baslik={ADIMLAR[adim]} aciklama={`Tesis kaydı, ${adimlar.length} adımdan ${sira + 1}. adım`} geri={geri} alt={<><Hata metin={hata} />{alt}</>}>
        <View style={{ flexDirection: 'row', gap: 5, marginBottom: 24 }} accessible={false}>
          {adimlar.map((ad, i) => <View key={ad} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: i <= sira ? renk.murekkep : renk.pasif }} />)}
        </View>
        {adim === 0 && <BilgiAlanlari b={t} degis={degis} />}
        {adim === 1 && (
          <>
            <SaatAlanlari a={t} degis={degis} />
            <Bolum ad="Onay yöntemi"><OnayAlani onay={t.onay} aksam={t.aksam} sec={(onay) => degis({ onay })} /></Bolum>
          </>
        )}
        {adim === 2 && (
          <Liste>
            {t.kortlar.length === 0 && <Durum simge="kort" baslik="Henüz kort eklenmedi" metin="Her kortun zeminini ve saatlik ücretini ayrı ayrı belirleyebilirsiniz." />}
            {t.kortlar.map((k, sira) => (
              <SatirDugme key={k.id} simge="kort" ad={k.ad} not={`${kortNotu(k)}\nGündüz ${tl(k.gunduzFiyat)}, akşam ${tl(k.aksamFiyat)}`} bas={() => setForm({ tur: 'kort', sira })} />
            ))}
            <Ikincil simge="arti" ad="Kort ekle" bas={() => setForm({ tur: 'kort', sira: t.kortlar.length })} />
          </Liste>
        )}
        {adim === 3 && (
          <Liste>
            {t.antrenorler.length === 0 && <Durum simge="kisiler" baslik="Henüz antrenör eklenmedi" metin="Özel ders sunuyorsanız antrenörlerinizi ekleyiniz. Bu adımı daha sonra da tamamlayabilirsiniz." />}
            {t.antrenorler.map((a, sira) => (
              <SatirDugme key={a.telefon} kisi ad={a.ad} not={`+90 ${telefonBicimle(a.telefon)}`} bas={() => setForm({ tur: 'antrenor', sira })} />
            ))}
            <Ikincil simge="arti" ad="Antrenör ekle" bas={() => setForm({ tur: 'antrenor', sira: t.antrenorler.length })} />
          </Liste>
        )}
        {adim === 4 && (
          <Liste>
            <Vurgu simge="belge" zemin={renk.lime} bosluk={4} baslik="Tesisiniz incelendikten sonra yayımlanır" metin="Bilgileriniz onaylandığında tesisiniz oyunculara gösterilir. İnceleme sürerken tesis yönetimini kullanabilirsiniz." />
            <SatirDugme simge="bina" ad={t.ad.trim()} not={[t.adres.trim(), `${t.semt.trim()}, ${t.sehir.trim()}`, t.iletisimAd?.trim(), t.iletisimTelefon && tesisTelefonuYaz(t.iletisimTelefon)].filter(Boolean).join('\n')} deger="Düzenle" bas={() => setAdim(0)} />
            <SatirDugme simge="gecmis" ad={`${saatYaz(t.acilis)} - ${kapanisYaz(t.kapanis)}`} not={`Akşam tarifesi ${kapanisYaz(t.aksam)}\n${onaySecenekleri(t.aksam).find((o) => o.deger === t.onay)?.ad}`} deger="Düzenle" bas={() => setAdim(1)} />
            <SatirDugme simge="kort" ad={`${t.kortlar.length} kort`} not={t.kortlar.map((k) => `${k.ad}: ${kortNotu(k)}`).join('\n')} deger="Düzenle" bas={() => setAdim(2)} />
            {!kullanici.sunucu && <SatirDugme simge="kisiler" ad={t.antrenorler.length > 0 ? `${t.antrenorler.length} antrenör` : 'Antrenör eklenmedi'} not={t.antrenorler.map((a) => a.ad).join(', ') || undefined} deger="Düzenle" bas={() => setAdim(ANTRENORLER)} />}
          </Liste>
        )}
      </Adim>
    );
  };

  return (
    <>
      <Stack.Screen options={{ gestureEnabled: false }} />
      {govde()}
    </>
  );
}
