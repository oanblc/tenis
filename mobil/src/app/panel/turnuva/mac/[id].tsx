import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { useAltSayfa } from '@/tasarim/ayrilma';
import { geriGit } from '@/tasarim/geri';
import { usePanel } from '@/panel/talepler';
import { TurnuvaylaAc, oyuncuAdlari } from '@/panel/turnuva';
import { useIslem } from '@/rezervasyon/islem';
import { BilgiKutusu } from '@/tasarim/BilgiKutusu';
import { Bolum, OnayKutusu, SatirDugme } from '@/tasarim/form';
import { sor } from '@/tasarim/Popup';
import { Adim, AnaDugme, Durum, Hata, Ikincil } from '@/tasarim/parcalar';
import { trSimdi, zamanYaz } from '@/tesis/saat';
import { turnuvaPaneli, useSimdi } from '@/tesis/veri';
import { kategoriEtiketi, type PanelTurnuvasi } from '@/turnuva/kurallar';
import { MacKarti, oyuncuAdi, yerYaz } from '@/turnuva/MacKarti';
import { hukmenSkoru, kalanErteleme, macAdi, macBasi, macBasligi, macBicimi, skorKazanani, skorYazisi, type TurnuvaMaci, type Yan } from '@/turnuva/maclar';
import { SkorGirisi, girisSkoru, skorGirisi, type SetGirisi } from '@/turnuva/SkorGirisi';

export default function PanelTurnuvaMaci() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <TurnuvaylaAc id={id.split('-')[0]} baslik="Maç">
      {(x, tazele) => {
        const m = x.maclar.find((y) => y.id === id);
        return m ? <Ayrinti x={x} m={m} tazele={tazele} /> : <Adim baslik="Maç" aciklama="" geri={geriGit}><Durum baslik="Maç bulunamadı" metin="Maç programı değişmiş olabilir." /></Adim>;
      }}
    </TurnuvaylaAc>
  );
}

