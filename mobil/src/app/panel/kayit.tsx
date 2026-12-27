import { useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { sormadanCik, useDegisti } from '@/tasarim/ayrilma';
import { geriGit } from '@/tasarim/geri';
import { adSade } from '@/giris/ad';
import { telefonBicimle, telefonGecerli, telefonSade } from '@/giris/telefon';
import { usePanel } from '@/panel/talepler';
import { islemHatasi } from '@/rezervasyon/islem';
import { BilgiKarti } from '@/rezervasyon/Kart';
import { EN_COK_SURE, aralikUygun, kayitSaatleri } from '@/rezervasyon/kurallar';
import { Bolum, Cipler } from '@/tasarim/form';
import { Adim, AnaDugme, Durum, Hata, MetinAlani } from '@/tasarim/parcalar';
import { kortNotu, saatUcretleri, tl, topla } from '@/tesis/saat';
import { panelServisi, tesisServisi, useSimdi, useVeri } from '@/tesis/veri';

export default function TelefonlaKayit() {
  const p = useLocalSearchParams<{ kort: string; gun: string; saat: string }>();
  const { tesisId } = usePanel();
  const [ad, setAd] = useState('');
  const [no, setNo] = useState('');
  const [hataMetni, setHataMetni] = useState('');
  const [bekliyor, setBekliyor] = useState(false);
  const mesgul = useRef(false);
  const { veri, hata, yenile } = useVeri(`kayit:${tesisId}:${p.gun}`, async () => {
    const [t, dolu] = await Promise.all([tesisServisi.tesis(tesisId), tesisServisi.doluSaatler(tesisId, p.gun)]);
    return t && { tesis: t, dolu };
  });
  const tesis = veri?.tesis;
  const simdi = useSimdi();
  const kort = tesis?.kortlar.find((k) => k.id === p.kort);
  const saat = Number(p.saat);
  const [secilenSure, setSure] = useState(1);
  const bos = veri && kort ? kayitSaatleri(veri.tesis, kort.id, p.gun, veri.dolu, simdi) : [];
  const sureler = Array.from({ length: EN_COK_SURE }, (_, i) => i + 1).filter((n) => aralikUygun({ saat, sure: n }, bos));
  const sure = sureler.includes(secilenSure) ? secilenSure : 1;
  useDegisti([ad, no, secilenSure]);
  const noUygun = no === '' || telefonGecerli(no);
  const uygun = adSade(ad).length >= 2 && noUygun;

  const kaydet = async () => {
    if (mesgul.current || !uygun) return;
    mesgul.current = true;
    setBekliyor(true);
    setHataMetni('');
    try {
      await panelServisi.kaydet({ ad: adSade(ad), telefon: no }, { tesisId, kortId: p.kort, gun: p.gun, saat, sure });
      sormadanCik();
    } catch (e) {
      setHataMetni(islemHatasi(e));
      mesgul.current = false;
      setBekliyor(false);
    }
  };

  return (
    <Adim
      baslik="Rezervasyon ekle"
      aciklama="Telefonla veya tesiste alınan rezervasyonlar doğrudan onaylı olarak kaydedilir."
      geri={geriGit}
      alt={kort && <AnaDugme simge="onay" ad="Rezervasyonu kaydet" bas={kaydet} pasif={!uygun} bekliyor={bekliyor} />}>
      {tesis && kort ? (
        <>
          <View style={s.alanlar}>
            <MetinAlani ad="Müşterinin adı ve soyadı" value={ad} onChangeText={setAd} autoCapitalize="words" autoCorrect={false} autoComplete="off" maxLength={60} editable={!bekliyor} />
            <MetinAlani ad="Cep telefonu (isteğe bağlı)" value={telefonBicimle(no)} onChangeText={(t) => setNo(telefonSade(t))} keyboardType="phone-pad" autoComplete="off" placeholder="5__ ___ __ __" editable={!bekliyor} />
          </View>
          <Hata metin={no.length > 0 && no[0] !== '5' ? 'Cep telefonu numarası 5 ile başlamalıdır.' : hataMetni} />
          <View style={{ height: 12 }} />
          {sureler.length > 1 && (
            <Bolum ad="Süre">
              <Cipler secenekler={sureler.map((n) => ({ deger: n, ad: `${n} saat` }))} secili={[sure]} sec={setSure} />
            </Bolum>
          )}
          <BilgiKarti
            zemin={kort.zemin}
            gun={p.gun}
            saat={saat}
            sure={sure}
            satirlar={[['Kort', kort.ad], ['Zemin', kortNotu(kort)], ['Ücret', tl(topla(saatUcretleri(tesis, kort, saat, sure)))], ['Ödeme', 'Tesiste yapılır']]}
          />
        </>
      ) : tesis && !kort ? (
        <Durum baslik="Kort bulunamadı" metin="Bu kort tesisinizde tanımlı değildir. Takvimden farklı bir kort seçebilirsiniz." dugme="Geri dön" bas={geriGit} />
      ) : hata || veri === null ? (
        <Durum baslik="Kort bilgileri yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : (
        <Durum />
      )}
    </Adim>
  );
}

const s = StyleSheet.create({ alanlar: { gap: 8 } });
