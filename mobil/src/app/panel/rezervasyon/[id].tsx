import { useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';

import { geriGit } from '@/tasarim/geri';
import { dersDustu, dersNotu, katilimBekler } from '@/ders/kurallar';
import { telefonBicimle } from '@/giris/telefon';
import { usePanel } from '@/panel/talepler';
import { islemHatasi } from '@/rezervasyon/islem';
import { BilgiKarti } from '@/rezervasyon/Kart';
import { bitisi, suresi, NEDENIYLE, durumu, iptalEdilebilir, kalanSure, type Durum as RezervasyonDurumu, type Rezervasyon } from '@/rezervasyon/kurallar';
import { Liste } from '@/tasarim/grup';
import { bildir, sor } from '@/tasarim/Popup';
import { Adim, AnaDugme, Durum, Hata, Ikincil } from '@/tasarim/parcalar';
import { renk, yazi } from '@/tasarim/tema';
import { Vurgu } from '@/tasarim/Vurgu';
import { aralikYaz, tl, zamanYaz } from '@/tesis/saat';
import { dersPaneli, panelServisi, useSimdi, useVeri } from '@/tesis/veri';

const METIN: Record<RezervasyonDurumu, string> = {
  bekliyor: 'Müşteri bu saat için onayınızı beklemektedir.',
  onayli: 'Rezervasyon onaylanmıştır. Müşteriden girişte aşağıdaki kodu isteyebilirsiniz.',
  reddedildi: 'Talep onaylanmamış ve saat yeniden kullanıma açılmıştır.',
  'suresi-doldu': 'Talep süresi içinde yanıtlanmadığı için kapatılmıştır.',
  iptal: 'Rezervasyon müşteri tarafından iptal edilmiştir.',
  tamamlandi: 'Rezervasyonun kullanım süresi sona ermiştir.',
};

export default function PanelRezervasyon() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { tesisId } = usePanel();
  const { veri, hata, yenile, tazele } = useVeri(`panel-rezervasyon:${tesisId}:${id}`, () => panelServisi.getir(tesisId, id));
  if (veri) return <Ayrinti r={veri} tazele={tazele} />;
  return (
    <Adim baslik="Rezervasyon" aciklama="" geri={geriGit}>
      {hata ? (
        <Durum baslik="Rezervasyon bilgileri yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : veri === null ? (
        <Durum baslik="Rezervasyon bulunamadı" metin="Bu rezervasyon tesisinize tanımlı değildir." dugme="Geri dön" bas={geriGit} />
      ) : (
        <Durum />
      )}
    </Adim>
  );
}

