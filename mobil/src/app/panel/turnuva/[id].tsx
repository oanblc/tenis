import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { geriGit } from '@/tasarim/geri';
import { telefonBicimle } from '@/giris/telefon';
import { usePanel } from '@/panel/talepler';
import { useIslem } from '@/rezervasyon/islem';
import { Liste } from '@/tasarim/grup';
import { BilgiKutusu } from '@/tasarim/BilgiKutusu';
import { Bolum, Cipler, SatirDugme } from '@/tasarim/form';
import { sor } from '@/tasarim/Popup';
import { Adim, AnaDugme, Durum, Hata, Ikincil } from '@/tasarim/parcalar';
import { renk } from '@/tasarim/tema';
import { Olcumler, Vurgu } from '@/tasarim/Vurgu';
import { gunParcala, tl } from '@/tesis/saat';
import { turnuvaPaneli, useSimdi, useVeri } from '@/tesis/veri';
import { BASVURU_DURUM_ADI, TURNUVA_DURUM_ADI, baslamadi, kategoriEtiketi, kayitlarAcik, kontenjan, sonlandirilabilir, tarihYaz, turnuvaDurumu, type Basvuru, type PanelTurnuvasi } from '@/turnuva/kurallar';
import { elemeBekleyen, macBasi, saatBekler } from '@/turnuva/maclar';

export default function PanelTurnuva() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { tesisId } = usePanel();
  const { veri, hata, yenile, tazele } = useVeri(`turnuva:${tesisId}:${id}`, () => turnuvaPaneli.getir(tesisId, id));
  if (veri) return <Ayrinti x={veri} tazele={tazele} />;
  return (
    <Adim baslik="Turnuva" aciklama="" geri={geriGit}>
      {hata ? <Durum baslik="Turnuva yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} /> : veri === null ? <Durum baslik="Turnuva bulunamadı" metin="Bu turnuva tesisinizin turnuvaları arasında yer almamaktadır." dugme="Geri dön" bas={geriGit} /> : <Durum />}
    </Adim>
  );
}

