import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { sormadanCik, useDegisti } from '@/tasarim/ayrilma';
import { geriGit } from '@/tasarim/geri';
import { FORMATLAR } from '@/mac/kurallar';
import { TesisleAc, tutarSade, tutarYaz } from '@/panel/ayar';
import { useIslem } from '@/rezervasyon/islem';
import { AyTakvimi } from '@/tasarim/AyTakvimi';
import { BilgiKutusu } from '@/tasarim/BilgiKutusu';
import { AcKapa, Bolum, Cipler, KaldirDugmesi, Sayac, SecimListesi } from '@/tasarim/form';
import { sor } from '@/tasarim/Popup';
import { Adim, AnaDugme, Durum, Hata, Ikincil, MetinAlani } from '@/tasarim/parcalar';
import { gunEkle, gunParcala, trSimdi } from '@/tesis/saat';
import type { Gun, Tesis } from '@/tesis/tipler';
import { turnuvaPaneli, useSimdi, useVeri } from '@/tesis/veri';
import {
  EK_KURAL_SINIRI, EN_COK_GUN, EN_COK_KATEGORI, HAZIR_KATEGORILER, SECENEK, VARSAYILAN, etkin, grupAdi, ihtiyac, kontenjan, tarihYaz, turlar, turnuvaHatasi,
  type Kategori, type MacBicimi, type PanelTurnuvasi, type TurnuvaAyari,
} from '@/turnuva/kurallar';

const BICIMLER = FORMATLAR.filter((f): f is typeof f & { deger: MacBicimi } => f.deger !== 'serbest');
const EN_COK_ONCE = 30;

export default function TurnuvaDuzenle() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const baslik = id ? 'Turnuvayı düzenle' : 'Yeni turnuva';
  return <TesisleAc baslik={baslik}>{(tesis) => (id ? <Mevcut tesis={tesis} id={id} /> : <Form tesis={tesis} />)}</TesisleAc>;
}