function Ayrinti({ r, tazele }: { r: Rezervasyon; tazele: () => void }) {
  const simdi = useSimdi(1000);
  const panel = usePanel();
  const [hataMetni, setHataMetni] = useState('');
  const [bekliyor, setBekliyor] = useState(false);
  const mesgul = useRef(false);
  const durum = durumu(r, simdi);
  const talep = durum === 'bekliyor';
  const katilim = katilimBekler(r, simdi);
  const aciklama =
    durum === 'iptal' && r.iptalEden === 'tesis'
      ? `Rezervasyon tesis tarafından${r.iptalNedeni ? ` ${NEDENIYLE[r.iptalNedeni]}` : ''} iptal edilmiştir.`
      : r.ders && (r.ders.katilim || katilim || durum === 'tamamlandi')
        ? katilim ? 'Müşterinin derse katılım bilgisini işleyiniz. Her iki durumda da paketten 1 ders düşülür.' : `${dersNotu(r, simdi)}.`
      : durum === 'onayli' && r.kaynak === 'telefon'
        ? 'Rezervasyon tesis tarafından eklenmiştir. Giriş kodunu müşteriyle paylaşabilirsiniz.'
        : METIN[durum];

  const calistir = async (is: () => Promise<void>, bildirim: string) => {
    if (mesgul.current) return;
    mesgul.current = true;
    setBekliyor(true);
    setHataMetni('');
    try {
      await is();
      bildir(bildirim);
    } catch (e) {
      setHataMetni(islemHatasi(e));
    } finally {
      mesgul.current = false;
      setBekliyor(false);
      tazele();
      panel.tazele();
    }
  };
  const onaylat = (baslik: string, metin: string, onay: string, is: () => Promise<void>, bildirim: string) =>
    sor(baslik, metin, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: onay, style: 'destructive', onPress: () => calistir(is, bildirim) },
    ]);
  const reddet = () =>
    onaylat('Talebi reddet', 'Talep reddedilecek ve saat yeniden kullanıma açılacaktır.', 'Reddet', () => panelServisi.yanitla(r.tesisId, r.id, 'reddedildi'), 'Talep reddedildi.');
  const iptal = () =>
    onaylat('Rezervasyonu iptal et', `${r.ad} adına kayıtlı rezervasyon iptal edilecek ve saat yeniden kullanıma açılacaktır.`, 'İptal et', () => panelServisi.iptal(r.tesisId, r.id), 'Rezervasyon iptal edildi.');

  return (
    <Adim
      baslik={r.ad}
      aciklama={aciklama}
      geri={geriGit}
      alt={
        talep ? (
          <Liste>
            <AnaDugme simge="onay" ad="Talebi onayla" bekliyor={bekliyor} bas={() => calistir(() => panelServisi.yanitla(r.tesisId, r.id, 'onayli'), 'Talep onaylandı.')} />
            <Ikincil tehlikeli ad="Talebi reddet" bas={reddet} />
          </Liste>
        ) : katilim ? (
          <Liste>
            <AnaDugme simge="onay" ad="Katılım sağlandı" bekliyor={bekliyor} bas={() => calistir(() => dersPaneli.katilim(r.tesisId, r.id, 'geldi'), 'Katılım bilgisi kaydedildi.')} />
            <Ikincil ad="Katılım sağlanmadı" bas={() => calistir(() => dersPaneli.katilim(r.tesisId, r.id, 'gelmedi'), 'Katılım bilgisi kaydedildi.')} />
          </Liste>
        ) : dersDustu(r) ? (
          <Ikincil ad="Ders hakkını iade et" bas={() => onaylat('Ders hakkını iade et', 'Düşülen 1 ders hakkı müşterinin paketine iade edilecektir.', 'İade et', () => dersPaneli.iade(r.tesisId, r.id), 'Ders hakkı iade edildi.')} />
        ) : iptalEdilebilir(r, simdi) ? (
          <Ikincil tehlikeli ad="Rezervasyonu iptal et" bas={iptal} />
        ) : undefined
      }>
      {talep && r.sonYanit !== null && (
        <View style={[s.kutu, { backgroundColor: renk.bekleme }]}>
          <Text style={s.etiket}>Kalan yanıt süresi</Text>
          <Text style={s.buyuk} maxFontSizeMultiplier={1.3}>{kalanSure(r.sonYanit - simdi)}</Text>
          <Text style={s.etiket}>Son zaman: {zamanYaz(r.sonYanit, simdi)}</Text>
        </View>
      )}
      {durum === 'onayli' && (
        <View style={[s.kutu, { backgroundColor: renk.lime }]}>
          <Text style={s.etiket} maxFontSizeMultiplier={1.3}>Giriş kodu</Text>
          <Text style={s.buyuk} maxFontSizeMultiplier={1.3}>{r.kod}</Text>
        </View>
      )}
      {r.kisaltma && r.kayit === 'onayli' && (
        <Vurgu simge="uyari" bosluk={12} baslik={`Yeni saat aralığı: ${aralikYaz(r.saat, bitisi(r))}`} metin={`Kort, ${NEDENIYLE[r.kisaltma.neden]} kapatıldığı için ${aralikYaz(r.saat, r.kisaltma.eskiBitis)} rezervasyonu kısaltılmıştır. Ücret, yalnızca kullanılan süre için alınır.`} />
      )}
      <Hata metin={hataMetni} />
      <BilgiKarti
        zemin={r.zemin}
        gun={r.gun}
        saat={r.saat}
        sure={suresi(r)}
        satirlar={[
          ['Kort', r.kortAd],
          ...((r.tasima ? [['Önceki kort', r.tasima.eskiKortAd]] : []) as [string, string][]),
          ...((r.ders ? [['Antrenör', r.ders.antrenorAd], ['Paket', dersNotu(r, simdi)]] : [['Ücret', tl(r.tutar)]]) as [string, string][]),
          ['Kayıt', r.kaynak === 'telefon' ? 'Tesis tarafından eklendi' : 'Uygulama üzerinden'],
          ['Telefon', r.telefon ? `+90 ${telefonBicimle(r.telefon)}` : 'Belirtilmedi'],
        ]}
      />
      {r.telefon !== '' && (
        <View style={{ marginTop: 12 }}>
          <Ikincil simge="telefon" ad="Müşteriyi ara" bas={() => Linking.openURL(`tel:+90${r.telefon}`).catch(() => setHataMetni('Bu cihazdan arama yapılamamaktadır.'))} />
        </View>
      )}
    </Adim>
  );
}

const s = StyleSheet.create({
  kutu: { marginBottom: 12, paddingHorizontal: 20, paddingVertical: 14, borderRadius: 28, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' },
  etiket: { fontFamily: yazi.orta, fontSize: 16, color: renk.murekkep },
  buyuk: { fontFamily: yazi.ince, fontSize: 38, lineHeight: 44, letterSpacing: -1, color: renk.murekkep, fontVariant: ['tabular-nums'] },
});