function Ayrinti({ x, m, tazele }: { x: PanelTurnuvasi; m: TurnuvaMaci; tazele: () => void }) {
  const { turnuva: t, maclar } = x;
  const { tesisId } = usePanel();
  const simdi = useSimdi(15_000);
  const { bekliyor, hata, calistir } = useIslem();
  const [g, setG] = useState<SetGirisi[] | null>(null);
  const ilkSkor = m.sonuc && !m.sonuc.hukmen ? skorGirisi(m.sonuc.setler) : [];
  const skorKapat = useAltSayfa(g !== null, JSON.stringify(g) !== JSON.stringify(ilkSkor), () => setG(null));
  const adlar = oyuncuAdlari(x);
  const adi = [oyuncuAdi(m, 0, adlar), oyuncuAdi(m, 1, adlar)] as [string, string];
  const bicim = macBicimi(t, m);
  const basi = macBasi(m);
  const basladi = basi !== null && simdi >= basi;
  const yayinda = t.program === 'yayinda' && !t.iptal;
  const macGunu = m.yer?.gun === trSimdi(simdi).gun;
  const sureDoldu = basi !== null && simdi >= basi + t.beklemeDakika * 60_000;
  const isle = (is: () => Promise<unknown>, sonra?: () => void, bildirim?: string) => calistir(() => is().finally(tazele), sonra, bildirim);
  const setler = g ? girisSkoru(g) : [];
  const kazanan = g ? skorKazanani(bicim, setler) : null;
  // Bu metinler yalnızca maç günü gösterildiğinden gün yazılmaz.
  const saati = (ms: number) => zamanYaz(ms, simdi).split(' ').at(-1);
  const { grupErteleme, elemeErteleme } = t;

  const hukmenSor = (kaybeden: Yan | 'ikisi', neden: 'gelmedi' | 'birakti') => {
    const metin = kaybeden === 'ikisi'
      ? 'İki oyuncu da gelmediği için maç ikisi adına da mağlubiyet olarak kaydedilecektir.'
      : `${adi[kaybeden]} ${neden === 'gelmedi' ? 'maça gelmediği' : 'maçı tamamlayamadığı'} için hükmen mağlup sayılacak, maç ${hukmenSkoru(bicim, 0).map((k) => k.join('-')).join(', ')} ${adi[1 - kaybeden]} lehine kaydedilecektir.`;
    sor('Hükmen mağlubiyet', metin, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Kaydet', style: 'destructive', onPress: () => isle(() => turnuvaPaneli.hukmenKaydet(tesisId, t.id, m.id, kaybeden, neden), undefined, 'Sonuç kaydedildi.') },
    ]);
  };

  if (g) {
    return (
      <Adim
        baslik="Maç sonucu"
        aciklama={`${adi[0]} - ${adi[1]}\n${macAdi(m)}`}
        geri={skorKapat}
        alt={
          <>
            <Hata metin={hata} />
            <AnaDugme ad={kazanan === null ? 'Skoru tamamlayınız' : `Kaydet: ${adi[kazanan]} kazandı`} pasif={kazanan === null} bekliyor={bekliyor} bas={() => isle(() => turnuvaPaneli.skorKaydet(tesisId, t.id, m.id, setler), () => setG(null), 'Sonuç kaydedildi.')} />
          </>
        }>
        <SkorGirisi bicim={bicim} adlar={adi} g={g} degis={setG} />
      </Adim>
    );
  }
  const geldi = m.geldi ?? [false, false];
  const gelmeyen: Yan | 'ikisi' | null = geldi[0] && geldi[1] ? null : !geldi[0] && !geldi[1] ? 'ikisi' : geldi[0] ? 1 : 0;
  const d = m.degisiklik;
  return (
    <Adim
      baslik={macBasligi(m)}
      aciklama={`${t.ad}, ${kategoriEtiketi(t.kategoriler.find((k) => k.id === m.kategoriId)?.ad ?? '')}`}
      geri={geriGit}
      alt={
        <>
          <Hata metin={hata} />
          {yayinda && basladi && !m.sonuc && <AnaDugme ad="Maç sonucunu gir" bekliyor={bekliyor} bas={() => setG([])} />}
        </>
      }>
      <Bolum ad="Maç">
        <MacKarti m={m} adlar={adlar} simdi={simdi} />
        {d && (
          <BilgiKutusu
            satirlar={[['Önceki saat', yerYaz(d.eski, simdi)], ['Değişikliğin nedeni', d.kim ? `${adlar[d.kim]} mazeret bildirdi` : 'Tesis kaynaklı'], ...(d.aciklama ? ([['Açıklama', d.aciklama]] as [string, string][]) : [])]}
          />
        )}
        {m.sonuc?.hukmen && <BilgiKutusu satirlar={[['Sonuç', skorYazisi(m.sonuc)], ['Neden', { gelmedi: 'Maça gelmedi', birakti: 'Maçı tamamlayamadı', cekildi: 'Turnuvadan çekildi' }[m.sonuc.hukmen]]]} />}
        {!m.sonuc && !t.iptal && <SatirDugme simge="gecmis" ad={m.yer ? 'Maç saatini değiştir' : 'Maç saatini belirle'} not="Gün, saat ve kort" bas={() => router.push({ pathname: '/panel/turnuva/mac-saati/[id]', params: { id: m.id } })} />}
        {yayinda && m.sonuc && m.sonuc.hukmen !== 'cekildi' && <Ikincil ad="Sonucu düzelt" bas={() => setG(ilkSkor)} />}
      </Bolum>
      {yayinda && !m.sonuc && macGunu && (
        <Bolum ad="Alana geliş" not={t.varisDakika > 0 ? `Oyuncular en geç ${saati(basi! - t.varisDakika * 60_000)} itibarıyla tesiste bulunmalıdır.` : undefined}>
          {adi.map((ad, y) => <OnayKutusu key={y} ad={`${ad} geldi`} secili={geldi[y]} degis={(v) => isle(() => turnuvaPaneli.gelisKaydet(tesisId, t.id, m.id, y as Yan, v))} />)}
        </Bolum>
      )}
      {yayinda && !m.sonuc && basladi && (
        <Bolum ad="Hükmen mağlubiyet" not={gelmeyen !== null && !sureDoldu ? `Gelmeyen oyuncu için bekleme süresi ${saati(basi! + t.beklemeDakika * 60_000)} itibarıyla sona erer.` : 'Karar yetkilinin onayıyla kaydedilir.'}>
          {gelmeyen !== null && sureDoldu && !(gelmeyen === 'ikisi' && m.tur > 0) && <Ikincil ad={gelmeyen === 'ikisi' ? 'İki oyuncu da gelmedi' : `${adi[gelmeyen]} gelmedi`} bas={() => hukmenSor(gelmeyen, 'gelmedi')} />}
          {adi.map((ad, y) => <Ikincil key={y} ad={`${ad} maçı tamamlayamadı`} bas={() => hukmenSor(y as Yan, 'birakti')} />)}
        </Bolum>
      )}
      {!m.oyuncular.includes(null) && grupErteleme + elemeErteleme > 0 && (
        <Bolum ad="Kalan erteleme hakkı" not={m.tur === 0 ? 'Grup maçları için' : 'Elemeler için'}>
          <BilgiKutusu satirlar={adi.map((ad, y) => [ad, String(kalanErteleme(t, maclar, m.oyuncular[y]!, m.tur))])} />
        </Bolum>
      )}
    </Adim>
  );
}
