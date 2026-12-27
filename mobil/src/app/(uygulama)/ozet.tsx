import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';

import { geriGit } from '@/tasarim/geri';
import { izinSor } from '@/bildirim/izinSor';
import { useOturum } from '@/giris/oturum';
import { cakismaSor } from '@/rezervasyon/cakisma';
import { islemHatasi } from '@/rezervasyon/islem';
import { BilgiKarti } from '@/rezervasyon/Kart';
import { RezervasyonHatasi, aralikUygun, baslangicMs, onayBekler, yanitBilgisi } from '@/rezervasyon/kurallar';
import { Adim, AnaDugme, Durum, Hata } from '@/tasarim/parcalar';
import { bosSaatler, kortNotu, saatUcretleri, tl, topla } from '@/tesis/saat';
import { rezervasyonServisi, tesisServisi, useSimdi, useVeri } from '@/tesis/veri';

export default function Ozet() {
  const p = useLocalSearchParams<{ tesis: string; kort: string; gun: string; saat: string; sure?: string }>();
  const { kullanici } = useOturum();
  const simdi = useSimdi();
  const [hataMetni, setHataMetni] = useState('');
  const [bekliyor, setBekliyor] = useState(false);
  const mesgul = useRef(false);
  const saat = Number(p.saat);
  const sure = Number(p.sure ?? 1);
  // Saat, seçim yapıldıktan sonra dolmuş olabilir; ekran açılırken yeniden sorulur.
  const { veri, hata, yenile, tazele } = useVeri(`ozet:${p.tesis}:${p.gun}`, async () => {
    const [tesis, dolu] = await Promise.all([tesisServisi.tesis(p.tesis), tesisServisi.doluSaatler(p.tesis, p.gun)]);
    return { tesis, dolu };
  });
  const tesis = veri?.tesis;
  const kort = tesis?.kortlar.find((k) => k.id === p.kort);
  const bos = tesis && kort && veri ? aralikUygun({ saat, sure }, bosSaatler(tesis, kort.id, p.gun, veri.dolu, simdi)) : false;

  if (!kullanici) return null;
  if (!tesis || !kort || !bos) {
    return (
      <Adim baslik="Rezervasyon özeti" aciklama="" geri={geriGit}>
        {hata ? (
          <Durum baslik="Rezervasyon bilgileri yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
        ) : veri ? (
          <Durum baslik="Seçtiğiniz saatler artık uygun değil" metin="Aynı gün için farklı saatler seçerek işleminize devam edebilirsiniz." dugme="Uygun saatleri görüntüle" bas={geriGit} />
        ) : (
          <Durum />
        )}
      </Adim>
    );
  }

  const tutar = topla(saatUcretleri(tesis, kort, saat, sure));
  const onay = onayBekler(tesis, p.gun, saat, simdi, sure);
  const iptalKurali =
    tesis.iptalSaat === 0
      ? 'Başlangıç saatine kadar ücretsiz'
      : simdi > baslangicMs(p.gun, saat) - tesis.iptalSaat * 3_600_000
        ? 'Süresi geçtiği için yapılamaz'
        : `Son ${tesis.iptalSaat} saate kadar ücretsiz`;
  const gonder = async () => {
    if (mesgul.current) return;
    mesgul.current = true;
    setBekliyor(true);
    setHataMetni('');
    try {
      if (!(await cakismaSor(kullanici.telefon, { gun: p.gun, saat, sure }, onay ? 'Yine de talep gönder' : 'Yine de oluştur'))) {
        mesgul.current = false;
        return setBekliyor(false);
      }
      const r = await rezervasyonServisi.olustur(kullanici, { tesisId: tesis.id, kortId: kort.id, gun: p.gun, saat, sure, tutar });
      // Tamamlanan işleme geri dönülmesin; geri tuşu rezervasyon listesine gider.
      router.dismissTo({ pathname: '/rezervasyonlar', params: { yeni: r.id } });
      router.push({ pathname: '/rezervasyon/[id]', params: { id: r.id } });
      izinSor(kullanici.telefon);
    } catch (e) {
      setHataMetni(islemHatasi(e));
      if (e instanceof RezervasyonHatasi && e.tur === 'ucret-degisti') tazele();
      mesgul.current = false;
      setBekliyor(false);
    }
  };

  return (
    <Adim
      baslik="Rezervasyon özeti"
      aciklama={
        onay
          ? `Talebiniz tesisin onayına sunulur. ${yanitBilgisi(tesis, p.gun, saat, simdi)} Bu zamana kadar seçtiğiniz saatler adınıza ayrılır.`
          : 'Bilgileri kontrol ederek rezervasyonunuzu oluşturabilirsiniz.'
      }
      geri={geriGit}
      alt={<AnaDugme ad={onay ? 'Onay talebi gönder' : 'Rezervasyonu oluştur'} bekliyor={bekliyor} bas={gonder} />}>
      <BilgiKarti
        zemin={kort.zemin}
        gun={p.gun}
        saat={saat}
        sure={sure}
        satirlar={[
          ['Tesis', `${tesis.ad}, ${tesis.semt}`],
          ['Kort', kort.ad],
          ['Zemin', kortNotu(kort)],
          ['Ücret', tl(tutar)],
          ['Ödeme', 'Tesiste yapılır'],
          ['İptal', iptalKurali],
        ]}
      />
      <Hata metin={hataMetni} />
    </Adim>
  );
}
