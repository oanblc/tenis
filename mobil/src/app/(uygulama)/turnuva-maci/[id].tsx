import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAltSayfa } from '@/tasarim/ayrilma';
import { geriGit } from '@/tasarim/geri';
import { useOturum } from '@/giris/oturum';
import { formatAdi } from '@/mac/kurallar';
import { PaylasDugmesi } from '@/rakip/PaylasDugmesi';
import { useIslem } from '@/rezervasyon/islem';
import { BilgiKutusu } from '@/tasarim/BilgiKutusu';
import { Bolum, Cipler, SatirDugme } from '@/tasarim/form';
import { Adim, AnaDugme, Durum, Hata, Ikincil, MetinAlani } from '@/tasarim/parcalar';
import { renk, yazi } from '@/tasarim/tema';
import { aralikYaz, gunParcala, saatYaz, zamanYaz } from '@/tesis/saat';
import type { Gun } from '@/tesis/tipler';
import { turnuvaServisi, useSimdi, useVeri } from '@/tesis/veri';
import type { TurnuvaGorunumu } from '@/turnuva/kurallar';
import { MacKarti, oyuncuAdi, yerYaz } from '@/turnuva/MacKarti';
import { ertelemeEngeli, kalanErteleme, macBasi, macBasligi, macBicimi, macSuresi, yani, type TurnuvaMaci } from '@/turnuva/maclar';

export default function OyuncuTurnuvaMaci() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const turnuvaId = id.split('-')[0];
  const telefon = useOturum().kullanici?.telefon ?? '';
  const { veri: x, hata, yenile, tazele } = useVeri(`turnuva:${telefon}:${turnuvaId}`, () => turnuvaServisi.getir(telefon, turnuvaId));
  const m = x?.maclar.find((y) => y.id === id);
  if (x?.kendi && m && yani(m, x.kendi.id) !== null) return <Ayrinti x={x} kendi={x.kendi.id} m={m} telefon={telefon} tazele={tazele} />;
  return (
    <Adim baslik="Maç" aciklama="" geri={geriGit}>
      {hata ? (
        <Durum baslik="Maç yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : x === undefined ? (
        <Durum />
      ) : (
        <Durum baslik="Maç bulunamadı" metin="Maç programı değişmiş olabilir." />
      )}
    </Adim>
  );
}

function Ayrinti({ x: { turnuva: t, yer, maclar, adlar }, kendi, m, telefon, tazele }: { x: TurnuvaGorunumu; kendi: string; m: TurnuvaMaci; telefon: string; tazele: () => void }) {
  const simdi = useSimdi();
  const [erteliyor, setErteliyor] = useState(false);
  const rakip = oyuncuAdi(m, yani(m, kendi) === 0 ? 1 : 0, adlar);
  const basi = macBasi(m);
  const d = m.degisiklik;
  if (erteliyor) return <Ertele t={t} m={m} rakip={rakip} telefon={telefon} tazele={tazele} kapat={() => setErteliyor(false)} />;
  const suruyor = !t.iptal && !m.sonuc && !m.oyuncular.includes(null);
  const engel = suruyor && m.yer ? ertelemeEngeli(t, maclar, m, kendi, simdi) : null;
  return (
    <Adim baslik={macBasligi(m)} aciklama={`${t.ad}\n${yer.tesisAd}, ${yer.semt}`} geri={geriGit}>
      <Bolum ad="Maç">
        <MacKarti m={m} adlar={adlar} simdi={simdi} kendi={kendi} />
        <BilgiKutusu
          satirlar={[
            ['Maç biçimi', formatAdi(macBicimi(t, m))],
            ...(suruyor && basi !== null && t.varisDakika > 0 ? ([['Alana geliş', `En geç ${zamanYaz(basi - t.varisDakika * 60_000, simdi)}`]] as [string, string][]) : []),
          ]}
          alt={suruyor && m.yer ? `Maç saatinden itibaren ${t.beklemeDakika} dakika içinde gelmeyen oyuncu, yetkilinin kararıyla hükmen mağlup sayılır.` : undefined}
        />
        {d && (
          <BilgiKutusu
            satirlar={[['Önceki saat', yerYaz(d.eski, simdi)], ['Değişikliğin nedeni', d.kim === kendi ? 'Mazeret bildirdiniz' : d.kim ? 'Rakibiniz mazeret bildirdi' : 'Tesis kaynaklı'], ...(d.aciklama ? ([['Açıklama', d.aciklama]] as [string, string][]) : [])]}
          />
        )}
      </Bolum>
      {suruyor && (
        <Bolum ad="Maçı ertele" not={`${m.tur === 0 ? 'Grup maçları' : 'Elemeler'} için kalan erteleme hakkınız: ${kalanErteleme(t, maclar, kendi, m.tur)}`}>
          {!m.yer ? (
            <Text style={s.metin}>Maçınızın saati tesis tarafından belirlenecektir.</Text>
          ) : engel ? (
            <Text style={s.metin}>{engel} Zorunlu durumlarda tesisle iletişime geçebilirsiniz.</Text>
          ) : (
            <Ikincil ad="Mazeret bildirerek ertele" bas={() => setErteliyor(true)} />
          )}
        </Bolum>
      )}
      {m.sonuc && !m.sonuc.hukmen && <View style={{ marginBottom: 12 }}><PaylasDugmesi telefon={telefon} macId={m.id} sonuc={JSON.stringify(m.sonuc)} /></View>}
      <SatirDugme simge="belge" ad="Turnuva kuralları" not="Maç biçimi, erteleme ve alana geliş kuralları" bas={() => router.push({ pathname: '/turnuva-kurallari/[id]', params: { id: t.id } })} />
    </Adim>
  );
}

