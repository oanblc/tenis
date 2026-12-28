import { router, useLocalSearchParams } from 'expo-router';

import { geriGit } from '@/tasarim/geri';
import { formatAdi } from '@/mac/kurallar';
import { useOturum } from '@/giris/oturum';
import { useIslem } from '@/rezervasyon/islem';
import { BilgiKutusu } from '@/tasarim/BilgiKutusu';
import { Bolum, SatirDugme } from '@/tasarim/form';
import { sor } from '@/tasarim/Popup';
import { Adim, AnaDugme, Durum, GelistirmeNotu, Hata, Ikincil } from '@/tasarim/parcalar';
import { renk } from '@/tasarim/tema';
import { Olcumler, Vurgu } from '@/tasarim/Vurgu';
import { gunParcala, tl } from '@/tesis/saat';
import { turnuvaServisi, useSimdi, useVeri } from '@/tesis/veri';
import { TURNUVA_DURUM_ADI, baslamadi, etkin, kontenjan, musaitSaat, tarihYaz, turnuvaDurumu, type TurnuvaGorunumu } from '@/turnuva/kurallar';
import { MacKarti } from '@/turnuva/MacKarti';
import { macBasi, type TurnuvaMaci, yani } from '@/turnuva/maclar';

export default function TurnuvaEkrani() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const telefon = useOturum().kullanici?.telefon ?? '';
  const { veri, hata, yenile, tazele } = useVeri(`turnuva:${telefon}:${id}`, () => turnuvaServisi.getir(telefon, id));
  if (veri) return <Ayrinti x={veri} telefon={telefon} tazele={tazele} />;
  return (
    <Adim baslik="Turnuva" aciklama="" geri={geriGit}>
      {hata ? (
        <Durum baslik="Turnuva yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : veri === null ? (
        <Durum baslik="Turnuva bulunamadı" metin="Görüntülemek istediğiniz turnuva yayında değildir." />
      ) : (
        <Durum />
      )}
    </Adim>
  );
}

