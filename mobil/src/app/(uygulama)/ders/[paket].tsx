import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { geriGit } from '@/tasarim/geri';
import { useOturum } from '@/giris/oturum';
import { sonYaz } from '@/bildirim/kurallar';
import { cakismaSor } from '@/rezervasyon/cakisma';
import { useIslem } from '@/rezervasyon/islem';
import { baslangicMs } from '@/rezervasyon/kurallar';
import { renk, yazi } from '@/tasarim/tema';
import { Liste } from '@/tasarim/grup';
import { SecimListesi } from '@/tasarim/form';
import { Adim, AnaDugme, Durum, Hata } from '@/tasarim/parcalar';
import { GunSeridi } from '@/tesis/GunSeridi';
import { gunListesi, gunParcala, saatYaz } from '@/tesis/saat';
import { dersServisi, tesisServisi, useSimdi, useVeri } from '@/tesis/veri';

export default function DersTarihi() {
  const { paket: id } = useLocalSearchParams<{ paket: string }>();
  const telefon = useOturum().kullanici?.telefon ?? '';
  const simdi = useSimdi();
  const paket = useVeri(`paket:${telefon}:${id}`, () => dersServisi.paket(telefon, id));
  const sonGun = paket.veri?.paket.sonGun ?? null;
  const tum = gunListesi(simdi);
  const gunler = sonGun ? tum.filter((g) => g <= sonGun) : tum;
  const [secilenGun, setGun] = useState(tum[0]);
  const gun = gunler.includes(secilenGun) ? secilenGun : (gunler[0] ?? tum[0]);
  const { veri, hata: yuklenemedi, yenile, tazele } = useVeri(`ders-saat:${id}:${gun}`, () => dersServisi.uygunSaatler(telefon, id, gun));
  const [secilenSaat, setSaat] = useState(-1);
  const saat = veri?.some((x) => x.saat === secilenSaat) ? secilenSaat : -1;
  const { bekliyor, hata, setHata, calistir } = useIslem();

  const tesisId = paket.veri?.paket.tesisId;
  const { veri: tesis } = useVeri(`tesis:${tesisId}`, async () => (tesisId ? tesisServisi.tesis(tesisId) : null));
  const sonIptal = saat < 0 || !tesis ? null : baslangicMs(gun, saat) - tesis.dersIptalSaat * 3_600_000;

  const ayir = () =>
    calistir(async () => {
      if (!(await cakismaSor(telefon, { gun, saat }, 'Yine de dersi ayır'))) return;
      try {
        const r = await dersServisi.dersAyir(telefon, id, gun, saat);
        geriGit();
        router.push({ pathname: '/rezervasyon/[id]', params: { id: r.id } });
      } catch (e) {
        tazele();
        throw e;
      }
    });

  return (
    <Adim
      baslik="Ders tarihi"
      aciklama={paket.veri ? `Antrenörünüz ${paket.veri.paket.antrenorAd} için uygun saatler. Kort otomatik olarak belirlenir.` : ''}
      geri={geriGit}
      alt={
        <>
          <Hata metin={hata} />
          {sonIptal !== null && (simdi > sonIptal
            ? <Text style={[s.not, { fontFamily: yazi.orta, color: renk.murekkep }]}>Derse {tesis!.dersIptalSaat} saatten az kalmıştır. Dersi ayırdıktan sonra iptal ederseniz ders hakkınız düşülür.</Text>
            : <Text style={s.not}>Ders hakkınız düşülmeden iptal için son zaman: {sonYaz(sonIptal)}</Text>)}
          <AnaDugme ad={saat < 0 ? 'Saat seçiniz' : `${gunParcala(gun).kisaTarih} ${saatYaz(saat)} dersini ayır`} pasif={saat < 0} bekliyor={bekliyor} bas={ayir} />
        </>
      }>
      <GunSeridi gunler={gunler} secili={gun} sec={(g) => { setGun(g); setHata(''); }} simdi={simdi} />
      {yuklenemedi ? (
        <Durum baslik="Saatler yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : !veri ? (
        <Durum />
      ) : veri.length === 0 ? (
        <Durum baslik="Uygun saat bulunmuyor" metin="Farklı bir gün seçerek uygun saatleri inceleyebilirsiniz." />
      ) : (
        <SecimListesiArali secenekler={veri.map((x) => ({ deger: x.saat, ad: saatYaz(x.saat), not: x.kortAd }))} secili={saat} sec={setSaat} />
      )}
    </Adim>
  );
}

const s = StyleSheet.create({ not: { marginBottom: 10, textAlign: 'center', fontFamily: yazi.normal, fontSize: 14, lineHeight: 20, color: renk.soluk } });

function SecimListesiArali(p: Parameters<typeof SecimListesi<number>>[0]) {
  return <Liste><SecimListesi {...p} /></Liste>;
}