function Mevcut({ tesis, id }: { tesis: Tesis; id: string }) {
  const { veri, hata, yenile } = useVeri(`turnuva:${tesis.id}:${id}`, () => turnuvaPaneli.getir(tesis.id, id));
  if (veri) return <Form tesis={tesis} mevcut={veri} />;
  return (
    <Adim baslik="Turnuvayı düzenle" aciklama="" geri={geriGit}>
      {hata ? <Durum baslik="Turnuva yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} /> : veri === null ? <Durum baslik="Turnuva bulunamadı" metin="Bu turnuva tesisinizin turnuvaları arasında yer almamaktadır." dugme="Geri dön" bas={geriGit} /> : <Durum />}
    </Adim>
  );
}

function Form({ tesis, mevcut }: { tesis: Tesis; mevcut?: PanelTurnuvasi }) {
  const simdi = useSimdi();
  const bugun = trSimdi(simdi).gun;
  const eski = mevcut?.turnuva;
  const [a, setA] = useState<Omit<TurnuvaAyari, 'bas' | 'bit' | 'sonKayit'>>(eski ?? { ...VARSAYILAN, ad: '', kategoriler: [] });
  const [bas, setBas] = useState<Gun | null>(eski?.bas ?? null);
  const [bit, setBit] = useState<Gun | null>(eski?.bit ?? null);
  const [once, setOnce] = useState(() => (eski ? gunFarki(eski.sonKayit, eski.bas) : 2));
  const [yeniKategori, setYeniKategori] = useState('');
  const degisti = useDegisti([a, bas, bit, once]);
  const { bekliyor, hata, setHata, calistir } = useIslem();
  const degis = (yeni: Partial<TurnuvaAyari>) => {
    setHata('');
    setA((x) => ({ ...x, ...yeni }));
  };
  const programli = Boolean(eski?.program);
  const kilitli = mevcut?.basvurular.some(etkin) ?? false;

  // Yakın bir başlangıç seçilirse son kayıt günü bugünden önceye düşmez.
  const onceler = bas ? Array.from({ length: EN_COK_ONCE }, (_, i) => i + 1).filter((n) => gunEkle(bas, -n) >= bugun || n === once) : [];
  const gecerliOnce = bas && gunEkle(bas, -once) < bugun && gunEkle(bas, -once) !== eski?.sonKayit ? (onceler.filter((n) => gunEkle(bas, -n) >= bugun).at(-1) ?? 1) : once;
  const ayar: TurnuvaAyari | null = bas ? { ...a, bas, bit: bit ?? bas, sonKayit: gunEkle(bas, -gecerliOnce) } : null;
  const gunSec = (g: Gun) => {
    setHata('');
    if (bas && !bit && g > bas) return setBit(g);
    setBas(g);
    setBit(null);
  };

  const kategoriEkle = (ad: string) => {
    const id = String(Math.max(0, ...a.kategoriler.map((k) => Number(k.id))) + 1);
    degis({ kategoriler: [...a.kategoriler, { id, ad, grup: 4 }] });
  };
  const kategoriDegis = (k: Kategori) => degis({ kategoriler: a.kategoriler.map((x) => (x.id === k.id ? k : x)) });
  const kategoriSil = (id: string) => degis({ kategoriler: a.kategoriler.filter((k) => k.id !== id) });
  const varMi = (ad: string) => a.kategoriler.find((k) => k.ad.toLocaleLowerCase('tr') === ad.toLocaleLowerCase('tr'));
  const yeniAd = yeniKategori.trim();

  const gerek = a.kategoriler.length > 0 ? ihtiyac(a) : null;
  const bos = useVeri(`bos-kort:${tesis.id}:${ayar?.bas}:${ayar?.bit}`, async () => (ayar && bit ? turnuvaPaneli.bosKortSaati(tesis.id, ayar.bas, ayar.bit) : null));
  const yetmez = gerek && typeof bos.veri === 'number' && gerek.saat > bos.veri;

  const kaydet = () => {
    if (!ayar) return setHata('Turnuva tarihleri seçilmelidir.');
    const sorun = turnuvaHatasi(ayar, simdi, eski);
    if (sorun) return setHata(sorun);
    const uygula = () => calistir(async () => {
      const id = await turnuvaPaneli.kaydet(tesis.id, eski?.id ?? null, ayar);
      if (eski) sormadanCik();
      else sormadanCik(() => router.replace({ pathname: '/panel/turnuva/[id]', params: { id } }));
    });
    if (eski) return uygula();
    sor('Turnuvayı yayımla', 'Turnuva oyunculara gösterilecek ve kayıtlar açılacaktır. İlk kayıttan sonra kategoriler, maç biçimi, ücret ve kurallar değiştirilemez.', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Yayımla', onPress: uygula },
    ]);
  };

  return (
    <Adim
      baslik={eski ? 'Turnuvayı düzenle' : 'Yeni turnuva'}
      aciklama={programli ? 'Maç programı oluşturulduğu için yalnızca turnuva adı, ek kurallar ve yayın tercihi değiştirilebilir.' : kilitli ? 'Kayıtlı oyuncu bulunduğu için yalnızca turnuva adı, tarihler, ek kurallar ve yayın tercihi değiştirilebilir.' : 'Kategorileri, tarihleri ve kuralları belirleyiniz.'}
      geri={geriGit}
      alt={
        <>
          <Hata metin={hata} />
          <AnaDugme simge="onay" ad={eski ? 'Değişiklikleri kaydet' : 'Turnuvayı yayımla'} pasif={eski !== undefined && !degisti} bekliyor={bekliyor} bas={kaydet} />
        </>
      }>
      <View style={{ marginBottom: 20 }}>
        <MetinAlani ad="Turnuva adı" value={a.ad} onChangeText={(ad) => degis({ ad })} autoCorrect={false} maxLength={60} />
      </View>
      {!programli && <Bolum ad="Tarihler" not={bas ? `${tarihYaz({ bas, bit: bit ?? bas })}` : 'Sırasıyla başlangıç ve bitiş tarihine dokununuz.'}>
        <AyTakvimi bas={bas} bit={bit} ilk={gunEkle(bugun, 1)} son={gunEkle(bugun, 365)} kapali={(g) => bas !== null && bit === null && g > gunEkle(bas, EN_COK_GUN - 1)} sec={gunSec} />
        {bas && <Sayac ad="Son kayıt günü" not={gunParcala(gunEkle(bas, -gecerliOnce)).uzun} degerler={onceler} deger={gecerliOnce} yaz={(n) => `${n} gün önce`} degis={setOnce} />}
      </Bolum>}
      {!kilitli && (
        <>
          <Bolum ad="Kategoriler" not="Her kategori kendi grupları ve eleme tablosuyla oynanır.">
            <Cipler secenekler={HAZIR_KATEGORILER.map((ad) => ({ deger: ad, ad }))} secili={HAZIR_KATEGORILER.filter(varMi)} sec={(ad) => { const k = varMi(ad); if (k) kategoriSil(k.id); else if (a.kategoriler.length < EN_COK_KATEGORI) kategoriEkle(ad); }} />
            {a.kategoriler.length < EN_COK_KATEGORI && (
              <>
                <MetinAlani ad="Farklı kategori adı (isteğe bağlı)" value={yeniKategori} onChangeText={setYeniKategori} autoCorrect={false} maxLength={30} placeholder="Örneğin Kadınlar A" />
                {yeniAd !== '' && !varMi(yeniAd) && <Ikincil ad={`${yeniAd} kategorisini ekle`} bas={() => { kategoriEkle(yeniAd); setYeniKategori(''); }} />}
              </>
            )}
            {a.kategoriler.map((k) => (
              <View key={k.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Sayac ad={k.ad} not={`${kontenjan(a, k)} oyuncu, ${k.grup * a.cikan > 1 ? `${turlar(k.grup * a.cikan)[0]} ile devam eder` : 'eleme turu yok'}`} degerler={SECENEK.grup.filter((n) => n * a.cikan > 1)} deger={k.grup} yaz={grupAdi} degis={(grup) => kategoriDegis({ ...k, grup })} />
                </View>
                <KaldirDugmesi ad={`${k.ad} kategorisini kaldır`} bas={() => kategoriSil(k.id)} />
              </View>
            ))}
          </Bolum>
          <Bolum ad="Gruplar">
            <Sayac ad="Gruptaki oyuncu sayısı" degerler={SECENEK.grupKisi} deger={a.grupKisi} yaz={String} degis={(grupKisi) => degis({ grupKisi })} />
            <Sayac ad="Elemelere kalan" not="Her gruptan" degerler={SECENEK.cikan} deger={a.cikan} yaz={String} degis={(cikan) => degis({ cikan })} />
          </Bolum>
          <Bolum ad="Grup maçlarının biçimi"><SecimListesi secenekler={BICIMLER} secili={a.grupBicimi} sec={(grupBicimi) => degis({ grupBicimi })} /></Bolum>
          <Bolum ad="Eleme maçlarının biçimi"><SecimListesi secenekler={BICIMLER} secili={a.elemeBicimi} sec={(elemeBicimi) => degis({ elemeBicimi })} /></Bolum>
          <Bolum ad="Maç erteleme" not="Oyuncunun mazeret bildirerek maç erteletme hakkı.">
            <Sayac ad="Grup maçlarında" degerler={SECENEK.erteleme} deger={a.grupErteleme} yaz={(n) => `${n} hak`} degis={(grupErteleme) => degis({ grupErteleme })} />
            <Sayac ad="Elemelerde" not="Tüm turlar için toplam" degerler={SECENEK.erteleme} deger={a.elemeErteleme} yaz={(n) => `${n} hak`} degis={(elemeErteleme) => degis({ elemeErteleme })} />
            {a.grupErteleme + a.elemeErteleme > 0 && <Sayac ad="Son talep zamanı" not="Maçtan önce" degerler={SECENEK.ertelemeSaat} deger={a.ertelemeSaat} yaz={(n) => `${n} saat`} degis={(ertelemeSaat) => degis({ ertelemeSaat })} />}
          </Bolum>
          <Bolum ad="Alana geliş">
            <Sayac ad="Hazır bulunma" not="Maç saatinden önce" degerler={SECENEK.varisDakika} deger={a.varisDakika} yaz={(n) => `${n} dk`} degis={(varisDakika) => degis({ varisDakika })} />
            <Sayac ad="Bekleme süresi" not="Maç saatinden sonra" degerler={SECENEK.beklemeDakika} deger={a.beklemeDakika} yaz={(n) => `${n} dk`} degis={(beklemeDakika) => degis({ beklemeDakika })} />
          </Bolum>
          <Bolum ad="Katılım ücreti" not="Ücret tesiste ödenir. Ücretsiz turnuvalarda boş bırakınız.">
            <MetinAlani ad="Oyuncu başına (TL)" value={tutarYaz(a.ucret)} onChangeText={(x) => degis({ ucret: tutarSade(x) })} keyboardType="number-pad" />
          </Bolum>
        </>
      )}
      <Bolum ad="Ek kurallar (isteğe bağlı)" not="Turnuva kuralları sayfası turnuva ayarlarından kendiliğinden oluşturulur. Eklemek istediğiniz maddeleri ayrı satırlara yazınız.">
        <MetinAlani ad="Ek kurallar" value={a.ekKural} onChangeText={(ekKural) => degis({ ekKural })} multiline maxLength={EK_KURAL_SINIRI} />
      </Bolum>
      <Bolum ad="Canlı skorlar">
        <AcKapa ad="Program ve sonuçları yayınla" not={kilitli && !eski?.webde ? 'Kayıtlı oyuncu bulunduğu için yayın açılamaz.' : 'Web sitesinde ve uygulamada herkes görebilir. Oyuncuların soyadlarının yalnızca ilk harfi yazılır.'} acik={Boolean(a.webde)} degis={(webde) => (kilitli && !eski?.webde ? undefined : degis({ webde }))} />
      </Bolum>
      {gerek && !programli && (
        <Bolum ad="Kort süresi" not={yetmez ? 'Seçilen tarihlerdeki boş kort süresi yetersizdir. Tarih aralığını genişletebilir veya grup sayısını azaltabilirsiniz.' : 'Kontenjanların dolduğu varsayılmıştır. Tek setlik maçlar için 1, iki set kazanılan maçlar için 2 saat hesaplanır.'}>
          <BilgiKutusu
            satirlar={[
              ['Grup maçları', String(gerek.grup)],
              ['Eleme maçları', String(gerek.eleme)],
              ['Gereken yaklaşık süre', `${gerek.saat} saat`],
              ['Boş kort süresi', !bit ? 'Bitiş tarihi seçiniz' : bos.hata ? 'Hesaplanamadı' : typeof bos.veri === 'number' ? `${bos.veri} saat` : 'Hesaplanıyor'],
            ]}
          />
        </Bolum>
      )}
    </Adim>
  );
}

const gunFarki = (once: Gun, sonra: Gun) => Math.round((Date.parse(sonra) - Date.parse(once)) / 86_400_000);