function Ayrinti({ x: { turnuva: t, basvurular, maclar }, tazele }: { x: PanelTurnuvasi; tazele: () => void }) {
  const { tesisId } = usePanel();
  const simdi = useSimdi();
  const { hata, calistir } = useIslem();
  const [secilen, setKategori] = useState<string>('hepsi');
  const duzenlenir = baslamadi(t, simdi);
  const suruyor = sonlandirilabilir(t, simdi, maclar);
  const kalanMac = maclar.filter((m) => !m.sonuc).length;
  const kayitAcik = kayitlarAcik(t, simdi);
  const saatsiz = maclar.filter(saatBekler).length;
  const sonucsuz = maclar.filter((m) => !m.sonuc && m.yer && simdi >= macBasi(m)!).length;
  const hazir = elemeBekleyen(t.kategoriler, maclar);
  const programNotu = t.program === 'taslak' ? 'Taslak hazır, yayımlanması bekleniyor' : [hazir.length > 0 && `Eleme tablosu oluşturulabilir: ${hazir.map((k) => k.ad).join(', ')}`, sonucsuz > 0 && `Sonuç bekleyen maç: ${sonucsuz}`, saatsiz > 0 && `Saati belirlenmemiş maç: ${saatsiz}`].filter(Boolean).join('\n') || 'Maçlar, gruplar ve eleme tablosu';
  const liste = basvurular.filter((b) => secilen === 'hepsi' || b.kategoriId === secilen);
  const kategoriAdi = (id: string) => t.kategoriler.find((k) => k.id === id)?.ad ?? '';
  const iptalSor = () =>
    sor('Turnuvayı iptal et', `Turnuva iptal edilecek ve kayıtlı oyunculara iptal edildiği gösterilecektir.${kalanMac > 0 ? ` Oynanmamış ${kalanMac} maç yapılmayacak, ayrılan kortlar boşalacaktır.` : ''} Bu işlem geri alınamaz.`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'İptal et', style: 'destructive', onPress: () => calistir(() => turnuvaPaneli.iptal(tesisId, t.id).finally(tazele), undefined, 'Turnuva iptal edildi.') },
    ]);
  const bolum = (ad: string, durum: Basvuru['durum'], not?: string) => {
    const satirlar = liste.filter((b) => b.durum === durum);
    if (satirlar.length === 0) return null;
    return (
      <Bolum ad={`${ad} (${satirlar.length})`} not={not}>
        {satirlar.map((b) => (
          <SatirDugme
            key={b.id}
            kisi
            ad={b.ad}
            not={`${kategoriAdi(b.kategoriId)}${b.telefon ? `\n+90 ${telefonBicimle(b.telefon)}` : ''}`}
            zemin={durum === 'bekliyor' ? renk.bekleme : undefined}
            bas={() => router.push({ pathname: '/panel/turnuva/basvuru/[id]', params: { id: b.id, turnuva: t.id } })}
          />
        ))}
      </Bolum>
    );
  };
  return (
    <Adim
      baslik={t.ad}
      aciklama={t.iptal ? tarihYaz(t) : `${tarihYaz(t)}, ${TURNUVA_DURUM_ADI[turnuvaDurumu(t, simdi, maclar)].toLocaleLowerCase('tr')}`}
      geri={geriGit}
      alt={kayitAcik && (
        <>
          <Hata metin={hata} />
          <AnaDugme simge="arti" ad="Oyuncu ekle" bas={() => router.push({ pathname: '/panel/turnuva/oyuncu-ekle/[id]', params: { id: t.id } })} />
        </>
      )}>
      {t.iptal && <Vurgu simge="bilgi" baslik="Turnuva iptal edildi" metin="Kayıtlar yalnızca görüntülenebilir." />}
      {!t.iptal && (t.program || (kayitAcik && basvurular.some((b) => b.durum === 'onayli'))) && (
        <View style={{ marginBottom: 20 }}>
          {t.program ? (
            <SatirDugme simge="takvim" ad="Maç programı" not={programNotu} zemin={t.program === 'taslak' || saatsiz + sonucsuz + hazir.length > 0 ? renk.bekleme : renk.lime} bas={() => router.push({ pathname: '/panel/turnuva/program/[id]', params: { id: t.id } })} />
          ) : (
            <SatirDugme simge="takvim" ad="Grupları ve maç programını oluştur" not="Kayıtlar tamamlandığında kura çekebilirsiniz" bas={() => router.push({ pathname: '/panel/turnuva/kura/[id]', params: { id: t.id } })} />
          )}
        </View>
      )}
      <Olcumler
        liste={[
          { deger: basvurular.filter((b) => b.durum === 'onayli').length, ad: 'oyuncu' },
          { deger: basvurular.filter((b) => b.durum === 'bekliyor').length, ad: 'bekleyen' },
          { deger: maclar.length, ad: 'maç' },
        ]}
      />
      <Bolum ad="Kontenjan">
        <BilgiKutusu
          satirlar={[
            ...t.kategoriler.map((k): [string, string] => [kategoriEtiketi(k.ad), `${basvurular.filter((b) => b.durum === 'onayli' && b.kategoriId === k.id).length} / ${kontenjan(t, k)}`]),
            ['Son kayıt günü', gunParcala(t.sonKayit).uzun],
            ['Katılım ücreti', t.ucret > 0 ? tl(t.ucret) : 'Ücretsiz'],
          ]}
        />
      </Bolum>
      {t.kategoriler.length > 1 && basvurular.length > 0 && (
        <View style={{ marginBottom: 24 }}>
          <Cipler secenekler={[{ deger: 'hepsi', ad: 'Tümü' }, ...t.kategoriler.map((k) => ({ deger: k.id, ad: kategoriEtiketi(k.ad) }))]} secili={[secilen]} sec={setKategori} />
        </View>
      )}
      {liste.length === 0 && <View style={{ marginBottom: 20 }}><Durum simge="kisiler" baslik="Oyuncu kaydı bulunmuyor" metin="Oyuncular uygulamadan kaydolabilir veya bilgilerini siz girebilirsiniz." /></View>}
      {bolum('Onay bekleyenler', 'bekliyor')}
      {bolum('Onaylanan oyuncular', 'onayli')}
      {bolum('Yedek liste', 'yedek', t.program ? 'Çekilen bir oyuncunun kaydını açarak yerine yedek oyuncu alabilirsiniz.' : 'Kontenjan açıldığında oyuncunun kaydını onaylayarak asıl listeye alabilirsiniz.')}
      {bolum(BASVURU_DURUM_ADI.reddedildi, 'reddedildi')}
      {bolum('Çekilenler', 'cekildi')}
      <Liste>
        <SatirDugme simge="belge" ad="Turnuva kuralları" not="Oyuncuların gördüğü kural sayfası" bas={() => router.push({ pathname: '/panel/turnuva/kurallar/[id]', params: { id: t.id } })} />
        {duzenlenir && <SatirDugme simge="ayar" ad="Turnuvayı düzenle" not="Ad, tarihler ve kurallar" bas={() => router.push({ pathname: '/panel/turnuva/duzenle', params: { id: t.id } })} />}
        {suruyor && (!duzenlenir || t.program) && <SatirDugme simge="takvim" ad="Bitiş tarihini ileri al" not={`Şu anki bitiş tarihi: ${gunParcala(t.bit).kisaTarih}`} bas={() => router.push({ pathname: '/panel/turnuva/uzat/[id]', params: { id: t.id } })} />}
        {suruyor && <Ikincil tehlikeli ad="Turnuvayı iptal et" bas={iptalSor} />}
      </Liste>
    </Adim>
  );
}
