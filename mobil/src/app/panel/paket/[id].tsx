import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { geriGit } from '@/tasarim/geri';
import { DersSatiri, SayimKarti } from '@/ders/Kart';
import { ODEMELER, PAKET_DURUM_ADI, paketDurumu, type Odeme, type PaketAyrintisi } from '@/ders/kurallar';
import { telefonBicimle } from '@/giris/telefon';
import { TesisleAc } from '@/panel/ayar';
import { useIslem } from '@/rezervasyon/islem';
import { baslangicMs } from '@/rezervasyon/kurallar';
import { OdemeSecimi } from '@/panel/OdemeSecimi';
import { usePanel } from '@/panel/talepler';
import { Liste } from '@/tasarim/grup';
import { BilgiKutusu } from '@/tasarim/BilgiKutusu';
import { Bolum, Cipler, SecimListesi } from '@/tasarim/form';
import { sor } from '@/tasarim/Popup';
import { Adim, AnaDugme, Durum, Hata, Ikincil } from '@/tasarim/parcalar';
import { renk } from '@/tasarim/tema';
import { Vurgu } from '@/tasarim/Vurgu';
import { tl } from '@/tesis/saat';
import type { Tesis } from '@/tesis/tipler';
import { dersPaneli, useSimdi, useVeri } from '@/tesis/veri';

export default function PanelPaket() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { tesisId } = usePanel();
  const { veri, hata, yenile, tazele } = useVeri(`panel-paket:${tesisId}:${id}`, () => dersPaneli.paket(tesisId, id));
  if (veri) return <TesisleAc baslik={veri.paket.ad}>{(tesis) => <Ayrinti a={veri} tesis={tesis} tazele={tazele} />}</TesisleAc>;
  return (
    <Adim baslik="Ders paketi" aciklama="" geri={geriGit}>
      {hata ? (
        <Durum baslik="Paket bilgileri yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : veri === null ? (
        <Durum baslik="Paket bulunamadı" metin="Bu paket tesisinize tanımlı değildir." dugme="Geri dön" bas={geriGit} />
      ) : (
        <Durum />
      )}
    </Adim>
  );
}

