import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { sormadanCik, useAltSayfa, useDegisti } from '@/tasarim/ayrilma';
import { geriGit } from '@/tasarim/geri';
import { telefonBicimle } from '@/giris/telefon';
import { TesisleAc } from '@/panel/ayar';
import { usePanel } from '@/panel/talepler';
import { useIslem } from '@/rezervasyon/islem';
import { BilgiKutusu } from '@/tasarim/BilgiKutusu';
import { Bolum, Cipler, SatirDugme } from '@/tasarim/form';
import { sor } from '@/tasarim/Popup';
import { Adim, AnaDugme, Durum, Hata, Ikincil, MetinAlani } from '@/tasarim/parcalar';
import type { Tesis } from '@/tesis/tipler';
import { turnuvaPaneli, useSimdi, useVeri } from '@/tesis/veri';
import { BASVURU_DURUM_ADI, etkin, kategoriEtiketi, kayitlarAcik, turnuvaDurumu, kontenjan, musaitSaat, musaitlikOzeti, type Basvuru, type Musaitlik, type PanelTurnuvasi } from '@/turnuva/kurallar';
import { yedekGecebilir } from '@/turnuva/maclar';
import { MusaitlikFormu } from '@/turnuva/MusaitlikFormu';

export default function TurnuvaBasvurusu() {
  const { id, turnuva } = useLocalSearchParams<{ id: string; turnuva: string }>();
  const { tesisId } = usePanel();
  const { veri, hata, yenile, tazele } = useVeri(`turnuva:${tesisId}:${turnuva}`, () => turnuvaPaneli.getir(tesisId, turnuva));
  const b = veri?.basvurular.find((x) => x.id === id);
  if (veri && b) return <TesisleAc baslik="Turnuva kaydı">{(tesis) => <Ayrinti tesis={tesis} x={veri} b={b} tazele={tazele} />}</TesisleAc>;
  return (
    <Adim baslik="Turnuva kaydı" aciklama="" geri={geriGit}>
      {hata ? <Durum baslik="Kayıt yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} /> : veri !== undefined ? <Durum baslik="Kayıt bulunamadı" metin="Bu kayıt turnuvanın kayıtları arasında yer almamaktadır." dugme="Geri dön" bas={geriGit} /> : <Durum />}
    </Adim>
  );
}

function Ayrinti({ tesis, x: { turnuva: t, basvurular, maclar }, b, tazele }: { tesis: Tesis; x: PanelTurnuvasi; b: Basvuru; tazele: () => void }) {
  const panel = usePanel();
  const simdi = useSimdi();
  const { bekliyor, hata, calistir } = useIslem();
  const [kategoriId, setKategori] = useState(b.kategoriId);
  const [reddediyor, setReddediyor] = useState(false);
  const [neden, setNeden] = useState('');
  const [m, setM] = useState<Musaitlik | null>(null);
  const altSayfa = m !== null || reddediyor;
  useDegisti(altSayfa ? b.kategoriId : kategoriId);
  const altKapat = useAltSayfa(altSayfa, m ? JSON.stringify(m) !== JSON.stringify(b.musaitlik) : neden.trim() !== '', () => {
    setM(null);
    setReddediyor(false);
    setNeden('');
  });
  const duzenlenir = kayitlarAcik(t, simdi) && etkin(b);
  // Program kurulduktan sonra kategori değişmez; müsaitlik ve çekilme işlenmeye devam eder.
  const suruyor = !['bitti', 'iptal'].includes(turnuvaDurumu(t, simdi, maclar)) && etkin(b);
  const yedekler = b.durum === 'cekildi' && t.program === 'yayinda' && yedekGecebilir(maclar, b.id) ? basvurular.filter((y) => y.durum === 'yedek' && y.kategoriId === b.kategoriId) : [];
  const yedekSor = (y: Basvuru) =>
    sor('Yedek oyuncuyu al', `${y.ad}, ${b.ad} yerine gruba alınacaktır. Müsaitliğine uymayan maçlar için yeni saat belirlenir.`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Al', onPress: () => isle(() => turnuvaPaneli.yedekAl(tesis.id, t.id, b.id, y.id), sormadanCik, 'Yedek oyuncu gruba alındı.') },
    ]);
  const kategori = t.kategoriler.find((k) => k.id === kategoriId)!;
  const dolu = basvurular.filter((y) => y.id !== b.id && y.durum === 'onayli' && y.kategoriId === kategoriId).length >= kontenjan(t, kategori);
  const adi = (id: string) => t.kategoriler.find((k) => k.id === id)?.ad ?? '';
  const isle = (is: () => Promise<unknown>, sonra?: () => void, bildirim?: string) =>
    calistir(async () => {
      try {
        await is();
      } finally {
        tazele();
        panel.tazele();
      }
    }, sonra, bildirim);
  const onayla = () => isle(() => turnuvaPaneli.onayla(tesis.id, b.id, kategoriId), sormadanCik, 'Oyuncu kaydı onaylandı.');
  const cikarSor = () =>
    sor('Oyuncuyu çıkar', `${b.ad} turnuva kaydından çıkarılacaktır.${t.program ? ' Oynanmamış maçları rakipleri lehine hükmen sonuçlanacaktır.' : ''}`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Çıkar', style: 'destructive', onPress: () => isle(() => turnuvaPaneli.cikar(tesis.id, b.id), sormadanCik, 'Oyuncu çıkarıldı.') },
    ]);

  if (m) {
    return (
      <Adim
        baslik="Müsaitlik takvimi"
        aciklama={b.ad}
        geri={altKapat}
        alt={
          <>
            <Hata metin={hata} />
            <AnaDugme simge="onay" ad="Müsaitlik takvimini kaydet" bekliyor={bekliyor} bas={() => isle(() => turnuvaPaneli.musaitlikKaydet(tesis.id, b.id, m), () => setM(null), 'Müsaitlik takvimi kaydedildi.')} />
          </>
        }>
        <MusaitlikFormu t={t} yer={tesis} m={m} degis={setM} />
      </Adim>
    );
  }
  // Onaylı kaydın kategorisi değişmediyse yapılacak bir onay yoktur; yedekteki oyuncu yer açılınca onaylanır.
  const onaylanabilir = b.durum === 'bekliyor' || (b.durum === 'yedek' && !dolu) || kategoriId !== b.kategoriId;
  const dugme = b.durum === 'onayli' ? (dolu ? `${kategori.ad} yedek listesine al` : `${kategori.ad} kategorisine taşı`) : dolu ? `${kategori.ad} yedek listesine al` : `${kategoriEtiketi(kategori.ad)} için onayla`;
  return (
    <Adim
      baslik={b.ad}
      aciklama={`${t.ad}, ${BASVURU_DURUM_ADI[b.durum].toLocaleLowerCase('tr')}`}
      geri={geriGit}
      alt={(suruyor || yedekler.length > 0) && (
        <>
          <Hata metin={hata} />
          {!duzenlenir ? null : reddediyor ? (
            <AnaDugme ad="Kaydı reddet" bekliyor={bekliyor} bas={() => isle(() => turnuvaPaneli.reddet(tesis.id, b.id, neden), sormadanCik, 'Oyuncu kaydı reddedildi.')} />
          ) : (
            onaylanabilir && <AnaDugme ad={dugme} bekliyor={bekliyor} bas={onayla} />
          )}
        </>
      )}>
      <Bolum ad="Kayıt bilgileri">
        <BilgiKutusu
          satirlar={[
            ['Cep telefonu', b.telefon ? `+90 ${telefonBicimle(b.telefon)}` : 'Belirtilmedi'],
            ['Kaydeden', b.ekleyen === 'oyuncu' ? 'Oyuncu' : 'Tesis yetkilisi'],
            ['Seçilen kategori', adi(b.istenen)],
            ...(b.kategoriId !== b.istenen ? ([['Belirlenen kategori', adi(b.kategoriId)]] as [string, string][]) : []),
            ...(b.neden ? ([['Neden', b.neden]] as [string, string][]) : []),
          ]}
        />
      </Bolum>
      {duzenlenir && t.kategoriler.length > 1 && !reddediyor && (
        <Bolum ad="Kategori" not={dolu ? 'Bu kategorinin kontenjanı dolmuştur.' : 'Oyuncunun düzeyine uygun değilse farklı bir kategori seçebilirsiniz.'}>
          <Cipler secenekler={t.kategoriler.map((k) => ({ deger: k.id, ad: k.ad }))} secili={[kategoriId]} sec={setKategori} />
        </Bolum>
      )}
      {reddediyor ? (
        <Bolum ad="Neden (isteğe bağlı)" not="Yazdığınız açıklama oyuncuya gösterilir.">
          <MetinAlani ad="Açıklama" value={neden} onChangeText={setNeden} multiline maxLength={200} />
          <Ikincil ad="Vazgeç" bas={altKapat} />
        </Bolum>
      ) : (
        <>
          <Bolum ad="Müsaitlik takvimi" not={`Turnuva süresince toplam ${musaitSaat(t, b.musaitlik)} uygun saat.`}>
            <BilgiKutusu satirlar={musaitlikOzeti(b.musaitlik)} />
            {suruyor && <Ikincil ad="Müsaitlik takvimini düzenle" bas={() => setM(b.musaitlik)} />}
          </Bolum>
          {yedekler.length > 0 && <Bolum ad="Yerine alınabilecek yedekler">{yedekler.map((y) => <SatirDugme key={y.id} kisi ad={y.ad} not={`Turnuva süresince toplam ${musaitSaat(t, y.musaitlik)} uygun saat`} bas={() => yedekSor(y)} />)}</Bolum>}
          {suruyor && t.program !== 'taslak' && (b.durum === 'bekliyor' ? <Ikincil tehlikeli ad="Kaydı reddet" bas={() => setReddediyor(true)} /> : <Ikincil tehlikeli ad="Turnuvadan çıkar" bas={cikarSor} />)}
        </>
      )}
    </Adim>
  );
}
