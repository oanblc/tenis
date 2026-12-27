import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { izinSor } from '@/bildirim/izinSor';
import { useOturum } from '@/giris/oturum';
import { DOLU_METNI, payi, teklifDurumu, type TeklifDurumu } from '@/rakip/kurallar';
import { cakismaSor } from '@/rezervasyon/cakisma';
import { useIslem } from '@/rezervasyon/islem';
import { BilgiKarti } from '@/rezervasyon/Kart';
import { BilgiKutusu } from '@/tasarim/BilgiKutusu';
import { SatirDugme } from '@/tasarim/form';
import { geriGit } from '@/tasarim/geri';
import { Adim, AnaDugme, Durum, Hata, Ikincil } from '@/tasarim/parcalar';
import { sor } from '@/tasarim/Popup';
import { kortNotu, tl, zamanYaz } from '@/tesis/saat';
import { rakipServisi, useSimdi, useVeri } from '@/tesis/veri';

const METIN: Record<'gelen' | 'giden', Record<TeklifDurumu, [baslik: string, aciklama: string]>> = {
  gelen: {
    bekliyor: ['Size maç teklif edildi', 'Kabul ettiğinizde kort, teklifi gönderen oyuncu adına ayrılır.'],
    kabul: ['Teklifi kabul ettiniz', 'Kortun durumunu rezervasyon sayfasından izleyebilirsiniz.'],
    ret: ['Teklifi kabul etmediniz', ''],
    karsi: ['Farklı bir saat önerdiniz', 'Bu teklifin yerine sizin öneriniz geçmiştir.'],
    geri: ['Teklif geri çekildi', 'Bu teklif artık yanıtlanamaz.'],
    dolu: ['Kort ayrılamadı', 'Seçilen saat için kort ayrılamamıştır.'],
    'suresi-doldu': ['Teklifin süresi doldu', 'Teklif süresi içinde yanıtlanmamıştır.'],
  },
  giden: {
    bekliyor: ['Yanıt bekleniyor', 'Rakibiniz kabul ettiğinde kort adınıza ayrılır ve size bildirim gönderilir.'],
    kabul: ['Teklifiniz kabul edildi', 'Kortun durumunu rezervasyon sayfasından izleyebilirsiniz.'],
    ret: ['Teklifiniz kabul edilmedi', ''],
    karsi: ['Rakibiniz farklı saat önerdi', 'Yeni önerinin durumunu teklifler bölümünde görebilirsiniz.'],
    geri: ['Teklif geri çekildi', 'Bu teklif için kort ayrılmamıştır.'],
    dolu: ['Kort ayrılamadı', 'Seçilen saat için kort ayrılamamıştır.'],
    'suresi-doldu': ['Teklifin süresi doldu', 'Rakibiniz teklifi süresi içinde yanıtlamamıştır.'],
  },
};

