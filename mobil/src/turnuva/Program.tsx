import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { Tablo } from '@/mac/Tablo';
import { Bolum, Bolumler, Cipler } from '@/tasarim/form';
import { Durum } from '@/tasarim/parcalar';
import { renk } from '@/tasarim/tema';
import { Vurgu } from '@/tasarim/Vurgu';
import { gunAdi } from '@/tesis/saat';

import { kategoriEtiketi, type Kategori, type Turnuva } from './kurallar';
import { MacKarti } from './MacKarti';
import { GRUP_HARFI, cikanSayisi, grupTablosu, macBasi, saatBekler, turAdi, type TurnuvaMaci } from './maclar';

type Gorunum = 'program' | 'gruplar' | 'eleme';
type Ozellik = {
  t: Turnuva;
  maclar: TurnuvaMaci[];
  adlar: Record<string, string>;
  cekilenler: string[];
  simdi: number;
  kendi?: string;
  ilkKategori?: string;
  bas?: (m: TurnuvaMaci) => void;
  /** Eleme tablosu kurulmamış kategoride gösterilir. */
  elemeYok: (k: Kategori) => ReactNode;
};
const sirala = (a: TurnuvaMaci, b: TurnuvaMaci) => (macBasi(a) ?? 0) - (macBasi(b) ?? 0);

/** Maç programı, grup tabloları ve eleme turları; tesis ve oyuncu aynı görünümü kullanır. */
export function Program({ t, maclar, adlar, cekilenler, simdi, kendi, ilkKategori, bas, elemeYok }: Ozellik) {
  const kategoriler = t.kategoriler.filter((k) => maclar.some((m) => m.kategoriId === k.id));
  const [secilen, setKategori] = useState(ilkKategori ?? '');
  const [gorunum, setGorunum] = useState<Gorunum>('program');
  const k = kategoriler.find((x) => x.id === secilen) ?? kategoriler[0];
  if (!k) return <Durum baslik="Maç bulunmuyor" metin="Bu turnuva için maç programı oluşturulmamıştır." />;
  const liste = maclar.filter((m) => m.kategoriId === k.id);
  const kart = (m: TurnuvaMaci, liste: 'gunlu' | 'gunsuz' = 'gunlu') => <MacKarti key={m.id} m={m} liste={liste} adlar={adlar} simdi={simdi} kendi={kendi} bas={bas && !m.oyuncular.includes(null) ? () => bas(m) : undefined} />;

  const program = () => {
    const saatsiz = liste.filter(saatBekler);
    const gelen = liste.filter((m) => !m.sonuc && m.yer).sort(sirala);
    const biten = liste.filter((m) => m.sonuc).sort((a, b) => sirala(b, a));
    return (
      <>
        {saatsiz.length > 0 && <Bolum ad={`Saati belirlenmemiş maçlar (${saatsiz.length})`}>{saatsiz.map((m) => kart(m))}</Bolum>}
        {[...new Set(gelen.map((m) => m.yer!.gun))].map((g) => <Bolum key={g} ad={gunAdi(g, simdi)}>{gelen.filter((m) => m.yer!.gun === g).map((m) => kart(m, 'gunsuz'))}</Bolum>)}
        {biten.length > 0 && <Bolum ad="Sonuçlanan maçlar">{biten.map((m) => kart(m))}</Bolum>}
      </>
    );
  };
  const gruplar = () => {
    const grupMaclari = liste.filter((m) => m.tur === 0);
    const adet = Math.max(...grupMaclari.map((m) => m.grup)) + 1;
    return Array.from({ length: adet }, (_, g) => {
      const buGrup = grupMaclari.filter((m) => m.grup === g);
      return (
        <Bolum key={g} ad={`${GRUP_HARFI[g]} grubu`} not={`İlk ${cikanSayisi(t, adet)} sıra elemelere kalır.`}>
          <Tablo one={cikanSayisi(t, adet)} satirlar={grupTablosu(buGrup, cekilenler).map((x) => ({ ad: `${adlar[x.id] ?? 'Oyuncu'}${cekilenler.includes(x.id) ? ' (çekildi)' : ''}`, oynanan: x.oynanan, galibiyet: x.galibiyet, oyunFarki: x.oyunFarki }))} />
          {buGrup.sort(sirala).map((m) => kart(m))}
        </Bolum>
      );
    });
  };
  const eleme = () => {
    const turlar = [...new Set(liste.filter((m) => m.tur > 0).map((m) => m.tur))].sort((a, b) => b - a);
    if (turlar.length === 0) return elemeYok(k);
    const final = liste.find((m) => m.tur === 2);
    const sampiyon = final?.sonuc && final.sonuc.kazanan !== null ? final.oyuncular[final.sonuc.kazanan] : null;
    return (
      <>
        {sampiyon && (
          <Vurgu simge="kupa" zemin={renk.lime} bosluk={28} baslik={adlar[sampiyon]} metin={`${k.ad} kategorisi şampiyonu`} />
        )}
        {turlar.map((tur) => <Bolum key={tur} ad={turAdi(tur)}>{liste.filter((m) => m.tur === tur).sort((a, b) => a.sira - b.sira).map((m) => kart(m))}</Bolum>)}
      </>
    );
  };
  return (
    <>
      <View style={{ marginBottom: 24, gap: 12 }}>
        {kategoriler.length > 1 && <Cipler secenekler={kategoriler.map((x) => ({ deger: x.id, ad: kategoriEtiketi(x.ad) }))} secili={[k.id]} sec={setKategori} />}
        <Bolumler<Gorunum> secenekler={[{ deger: 'program', ad: 'Maçlar' }, { deger: 'gruplar', ad: 'Gruplar' }, { deger: 'eleme', ad: 'Elemeler' }]} secili={gorunum} sec={setGorunum} />
      </View>
      {gorunum === 'program' ? program() : gorunum === 'gruplar' ? gruplar() : eleme()}
    </>
  );
}
