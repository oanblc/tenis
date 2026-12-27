import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { geriGit } from '@/tasarim/geri';
import { izinSor } from '@/bildirim/izinSor';
import { useOturum } from '@/giris/oturum';
import { EN_COK_SURE, aralikUygun, ayrilanSaat, onayBekler, saatSec, yanitBilgisi, type SaatAraligi } from '@/rezervasyon/kurallar';
import { EN_ERKEN_SAAT, teklifEdilebilir, vakitYaz } from '@/rakip/kurallar';
import { islemHatasi } from '@/rezervasyon/islem';
import { ayniSaat, kendiSaati } from '@/rezervasyon/takip';
import { BilgiKutusu } from '@/tasarim/BilgiKutusu';
import { Adim, AnaDugme, BaslikDugmesi, Durum } from '@/tasarim/parcalar';
import { bildir, goster, sor } from '@/tasarim/Popup';
import { Cizim, type SimgeAdi } from '@/tasarim/simge';
import { renk, yazi } from '@/tasarim/tema';
import { GunSeridi } from '@/tesis/GunSeridi';
import { Harita } from '@/tesis/Harita';
import { Iletisim } from '@/tesis/Iletisim';
import { ZEMIN_ADI, aralikYaz, bosSaatler, dilimler, gunAdi, gunListesi, kiralanabilir, kortNotu, saatUcretleri, saatYaz, tl, topla } from '@/tesis/saat';
import type { Tesis } from '@/tesis/tipler';
import { rakipServisi, rezervasyonServisi, takipServisi, tesisServisi, turnuvaServisi, useSimdi, useVeri } from '@/tesis/veri';
import { turnuvaDurumu } from '@/turnuva/kurallar';

export default function TesisEkrani() {
  const { id, kort, gun, saat, rakip } = useLocalSearchParams<{ id: string; kort?: string; gun?: string; saat?: string; rakip?: string }>();
  const { veri: tesis, hata, yenile } = useVeri(`tesis:${id}`, () => tesisServisi.tesis(id));
  if (tesis) return <SaatSecimi tesis={tesis} ilk={{ kort, gun, saat }} rakip={rakip} />;
  return (
    <Adim baslik="Tesis" aciklama="" geri={geriGit}>
      {hata ? (
        <Durum baslik="Tesis yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : tesis === null ? (
        <Durum baslik="Tesis bulunamadı" metin="Görüntülemek istediğiniz tesis hizmet vermemektedir." dugme="Tesisleri görüntüle" bas={geriGit} />
      ) : (
        <Durum />
      )}
    </Adim>
  );
}