function Ayrinti({ a, tesis, tazele }: { a: PaketAyrintisi; tesis: Tesis; tazele: () => void }) {
  const { paket, dersler } = a;
  const simdi = useSimdi();
  const panel = usePanel();
  const { bekliyor, hata, calistir } = useIslem();
  const [antrenorId, setAntrenor] = useState(paket.antrenorId);
  const [odeme, setOdeme] = useState<Odeme | null>(null);
  const durum = paketDurumu(a, simdi);
  const yap = (is: () => Promise<void>, bildirim: string) => calistir(() => is().finally(() => { tazele(); panel.tazele(); }), undefined, bildirim);
  const onaylat = (baslik: string, metin: string, onay: string, is: () => Promise<void>, bildirim: string) =>
    sor(baslik, metin, [{ text: 'Vazgeç', style: 'cancel' }, { text: onay, style: 'destructive', onPress: () => yap(is, bildirim) }]);
  const talep = durum === 'talep';
  const baslamayan = dersler.filter((r) => r.kayit === 'onayli' && simdi < baslangicMs(r.gun, r.saat)).length;
  const antrenorSor = (yeni: string) =>
    calistir(async () => {
      if (yeni === paket.antrenorId) return;
      const plan = await dersPaneli.aktarmaPlani(tesis.id, paket.id, yeni);
      const ad = tesis.antrenorler.find((x) => x.id === yeni)?.ad;
      const etki = [plan.aktarilan.length > 0 && `Ayrılmış ${plan.aktarilan.length} ders aynı saatte yeni antrenöre aktarılacaktır.`, plan.iptal.length > 0 && `Yeni antrenörün uygun olmadığı ${plan.iptal.length} ders iptal edilecek ve hakkı pakete dönecektir.`].filter(Boolean).join(' ');
      sor('Antrenörü değiştir', `Paket ${ad} ile devam edecektir.${etki ? ` ${etki}` : ''}`, [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Değiştir', onPress: () => yap(() => dersPaneli.antrenorDegistir(tesis.id, paket.id, yeni, plan), 'Paketin antrenörü değiştirildi.') },
      ]);
    });

  return (
    <Adim
      baslik={paket.ad}
      aciklama={`+90 ${telefonBicimle(paket.telefon)}\n${paket.ders} derslik paket, ${tl(paket.fiyat)}`}
      geri={geriGit}
      alt={
        talep && (
          <Liste>
            <Hata metin={hata} />
            <AnaDugme ad="Paketi tanımla" bekliyor={bekliyor} bas={() => yap(() => dersPaneli.tanimla(tesis.id, paket.id, antrenorId, odeme), 'Paket tanımlandı.')} />
            <Ikincil tehlikeli ad="Talebi reddet" bas={() => onaylat('Paket talebini reddet', `${paket.ad} tarafından gönderilen talep reddedilecektir.`, 'Reddet', () => dersPaneli.reddet(tesis.id, paket.id), 'Paket talebi reddedildi.')} />
          </Liste>
        )
      }>
      {talep ? (
        <>
          <Bolum ad="Antrenör">
            <SecimListesi secenekler={tesis.antrenorler.map((x) => ({ deger: x.id, ad: x.ad, not: x.id === paket.antrenorId ? 'Müşterinin tercihi' : undefined }))} secili={antrenorId} sec={setAntrenor} />
          </Bolum>
          <OdemeSecimi odeme={odeme} sec={setOdeme} />
        </>
      ) : (
        <>
          {paket.kayit === 'aktif' ? <SayimKarti ozet={a} simdi={simdi} /> : <Vurgu simge="bilgi" zemin={renk.kart} baslik={`Paket durumu: ${PAKET_DURUM_ADI[durum].toLocaleLowerCase('tr')}`} />}
          <Hata metin={hata} />
          {paket.kayit === 'aktif' && (
            <>
              <Bolum ad="Ödeme" not={paket.odeme ? undefined : 'Tahsil ettiğinizde ödeme türünü seçiniz.'}>
                <BilgiKutusu satirlar={[['Ücret', tl(paket.fiyat)], ['Durum', paket.odeme ? `Alındı (${paket.odeme})` : 'Bekleniyor']]} />
                {!paket.odeme && <Cipler secenekler={ODEMELER.map((o) => ({ deger: o, ad: o }))} secili={[]} sec={(o) => yap(() => dersPaneli.odemeAl(tesis.id, paket.id, o), 'Ödeme kaydedildi.')} />}
              </Bolum>
              {durum !== 'tamamlandi' && tesis.antrenorler.some((x) => x.id !== paket.antrenorId) && (
                <Bolum ad="Antrenör" not="Paketi aktarmak için farklı bir antrenör seçiniz.">
                  <SecimListesi secenekler={tesis.antrenorler.map((x) => ({ deger: x.id, ad: x.ad }))} secili={paket.antrenorId} sec={antrenorSor} />
                </Bolum>
              )}
              {durum !== 'tamamlandi' && (
                <Bolum ad="Süre uzatma" not={paket.uzatma === 'istendi' ? 'Müşteri süre uzatma talep etmektedir.' : durum === 'suresi-doldu' ? 'Süre bugünden itibaren uzatılır.' : 'Süre, son kullanım tarihine eklenir.'}>
                  <Cipler
                    secenekler={[15, 30, 60].map((n) => ({ deger: n, ad: `${n} gün` }))}
                    secili={[]}
                    sec={(n) => sor('Süreyi uzat', `Paketin kullanım süresi ${n} gün uzatılacaktır.`, [{ text: 'Vazgeç', style: 'cancel' }, { text: 'Uzat', onPress: () => yap(() => dersPaneli.uzat(tesis.id, paket.id, n), 'Kullanım süresi uzatıldı.') }])}
                  />
                  {paket.uzatma === 'istendi' && <Ikincil tehlikeli ad="Uzatma talebini reddet" bas={() => yap(() => dersPaneli.uzatmayiReddet(tesis.id, paket.id), 'Uzatma talebi reddedildi.')} />}
                </Bolum>
              )}
            </>
          )}
          {(paket.kayit === 'aktif' || dersler.length > 0) && <Bolum ad="Dersler" not={dersler.length === 0 ? 'Bu paketten henüz ders ayrılmamıştır.' : undefined}>
            {dersler.map((r) => <DersSatiri key={r.id} r={r} simdi={simdi} bas={() => router.push({ pathname: '/panel/rezervasyon/[id]', params: { id: r.id } })} />)}
          </Bolum>}
          {paket.kayit === 'aktif' && durum !== 'tamamlandi' && (
            <Ikincil tehlikeli ad="Paketi iptal et" bas={() => onaylat('Paketi iptal et', `Kalan ${a.sayim.kalan} ders hakkı geçersiz olacaktır.${baslamayan > 0 ? ` Ayrılmış ${baslamayan} ders de iptal edilecektir.` : ''}${paket.odeme ? ' Ücret iadesi tesisinizde yapılır.' : ''} Bu işlem geri alınamaz.`, 'İptal et', () => dersPaneli.iptal(tesis.id, paket.id), 'Paket iptal edildi.')} />
          )}
        </>
      )}
    </Adim>
  );
}
