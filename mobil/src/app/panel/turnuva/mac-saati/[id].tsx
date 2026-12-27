import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { sormadanCik, useDegisti } from '@/tasarim/ayrilma';
import { geriGit } from '@/tasarim/geri';
import { usePanel } from '@/panel/talepler';
import { TurnuvaylaAc, oyuncuAdlari } from '@/panel/turnuva';
import { useIslem } from '@/rezervasyon/islem';
import { Bolum, Cipler, SecimListesi } from '@/tasarim/form';
import { Adim, AnaDugme, Durum, Hata, MetinAlani } from '@/tasarim/parcalar';
import { renk, yazi } from '@/tasarim/tema';
import { GunSeridi } from '@/tesis/GunSeridi';
import { aralikYaz, gunEkle, gunParcala, saatYaz } from '@/tesis/saat';
import type { Gun } from '@/tesis/tipler';
import { turnuvaPaneli, useSimdi, useVeri } from '@/tesis/veri';
import { turnuvaGunleri, type PanelTurnuvasi } from '@/turnuva/kurallar';
import { oyuncuAdi, yerYaz } from '@/turnuva/MacKarti';
import { EK_GUN, bugunden, kalanErteleme, macSuresi, type TurnuvaMaci } from '@/turnuva/maclar';

export default function MacSaati() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <TurnuvaylaAc id={id.split('-')[0]} baslik="Maç saati">
      {(x) => {
        const m = x.maclar.find((y) => y.id === id);
        return m ? <Form x={x} m={m} /> : <Adim baslik="Maç saati" aciklama="" geri={geriGit}><Durum baslik="Maç bulunamadı" metin="Maç programı değişmiş olabilir." /></Adim>;
      }}
    </TurnuvaylaAc>
  );
}

function Form({ x, m }: { x: PanelTurnuvasi; m: TurnuvaMaci }) {
  const { turnuva: t, maclar } = x;
  const { tesisId } = usePanel();
  const simdi = useSimdi();
  const { bekliyor, hata, setHata, calistir } = useIslem();
  const gunler = turnuvaGunleri({ bas: bugunden(t.bas, simdi), bit: gunEkle(t.bit, EK_GUN) });
  const [gun, setGun] = useState<Gun>(m.yer && gunler.includes(m.yer.gun) ? m.yer.gun : gunler[0]);
  const [saat, setSaat] = useState<number | null>(null);
  const [kortId, setKort] = useState('');
  const [kim, setKim] = useState('tesis');
  const [aciklama, setAciklama] = useState('');
  // Yalnızca günlere bakmak değişiklik sayılmaz.
  useDegisti(saat === null ? null : [gun, saat, kortId, kim, aciklama]);
  const { veri, hata: yuklenmedi, yenile } = useVeri(`mac-saat:${m.id}:${gun}`, () => turnuvaPaneli.macSaatleri(tesisId, t.id, m.id, gun));
  const adlar = oyuncuAdlari(x);
  const adi = [oyuncuAdi(m, 0, adlar), oyuncuAdi(m, 1, adlar)];
  const sure = macSuresi(t, m);
  const secilen = veri?.find((y) => y.saat === saat);
  const kort = secilen?.kortlar.find((k) => k.id === kortId) ?? secilen?.kortlar[0];
  const uygunlar = veri?.filter((y) => y.uygun.every(Boolean)) ?? [];
  const digerleri = veri?.filter((y) => !y.uygun.every(Boolean)) ?? [];
  const sec = (s: number) => {
    setHata('');
    setSaat(s);
  };
  const cip = (l: typeof uygunlar) => <Cipler secenekler={l.map((y) => ({ deger: y.saat, ad: saatYaz(y.saat) }))} secili={saat === null ? [] : [saat]} sec={sec} />;
  // Taslakta yapılan değişiklik oyunculara yansımadığından neden sorulmaz.
  const nedenSor = t.program === 'yayinda' && Boolean(m.yer);
  const haklilar = m.oyuncular.flatMap((o, i) => (o !== null && kalanErteleme(t, maclar, o, m.tur) > 0 ? [{ deger: o, ad: `${adi[i]} mazeret bildirdi`, not: 'Oyuncunun erteleme hakkından düşülür.' }] : []));
  const kaydet = () => {
    if (!secilen || !kort) return;
    calistir(() => turnuvaPaneli.macTasi(tesisId, t.id, m.id, { kortId: kort.id, gun, saat: secilen.saat }, nedenSor && kim !== 'tesis' ? kim : null, aciklama), sormadanCik, 'Maç saati kaydedildi.');
  };
  return (
    <Adim
      baslik="Maç saati"
      aciklama={`${adi.join(' - ')}${m.yer ? `\nMevcut: ${yerYaz(m.yer, simdi)}` : ''}`}
      geri={geriGit}
      alt={
        <>
          <Hata metin={hata} />
          <AnaDugme ad={secilen && kort ? `${gunParcala(gun).kisaTarih} ${aralikYaz(secilen.saat, secilen.saat + sure)}, ${kort.ad}` : 'Saat seçiniz'} pasif={!secilen} bekliyor={bekliyor} bas={kaydet} />
        </>
      }>
      <GunSeridi gunler={gunler} secili={gun} sec={(g) => { setGun(g); setSaat(null); }} simdi={simdi} />
      {gun > t.bit && <Text style={s}>Seçtiğiniz gün, turnuva bitiş tarihinden sonradır.</Text>}
      {yuklenmedi ? (
        <Durum baslik="Saatler yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : !veri ? (
        <Durum />
      ) : veri.length === 0 ? (
        <Durum baslik="Boş kort bulunmuyor" metin="Lütfen farklı bir gün seçiniz." />
      ) : (
        <>
          {uygunlar.length > 0 && <Bolum ad="İki oyuncunun da uygun olduğu saatler">{cip(uygunlar)}</Bolum>}
          {digerleri.length > 0 && <Bolum ad="Diğer boş saatler" not="Bu saatlerde oyunculardan biri müsait değildir veya başka bir kaydı bulunmaktadır. Seçmeden önce oyuncularla görüşmeniz önerilir.">{cip(digerleri)}</Bolum>}
          {secilen && !secilen.uygun.every(Boolean) && <Text style={s}>Uygun olmayan: {adi.filter((_, i) => !secilen.uygun[i]).join(', ')}</Text>}
          {secilen && <Bolum ad="Kort"><Cipler secenekler={secilen.kortlar.map((k) => ({ deger: k.id, ad: k.ad }))} secili={kort ? [kort.id] : []} sec={setKort} /></Bolum>}
          {secilen && nedenSor && (
            <Bolum ad="Değişikliğin nedeni">
              <SecimListesi secenekler={[{ deger: 'tesis', ad: 'Hava koşulları veya tesis', not: 'Oyuncuların erteleme hakkından düşülmez.' }, ...haklilar]} secili={kim} sec={setKim} />
              <MetinAlani ad="Açıklama (isteğe bağlı)" value={aciklama} onChangeText={setAciklama} multiline maxLength={200} />
            </Bolum>
          )}
        </>
      )}
    </Adim>
  );
}

const s = { marginBottom: 16, fontFamily: yazi.normal, fontSize: 16, lineHeight: 23, color: renk.soluk } as const;