/** ilk: boşalan saat bildiriminden gelindiğinde seçili açılacak kort, gün ve saat. rakip: maç teklif edilecek oyuncu. */
function SaatSecimi({ tesis, ilk, rakip }: { tesis: Tesis; rakip?: string; ilk: { kort?: string; gun?: string; saat?: string } }) {
  const simdi = useSimdi();
  const gunler = gunListesi(simdi);
  const [secilenGun, setGun] = useState(ilk.gun ?? gunler[0]);
  const [kortId, setKortId] = useState(ilk.kort ?? tesis.kortlar[0].id);
  const [secilen, setSecim] = useState<SaatAraligi | null>(ilk.saat ? { saat: Number(ilk.saat), sure: 1 } : null);

  // Ekran gece yarısını geçerse seçili gün listeden düşebilir.
  const gun = gunler.includes(secilenGun) ? secilenGun : gunler[0];
  const kort = tesis.kortlar.find((k) => k.id === kortId) ?? tesis.kortlar[0];
  const { veri: dolu, hata, yenile } = useVeri(`dolu:${tesis.id}:${gun}`, () => tesisServisi.doluSaatler(tesis.id, gun));

  const telefon = useOturum().kullanici?.telefon ?? '';
  const { veri: kendi } = useVeri(`kendi:${telefon}`, () => rezervasyonServisi.listele(telefon));
  const { veri: turnuvalar } = useVeri(`tesis-turnuva:${telefon}:${tesis.id}`, async () => (await turnuvaServisi.listele(telefon)).filter((x) => x.turnuva.tesisId === tesis.id && turnuvaDurumu(x.turnuva, Date.now()) === 'kayit'));
  const { veri: takipler, tazele: takipleriTazele } = useVeri(`takip:${telefon}`, () => takipServisi.listele(telefon));
  const takibi = (saat: number) => takipler?.find((t) => ayniSaat(t, { tesisId: tesis.id, kortId: kort.id, gun, saat }));
  const takipSor = (saat: number) => {
    const mevcut = takibi(saat);
    const an = `${kort.ad}, ${gunAdi(gun, simdi)} ${saatYaz(saat)}`;
    const yap = (is: () => Promise<unknown>, bildirim: string, sonra?: () => void) =>
      is().then(() => { takipleriTazele(); bildir(bildirim); sonra?.(); }, (e) => { yenile(); sor('İşleminiz tamamlanamadı', islemHatasi(e)); });
    if (mevcut) {
      sor('Saati takip ediyorsunuz', `${an} boşaldığında size bildirim gönderilecektir.`, [
        { text: 'Kapat', style: 'cancel' },
        { text: 'Takibi bırak', onPress: () => yap(() => takipServisi.birak(telefon, mevcut.id), 'Saat takibi sona erdi.') },
      ], 'zil');
    } else {
      sor('Bu saat dolu', `${an} boşalırsa size bildirim gönderilir. Bildirim, saati sizin için ayırmaz; rezervasyonu ilk oluşturan oyuncu saati alır.`, [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Boşalırsa haber ver', onPress: () => yap(() => takipServisi.ekle(telefon, { tesisId: tesis.id, kortId: kort.id, gun, saat }), 'Saat takibe alındı.', () => izinSor(telefon)) },
      ], 'zil');
    }
  };
  const { veri: oyuncu } = useVeri(`rakip:${telefon}:${rakip}`, async () => (rakip ? rakipServisi.oyuncu(telefon, rakip) : null));
  const ayrilan = ayrilanSaat(kendi ?? [], tesis.id, gun, simdi);
  const enCok = Math.min(EN_COK_SURE, tesis.gunlukSinir - ayrilan);
  const sinirda = enCok < tesis.enAzSure;
  const uygunlar = (kort: string) => (dolu ? kiralanabilir(bosSaatler(tesis, kort, gun, dolu, simdi), tesis.enAzSure) : []);
  const uygun = new Set(uygunlar(kort.id));

  const bolumler = dolu ? dilimler(tesis, kort.id, gun, dolu, simdi) : [];
  // Seçili saatlerden biri yeni kortta ya da günde doluysa seçim kendiliğinden düşer.
  const secim = dolu && secilen && !sinirda && secilen.sure <= enCok && aralikUygun(secilen, bosSaatler(tesis, kort.id, gun, dolu, simdi)) ? secilen : null;
  const kisa = secim !== null && secim.sure < tesis.enAzSure;
  const erken = secim !== null && rakip !== undefined && !teklifEdilebilir(gun, secim.saat, simdi);
  const onay = secim !== null && onayBekler(tesis, gun, secim.saat, simdi, secim.sure);
  const sureNotu = sinirda
    ? `Bu tesiste aynı güne en fazla ${tesis.gunlukSinir} saat ayrılabilir. Bu gün için ayırdığınız süre ${ayrilan} saattir.`
    : enCok === 1
      ? `Bu gün için ${ayrilan > 0 ? '1 saat daha' : 'en fazla 1 saat'} seçebilirsiniz.`
      : `Art arda ${tesis.enAzSure === enCok ? `${enCok} saat seçmeniz gerekmektedir.` : `${tesis.enAzSure > 1 ? `en az ${tesis.enAzSure}, ` : ''}en fazla ${enCok} saat seçebilirsiniz.`}`;
  const kendisinin = (saat: number) => kendiSaati(kendi ?? [], { tesisId: tesis.id, kortId: kort.id, gun, saat }, simdi);
  const takipEdilebilir = bolumler.some((b) => b.saatler.some((x) => x.dolu && !kendisinin(x.saat)));
  const yer = `${tesis.semt}, ${tesis.sehir}`;
  const yarin = gunler[gunler.indexOf(gun) + 1];

  return (
    <Adim
      baslik={tesis.ad}
      aciklama={yer}
      geri={geriGit}
      sag={tesis.adres || tesis.iletisimTelefon || tesis.iletisimAd ? <BaslikDugmesi ad="Adres ve iletişim bilgileri" simge="konum" bas={() => goster(tesis.ad, [tesis.adres, yer].filter(Boolean).join('\n'), tesis.adres ? <Harita adres={`${tesis.adres}, ${yer}`} nokta={tesis.nokta} /> : undefined, <Iletisim tesis={tesis} />)} /> : undefined}
      alt={
        <>
          {secim && (
            <View accessibilityLiveRegion="polite" style={s.kural}>
              <View style={s.dilimUst}>
                <Text style={s.kortAd}>{aralikYaz(secim.saat, secim.saat + secim.sure)}</Text>
                {(onay || !rakip) && <Text style={s.kortAd}>{onay ? 'Tesis onayına tabi' : 'Anında onay'}</Text>}
              </View>
              <Text style={s.kuralYazi}>{secim.sure} saat, toplam {tl(topla(saatUcretleri(tesis, kort, secim.saat, secim.sure)))}</Text>
              {!rakip && <Text style={s.kuralYazi}>{onay ? yanitBilgisi(tesis, gun, secim.saat, simdi) : 'Rezervasyonunuz, işlemi tamamladığınızda kesinleşir.'}</Text>}
            </View>
          )}
          <AnaDugme
            ad={sinirda ? 'Günlük sınıra ulaştınız' : secim === null ? 'Saat seçiniz' : kisa ? `En az ${tesis.enAzSure} saat seçiniz` : erken ? `En erken ${EN_ERKEN_SAAT} saat sonrasını seçiniz` : 'Devam et'}
            pasif={secim === null || kisa || erken}
            bas={() => {
              if (!secim) return;
              const params = { tesis: tesis.id, kort: kort.id, gun, saat: String(secim.saat), sure: String(secim.sure) };
              router.push(rakip ? { pathname: '/teklif-gonder', params: { ...params, rakip } } : { pathname: '/ozet', params });
            }}
          />
        </>
      }>
      {oyuncu && <View style={{ marginBottom: 12 }}><BilgiKutusu satirlar={[[`Rakip: ${oyuncu.ad}`, vakitYaz(oyuncu.vakitler)]]} /></View>}
      {!rakip && (tesis.paketler.length > 0 || (turnuvalar?.length ?? 0) > 0) && (
        <View style={s.hizmetler}>
          {tesis.paketler.length > 0 && <Hizmet simge="dersler" zemin={renk.ders} ad="Özel ders" etiket="Özel ders paketleri" bas={() => router.push({ pathname: '/paket-al/[tesis]', params: { tesis: tesis.id } })} />}
          {turnuvalar && turnuvalar.length > 0 && (
            <Hizmet
              simge="kupa"
              zemin={renk.turnuva}
              ad={turnuvalar.length === 1 ? 'Turnuva' : `${turnuvalar.length} turnuva`}
              etiket={turnuvalar.length === 1 ? `${turnuvalar[0].turnuva.ad}, kayıtlar açık` : `Kayıtları açık ${turnuvalar.length} turnuva`}
              bas={() => (turnuvalar.length === 1 ? router.push({ pathname: '/turnuva/[id]', params: { id: turnuvalar[0].turnuva.id } }) : router.push({ pathname: '/turnuvalar', params: { tesis: tesis.id } }))}
            />
          )}
        </View>
      )}
      <GunSeridi gunler={gunler} secili={gun} sec={setGun} simdi={simdi}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.serit} contentContainerStyle={s.seritIc}>
          {tesis.kortlar.map((k) => {
            const secili = k.id === kort.id;
            const bos = dolu ? uygunlar(k.id).length : null;
            const not = bos === null ? ' ' : bos === 0 ? 'Uygun saat yok' : `${bos} uygun saat`;
            return (
              <Pressable
                key={k.id}
                accessibilityRole="button"
                accessibilityLabel={`${k.ad}, ${kortNotu(k)}, ${not}`}
                accessibilityState={{ selected: secili }}
                onPress={() => setKortId(k.id)}
                style={({ pressed }) => [s.kort, secili && s.secili, pressed && { opacity: 0.7 }]}>
                <Text style={[s.kortSecAd, secili && s.seciliYazi]} maxFontSizeMultiplier={1.3}>{k.ad}<Text style={[s.kortSecNot, secili && s.seciliSoluk]}>{'  '}{ZEMIN_ADI[k.zemin]}</Text></Text>
                <Text style={[s.kortSecNot, secili && s.seciliSoluk]} maxFontSizeMultiplier={1.3}>{not}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </GunSeridi>

      {hata ? (
        <Durum baslik="Saatler yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : !dolu ? (
        <Durum />
      ) : bolumler.length === 0 ? (
        <Durum baslik="Bugün için uygun saat bulunmuyor" metin="Sonraki günlerin uygunluk durumunu inceleyebilirsiniz." dugme="Yarının saatlerini görüntüle" bas={() => setGun(yarin)} />
      ) : (
        <View style={s.panel}>
          <Text style={s.zemin}>{kortNotu(kort)}. {sureNotu}</Text>
          {bolumler.map((b) => (
            <View key={b.ad} style={{ gap: 8 }}>
              <View style={s.dilimUst}>
                <Text accessibilityRole="header" style={s.dilimAd}>{b.ad} tarifesi</Text>
                <Text style={s.kortNot}>Saatlik {tl(b.fiyat)}</Text>
              </View>
              <View style={s.izgara}>
                {b.saatler.map(({ saat: x, dolu: alinmis }) => {
                  const kapali = !uygun.has(x);
                  const takipli = alinmis && !kendisinin(x);
                  const izleniyor = takipli && takibi(x) !== undefined;
                  const pasif = !takipli && (kapali || sinirda);
                  const secili = secim !== null && x >= secim.saat && x < secim.saat + secim.sure;
                  return (
                    <Pressable
                      key={x}
                      accessibilityRole="button"
                      accessibilityLabel={`${saatYaz(x)}${izleniyor ? ', dolu, takip ediliyor' : alinmis ? (takipli ? ', dolu' : ', sizin rezervasyonunuz') : kapali ? ', en az kiralama süresinden kısa' : ''}`}
                      accessibilityHint={takipli ? 'Boşaldığında bildirim almak için dokununuz' : undefined}
                      accessibilityState={{ selected: secili, disabled: pasif }}
                      disabled={pasif}
                      onPress={() => (takipli ? takipSor(x) : setSecim(saatSec(secim, x, enCok)))}
                      style={({ pressed }) => [s.saat, kapali && s.dolu, izleniyor && s.izlenen, secili && s.saatSecili, sinirda && !kapali && { opacity: 0.5 }, pressed && { opacity: 0.75 }]}>
                      <Text style={[s.saatYazi, kapali && s.doluYazi, izleniyor && s.izlenenYazi]} maxFontSizeMultiplier={1.4}>{saatYaz(x)}</Text>
                      {izleniyor && <Cizim ad="zil" boy={16} />}
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}
          {takipEdilebilir && <Text style={s.zemin}>Dolu bir saat boşaldığında bildirim almak için saate dokununuz.</Text>}
        </View>
      )}
    </Adim>
  );
}

function Hizmet({ simge, zemin, ad, etiket, bas }: { simge: SimgeAdi; zemin: string; ad: string; etiket: string; bas: () => void }) {
  // Büyük yazıda metnin kesilmemesi için ok gösterilmez.
  const { fontScale } = useWindowDimensions();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={etiket} onPress={bas} style={({ pressed }) => [s.hizmet, { backgroundColor: zemin }, pressed && { opacity: 0.75 }]}>
      <Cizim ad={simge} boy={20} />
      <Text style={s.hizmetYazi} numberOfLines={1} maxFontSizeMultiplier={1.3}>{ad}</Text>
      {fontScale <= 1.2 && <Cizim ad="sag" boy={16} kalin={2} />}
    </Pressable>
  );
}

const s = StyleSheet.create({
  hizmetler: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  hizmet: { flex: 1, minHeight: 48, borderRadius: 24, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8 },
  hizmetYazi: { flex: 1, fontFamily: yazi.orta, fontSize: 16, color: renk.murekkep },
  serit: { flexGrow: 0, marginHorizontal: -8 },
  seritIc: { paddingHorizontal: 8, gap: 6 },
  secili: { backgroundColor: renk.murekkep },
  seciliYazi: { color: '#FFFFFF' },
  seciliSoluk: { color: '#D6D6DC' },
  kort: { minHeight: 54, borderRadius: 20, paddingHorizontal: 14, justifyContent: 'center', backgroundColor: renk.zemin },
  kortSecAd: { fontFamily: yazi.orta, fontSize: 15, lineHeight: 20, color: renk.murekkep },
  kortSecNot: { fontFamily: yazi.normal, fontSize: 13, lineHeight: 18, color: renk.soluk },
  kortAd: { fontFamily: yazi.orta, fontSize: 16, color: renk.murekkep },
  kortNot: { fontFamily: yazi.normal, fontSize: 15, color: renk.soluk },
  panel: { padding: 16, borderRadius: 28, backgroundColor: renk.kart, gap: 16 },
  zemin: { fontFamily: yazi.normal, fontSize: 15, lineHeight: 22, color: renk.soluk },
  dilimUst: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, justifyContent: 'space-between' },
  dilimAd: { fontFamily: yazi.orta, fontSize: 16, color: renk.murekkep },
  izgara: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  izlenen: { backgroundColor: renk.bekleme },
  izlenenYazi: { fontFamily: yazi.orta, color: renk.murekkep, textDecorationLine: 'none' },
  saat: { flexDirection: 'row', gap: 5, width: '31.3%', minHeight: 54, borderRadius: 27, backgroundColor: renk.zemin, alignItems: 'center', justifyContent: 'center' },
  saatSecili: { backgroundColor: renk.lime },
  saatYazi: { fontFamily: yazi.orta, fontSize: 17, color: renk.murekkep },
  dolu: { backgroundColor: 'transparent' },
  doluYazi: { fontFamily: yazi.normal, color: '#76767F', textDecorationLine: 'line-through' },
  kural: { marginBottom: 8, paddingVertical: 14, paddingHorizontal: 18, borderRadius: 24, backgroundColor: renk.lime },
  kuralYazi: { marginTop: 2, fontFamily: yazi.normal, fontSize: 15, lineHeight: 21, color: renk.murekkep },
});