export default function TeklifEkrani() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const telefon = useOturum().kullanici?.telefon ?? '';
  const simdi = useSimdi(15_000);
  const { veri, hata: yuklenemedi, yenile, tazele } = useVeri(`teklif:${telefon}:${id}`, async () => {
    const t = await rakipServisi.teklif(telefon, id);
    if (!t) return { t, oyuncu: null, teklifler: [] };
    const [oyuncu, teklifler] = await Promise.all([rakipServisi.oyuncu(telefon, t.rakip.no), rakipServisi.teklifler(telefon)]);
    return { t, oyuncu, teklifler };
  });
  const t = veri?.t;
  const { bekliyor, hata, calistir } = useIslem();
  if (!t) {
    return (
      <Adim baslik="Maç teklifi" aciklama="" geri={geriGit}>
        {yuklenemedi ? <Durum baslik="Teklif yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
          : t === null ? <Durum baslik="Teklif bulunamadı" metin="Bu teklif size ait değildir veya kaldırılmıştır." dugme="Geri dön" bas={geriGit} /> : <Durum />}
      </Adim>
    );
  }
  const durum = teklifDurumu(t, simdi);
  /** Rakibe ulaşılamıyorsa veya ona gönderilmiş bir teklif yanıt bekliyorsa yeni saat önerilemez. */
  const onerilebilir = Boolean(veri.oyuncu) && !veri.teklifler.some((x) => !x.gelen && x.rakip.no === t.rakip.no && teklifDurumu(x, simdi) === 'bekliyor');
  const yon = t.gelen ? 'gelen' : 'giden';
  const [baslik, genel] = METIN[yon][durum];
  const aciklama = t.doluNedeni ? DOLU_METNI[t.doluNedeni][yon] : genel;
  const rezervasyon = (rezId: string) => router.push(t.gelen ? { pathname: '/davet/[id]', params: { id: rezId } } : { pathname: '/rezervasyon/[id]', params: { id: rezId } });
  const kabulEt = () =>
    calistir(async () => {
      if (!(await cakismaSor(telefon, t, 'Yine de kabul et'))) return;
      try {
        await rakipServisi.yanitla(telefon, id, 'kabul');
      } catch (e) {
        // Kort ayrılamadıysa neden, yenilenen sayfanın başında gösterilir.
        if ((await rakipServisi.teklif(telefon, id))?.doluNedeni) return;
        throw e;
      } finally {
        tazele();
      }
      const son = await rakipServisi.teklif(telefon, id);
      if (son?.rezId) rezervasyon(son.rezId);
      izinSor(telefon);
    });
  const kapat = (is: () => Promise<unknown>, bildirim: string) => () => calistir(async () => { try { await is(); } finally { tazele(); } }, undefined, bildirim);
  const reddetSor = () =>
    sor('Teklifi reddet', `Yanıtınız ${t.rakip.ad} adlı oyuncuya bildirilir.`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Reddet', style: 'destructive', onPress: kapat(() => rakipServisi.yanitla(telefon, id, 'ret'), 'Teklif reddedildi.') },
    ]);
  const geriSor = () =>
    sor('Teklifi geri çek', `${t.rakip.ad} bu teklifi artık yanıtlayamaz.`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Geri çek', style: 'destructive', onPress: kapat(() => rakipServisi.geriCek(telefon, id), 'Teklif geri çekildi.') },
    ]);
  /** Aynı tesisin saatleri açılır; geri dönüldüğünde başka bir tesis seçilebilir. */
  const baskaSaat = () => {
    router.push({ pathname: '/teklif-tesis', params: { rakip: t.rakip.no } });
    router.push({ pathname: '/tesis/[id]', params: { id: t.tesisId, rakip: t.rakip.no } });
  };
  const pay = payi(t);
  return (
    <Adim
      baslik={baslik}
      aciklama={aciklama}
      geri={geriGit}
      alt={
        <View style={{ gap: 8 }}>
          {/* Kort ayrılamadığında neden sayfanın başında yazılıdır. */}
          {durum !== 'dolu' && <Hata metin={hata} />}
          {durum === 'kabul' && t.rezId ? (
            <AnaDugme ad="Rezervasyonu görüntüle" bas={() => rezervasyon(t.rezId!)} />
          ) : durum === 'karsi' ? (
            <AnaDugme ad="Teklifleri görüntüle" bas={() => router.dismissTo({ pathname: '/rakip-bul', params: { bolum: 'teklifler' } })} />
          ) : durum !== 'bekliyor' ? (
            onerilebilir && <AnaDugme ad="Farklı saat öner" bas={baskaSaat} />
          ) : t.gelen ? (
            <>
              <AnaDugme ad="Teklifi kabul et" simge="onay" bekliyor={bekliyor} bas={kabulEt} />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {onerilebilir && <View style={{ flex: 3 }}><Ikincil tekSatir ad="Farklı saat öner" bas={baskaSaat} /></View>}
                <View style={{ flex: 2 }}><Ikincil tekSatir tehlikeli ad="Reddet" bas={reddetSor} /></View>
              </View>
            </>
          ) : (
            <Ikincil tehlikeli ad="Teklifi geri çek" bas={geriSor} />
          )}
        </View>
      }>
      <View style={{ gap: 12 }}>
        {veri.oyuncu && <SatirDugme kisi ad={t.rakip.ad} not="Oyuncu profilini görüntüle" bas={() => router.push({ pathname: '/oyuncu/[no]', params: { no: t.rakip.no } })} />}
        {t.mesaj !== '' && <BilgiKutusu metin={t.mesaj} satirlar={[]} />}
        <BilgiKarti
          zemin={t.zemin}
          gun={t.gun}
          saat={t.saat}
          sure={t.sure}
          satirlar={[
            ...(veri.oyuncu ? [] : [['Rakip', t.rakip.ad] as [string, string]]),
            ['Tesis', `${t.tesisAd}, ${t.semt}`],
            ['Kort', `${t.kortAd}, ${kortNotu(t).toLocaleLowerCase('tr')}`],
            ['Kort ücreti', `${tl(t.tutar)}, tesiste ödenir`],
            ['Sizin payınız', pay === 0 ? 'Rakibiniz öder' : tl(pay)],
            ...(durum === 'bekliyor' ? [['Son yanıt', zamanYaz(t.sonYanit, simdi)] as [string, string]] : []),
          ]}
        />
        {!veri.oyuncu && <SatirDugme simge="uyari" ad="Oyuncuyu şikâyet et" bas={() => router.push({ pathname: '/sikayet/[no]', params: { no: t.rakip.no } })} />}
      </View>
    </Adim>
  );
}