type ErtelemeOzelligi = { t: TurnuvaGorunumu['turnuva']; m: TurnuvaMaci; rakip: string; telefon: string; tazele: () => void; kapat: () => void };
function Ertele({ t, m, rakip, telefon, tazele, kapat }: ErtelemeOzelligi) {
  const simdi = useSimdi();
  const { veri, hata: yuklenmedi, yenile } = useVeri(`erteleme:${telefon}:${m.id}`, () => turnuvaServisi.ertelemeSaatleri(telefon, t.id, m.id));
  const { bekliyor, hata, setHata, calistir } = useIslem();
  const [secilenGun, setGun] = useState<Gun | null>(null);
  const [saat, setSaat] = useState<number | null>(null);
  const [neden, setNeden] = useState('');
  const geri = useAltSayfa(true, saat !== null || neden.trim() !== '', kapat);
  const gun = veri?.find((g) => g.gun === secilenGun) ?? veri?.[0];
  const kaydet = () => {
    if (!gun || saat === null) return;
    if (neden.trim().length < 3) return setHata('Mazeretinizi yazmanız gerekmektedir.');
    calistir(() => turnuvaServisi.ertele(telefon, t.id, m.id, { gun: gun.gun, saat }, neden).finally(tazele), kapat, 'Maçınız ertelendi.');
  };
  return (
    <Adim
      baslik="Maçı ertele"
      aciklama={`Rakibiniz: ${rakip}\nMevcut: ${yerYaz(m.yer!, simdi)}`}
      geri={geri}
      alt={veri && veri.length > 0 && (
        <>
          <Hata metin={hata} />
          <AnaDugme ad={gun && saat !== null ? `Ertele: ${gunParcala(gun.gun).kisaTarih} ${aralikYaz(saat, saat + macSuresi(t, m))}` : 'Yeni saat seçiniz'} pasif={!gun || saat === null} bekliyor={bekliyor} bas={kaydet} />
        </>
      )}>
      {yuklenmedi ? (
        <Durum baslik="Saatler yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : !veri ? (
        <Durum />
      ) : veri.length === 0 ? (
        <Durum baslik="Ortak uygun saat bulunmuyor" metin="Rakibinizle ortak uygun olduğunuz saatlerde boş kort bulunmamaktadır. Lütfen tesisle iletişime geçiniz." />
      ) : (
        <>
          <View style={s.kutu}><Text style={s.metin}>Onayladığınızda maç saati hemen değişir, rakibinize yeni saat gösterilir ve bir erteleme hakkınız kullanılmış olur.</Text></View>
          <Bolum ad="Yeni gün" not="Yalnızca iki oyuncunun da uygun olduğu ve boş kort bulunan günler listelenir.">
            <Cipler secenekler={veri.map((g) => ({ deger: g.gun, ad: `${gunParcala(g.gun).kisaTarih} ${gunParcala(g.gun).kisa}` }))} secili={gun ? [gun.gun] : []} sec={(g) => { setGun(g); setSaat(null); }} />
          </Bolum>
          {gun && <Bolum ad="Yeni saat"><Cipler secenekler={gun.saatler.map((y) => ({ deger: y, ad: saatYaz(y) }))} secili={saat === null ? [] : [saat]} sec={(y) => { setHata(''); setSaat(y); }} /></Bolum>}
          <Bolum ad="Mazeret" not="Mazeretinizi yalnızca tesis yetkilisi görür.">
            <MetinAlani ad="Mazeretiniz" value={neden} onChangeText={(y) => { setHata(''); setNeden(y); }} multiline maxLength={200} />
          </Bolum>
        </>
      )}
    </Adim>
  );
}

const s = StyleSheet.create({
  kutu: { marginBottom: 20, borderRadius: 26, padding: 18, backgroundColor: renk.bekleme },
  metin: { fontFamily: yazi.normal, fontSize: 16, lineHeight: 23, color: renk.murekkep },
});