function Ayrinti({ x: { turnuva: t, yer, katilanlar, kendi, maclar, adlar }, telefon, tazele }: { x: TurnuvaGorunumu; telefon: string; tazele: () => void }) {
  const simdi = useSimdi();
  const { hata, calistir } = useIslem();
  const durum = turnuvaDurumu(t, simdi, maclar);
  const kayitli = kendi !== null && etkin(kendi);
  const surer = !['bitti', 'iptal'].includes(durum);
  const benim = kendi ? maclar.filter((m) => yani(m, kendi.id) !== null) : [];
  const sonucsuz = benim.filter((m) => !m.sonuc).sort((a, b) => (macBasi(a) ?? Infinity) - (macBasi(b) ?? Infinity));
  const siradaki = sonucsuz.filter((m) => simdi < (macBasi(m) ?? Infinity));
  const sonucBekleyen = sonucsuz.filter((m) => !siradaki.includes(m));
  const macKarti = (m: TurnuvaMaci) => <MacKarti key={m.id} liste="gunlu" m={m} adlar={adlar} simdi={simdi} bas={() => router.push({ pathname: '/turnuva-maci/[id]', params: { id: m.id } })} />;
  const sampiyonlar = maclar.filter((m) => m.tur === 2 && m.sonuc && m.sonuc.kazanan !== null);
  const adi = (id: string) => t.kategoriler.find((k) => k.id === id)?.ad ?? '';
  const degisti = kendi && kendi.kategoriId !== kendi.istenen;

  const kutu: { baslik: string; metin: string; zemin: string } | null = t.iptal
    ? { baslik: 'Turnuva iptal edildi', metin: 'Ayrıntılı bilgi için tesisle iletişime geçebilirsiniz.', zemin: renk.bekleme }
    : kendi?.durum === 'bekliyor'
      ? { baslik: 'Kaydınız onay bekliyor', metin: `${adi(kendi.istenen)} kategorisine kaydınız alınmıştır. Tesis yetkilisi kategorinizi değerlendirerek kaydınızı onaylayacaktır.`, zemin: renk.bekleme }
      : kendi?.durum === 'onayli'
        ? { baslik: `${adi(kendi.kategoriId)} kategorisindesiniz`, metin: `Kaydınız onaylanmıştır.${degisti ? ` Kategoriniz tesis tarafından ${adi(kendi.istenen)} yerine ${adi(kendi.kategoriId)} olarak belirlenmiştir.` : ''}${maclar.length === 0 && surer ? ' Maç programı, kayıtlar kapandıktan sonra tesis tarafından yayımlanacaktır.' : ''}`, zemin: renk.lime }
        : kendi?.durum === 'yedek'
          ? { baslik: 'Yedek listedesiniz', metin: `${adi(kendi.kategoriId)} kategorisinin kontenjanı dolmuştur. Yer açılması hâlinde tesis kaydınızı asıl listeye alabilir.`, zemin: renk.bekleme }
          : kendi?.durum === 'reddedildi'
            ? { baslik: 'Kaydınız onaylanmadı', metin: kendi.neden ?? 'Ayrıntılı bilgi için tesisle iletişime geçebilirsiniz.', zemin: renk.bekleme }
            : null;

  const cekilSor = () =>
    sor('Turnuvadan çekil', maclar.length > 0 ? 'Oynanmamış maçlarınız rakipleriniz lehine hükmen sonuçlanacaktır. Bu işlem geri alınamaz.' : 'Turnuva kaydınız silinecek ve yeriniz başka bir oyuncuya verilebilecektir.', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Çekil', style: 'destructive', onPress: () => calistir(() => turnuvaServisi.cekil(telefon, t.id).finally(tazele), undefined, 'Turnuvadan çekildiniz.') },
    ]);
  const kayitEkrani = () => router.push({ pathname: '/turnuva-kayit/[id]', params: { id: t.id } });

  return (
    <Adim
      baslik={t.ad}
      aciklama={`${yer.tesisAd}, ${yer.semt}\n${tarihYaz(t)}`}
      geri={geriGit}
      alt={
        <>
          <Hata metin={hata} />
          {!kayitli && durum === 'kayit' && kendi?.durum !== 'reddedildi' && <AnaDugme ad="Turnuvaya kayıt ol" bas={kayitEkrani} />}
        </>
      }>
      {kutu && (
        <Vurgu simge={kendi?.durum === 'onayli' && !t.iptal ? 'onay' : 'bilgi'} {...kutu} />
      )}
      <Olcumler
        liste={[
          { deger: Object.values(katilanlar).flat().length, ad: 'oyuncu' },
          { deger: t.kategoriler.length, ad: 'kategori' },
          maclar.length > 0 ? { deger: maclar.length, ad: 'maç' } : { deger: t.kategoriler.reduce((n, k) => n + kontenjan(t, k), 0), ad: 'kontenjan' },
        ]}
      />
      {sampiyonlar.length > 0 && <Bolum ad="Şampiyonlar"><BilgiKutusu satirlar={sampiyonlar.map((m) => [adi(m.kategoriId), adlar[m.oyuncular[m.sonuc!.kazanan!]!] ?? ''])} /></Bolum>}
      {sonucBekleyen.length > 0 && !t.iptal && <Bolum ad="Sonucu beklenen maçlarınız">{sonucBekleyen.map(macKarti)}</Bolum>}
      {maclar.length > 0 && !t.iptal && (
        <Bolum ad={siradaki.length > 0 ? 'Sıradaki maçlarınız' : 'Maçlar'}>
          {siradaki.map(macKarti)}
          <SatirDugme simge="takvim" ad="Maç programı" not="Bütün maçlar, grup sıralamaları ve eleme tablosu" bas={() => router.push({ pathname: '/turnuva-program/[id]', params: { id: t.id } })} />
          {t.webde && <SatirDugme simge="yayin" ad="Canlı skorlar" not="Herkese açık sonuç sayfası" bas={() => router.push({ pathname: '/skorlar/[id]', params: { id: t.id } })} />}
          {benim.some((m) => m.sonuc && !m.sonuc.hukmen) && <SatirDugme simge="kisiler" ad="Maçlarımı profilimde paylaş" not="Sonuçlanan maçlarınızdan seçim yapabilirsiniz" bas={() => router.push('/mac-paylas')} />}
        </Bolum>
      )}
      <Bolum ad="Turnuva bilgileri">
        <BilgiKutusu
          satirlar={[
            ['Durum', TURNUVA_DURUM_ADI[durum]],
            ['Son kayıt günü', gunParcala(t.sonKayit).uzun],
            ['Grup maçları', formatAdi(t.grupBicimi)],
            ['Eleme maçları', formatAdi(t.elemeBicimi)],
            ['Katılım ücreti', t.ucret > 0 ? `${tl(t.ucret)}, tesiste ödenir` : 'Ücretsiz'],
          ]}
        />
        <SatirDugme simge="belge" ad="Turnuva kuralları" not="Maç biçimi, erteleme ve alana geliş kuralları" bas={() => router.push({ pathname: '/turnuva-kurallari/[id]', params: { id: t.id } })} />
        {kayitli && kendi && surer && <SatirDugme simge="gecmis" ad="Müsaitlik takviminiz" not={`Turnuva süresince toplam ${musaitSaat(t, kendi.musaitlik)} uygun saat`} bas={kayitEkrani} />}
      </Bolum>
      <Bolum ad="Katılan oyuncular">
        {t.kategoriler.map((k) => (
          <BilgiKutusu key={k.id} satirlar={[[k.ad, `${katilanlar[k.id].length} / ${kontenjan(t, k)}`]]} alt={katilanlar[k.id].join(', ') || 'Henüz onaylanan oyuncu bulunmamaktadır.'} />
        ))}
      </Bolum>
      {kayitli && (t.program ? surer : baslamadi(t, simdi)) && <Ikincil tehlikeli ad="Turnuvadan çekil" bas={cekilSor} />}
      {kendi?.durum === 'bekliyor' && <GelistirmeNotu metin="Geliştirme sürümü: onay için Hesabım bölümünden tesis yetkilisinin hesabına geçiniz" />}
    </Adim>
  );
}
