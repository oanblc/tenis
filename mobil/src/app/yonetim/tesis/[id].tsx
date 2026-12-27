import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { sormadanCik, useAltSayfa } from '@/tasarim/ayrilma';
import { geriGit } from '@/tasarim/geri';
import { useOturum } from '@/giris/oturum';
import { telefonBicimle, tesisTelefonuYaz } from '@/giris/telefon';
import { kapanisYaz, onaySecenekleri } from '@/panel/TesisAlanlari';
import { Liste } from '@/tasarim/grup';
import { BilgiKutusu } from '@/tasarim/BilgiKutusu';
import { useIslem } from '@/rezervasyon/islem';
import { Bolum } from '@/tasarim/form';
import { sor } from '@/tasarim/Popup';
import { Adim, AnaDugme, Durum, Hata, Ikincil, MetinAlani } from '@/tasarim/parcalar';
import { Harita } from '@/tesis/Harita';
import { kortNotu, saatYaz, tl } from '@/tesis/saat';
import { useVeri, yonetimServisi } from '@/tesis/veri';
import { DOGRULAMA_ADI, NEDEN_SINIRI, type Basvuru } from '@/yonetim/kurallar';

export default function TesisIncelemesi() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const telefon = useOturum().kullanici?.telefon ?? '';
  const { veri, hata, yenile } = useVeri(`basvuru:${telefon}:${id}`, () => yonetimServisi.basvuru(telefon, id));
  if (veri) return <Inceleme b={veri} telefon={telefon} />;
  return (
    <Adim baslik="Tesis incelemesi" aciklama="" geri={geriGit}>
      {hata ? <Durum baslik="Tesis bilgileri yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} /> : veri === null ? <Durum baslik="Tesis bulunamadı" metin="İnceleme listesinde bu tesise ait bir kayıt bulunmamaktadır." dugme="Geri dön" bas={geriGit} /> : <Durum />}
    </Adim>
  );
}

function Inceleme({ b: { tesis: t, yetkili, dogrulama }, telefon }: { b: Basvuru; telefon: string }) {
  const { bekliyor, hata, setHata, calistir } = useIslem();
  /** null değilse yetkiliye iletilecek açıklama yazılıyor. */
  const [neden, setNeden] = useState<string | null>(null);
  const geri = geriGit;
  const yayinda = dogrulama.durum === 'onayli';
  const onaySor = () =>
    sor('Tesisi onayla', `${t.ad} oyuncuların tesis listesinde yayımlanacaktır.`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Onayla', onPress: () => calistir(() => yonetimServisi.onayla(telefon, t.id), geri, 'Tesis yayımlandı.') },
    ]);
  const vazgec = () => {
    setHata('');
    setNeden(null);
  };

  const altKapat = useAltSayfa(neden !== null, Boolean(neden?.trim()), vazgec);

  if (neden !== null) {
    return (
      <Adim
        baslik={yayinda ? 'Yayından kaldır' : 'Düzeltme iste'}
        aciklama={yayinda ? 'Tesis, oyuncuların listesinden kaldırılır. Mevcut rezervasyonlar geçerliliğini korur.' : 'Açıklamanız tesis yetkilisine gösterilir. Yetkili, bilgileri düzelterek tesisi yeniden incelemeye gönderebilir.'}
        geri={altKapat}
        alt={
          <>
            <Hata metin={hata} />
            <AnaDugme ad={yayinda ? 'Yayından kaldır' : 'Yetkiliye ilet'} pasif={neden.trim().length < 5} bekliyor={bekliyor} bas={() => calistir(() => yonetimServisi.duzeltmeIste(telefon, t.id, neden), sormadanCik, yayinda ? 'Tesis yayından kaldırıldı.' : 'Açıklamanız yetkiliye iletildi.')} />
          </>
        }>
        <MetinAlani ad="Açıklama" value={neden} onChangeText={setNeden} maxLength={NEDEN_SINIRI} multiline scrollEnabled={false} />
      </Adim>
    );
  }
  return (
    <Adim
      baslik={t.ad}
      aciklama={DOGRULAMA_ADI[dogrulama.durum]}
      geri={geri}
      alt={
        <Liste>
          <Hata metin={hata} />
          {!yayinda && <AnaDugme simge="onay" ad="Tesisi onayla" bekliyor={bekliyor} bas={onaySor} />}
          {dogrulama.durum !== 'duzeltme' && <Ikincil tehlikeli={yayinda} ad={yayinda ? 'Yayından kaldır' : 'Düzeltme iste'} bas={() => setNeden('')} />}
        </Liste>
      }>
      {dogrulama.neden && <Bolum ad="İletilen açıklama"><BilgiKutusu satirlar={[]} metin={dogrulama.neden} /></Bolum>}
      <Bolum ad="Yetkili"><BilgiKutusu satirlar={[['Ad ve soyad', yetkili.ad], ['Telefon', `+90 ${telefonBicimle(yetkili.telefon)}`]]} /></Bolum>
      <Bolum ad="Tesis">
        <BilgiKutusu
          metin={`${t.adres ?? ''}\n${t.semt}, ${t.sehir}`.trim()}
          satirlar={[
            ['Haritadaki yer', t.nokta ? 'Belirlendi' : 'Belirlenmedi'],
            ['Yayımlanan yetkili', t.iletisimAd || 'Belirtilmedi'],
            ['Yayımlanan telefon', t.iletisimTelefon ? tesisTelefonuYaz(t.iletisimTelefon) : 'Belirtilmedi'],
            ['Çalışma saatleri', `${saatYaz(t.acilis)} - ${kapanisYaz(t.kapanis)}`],
            ['Onay yöntemi', onaySecenekleri(t.aksam).find((o) => o.deger === t.onay)?.ad ?? ''],
            ['Antrenör', t.antrenorler.length > 0 ? t.antrenorler.map((a) => a.ad).join(', ') : 'Tanımlı değil'],
          ]}
        />
        {t.nokta && <Harita adres={`${t.adres ?? ''}, ${t.semt}, ${t.sehir}`} nokta={t.nokta} />}
      </Bolum>
      <Bolum ad="Kortlar">
        {t.kortlar.map((k) => <BilgiKutusu key={k.id} satirlar={[[k.ad, kortNotu(k)], ['Gündüz ücreti', tl(k.gunduzFiyat)], ['Akşam ücreti', tl(k.aksamFiyat)]]} />)}
      </Bolum>
    </Adim>
  );
}
