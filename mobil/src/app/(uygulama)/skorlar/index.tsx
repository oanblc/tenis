import { router } from 'expo-router';
import { useEffect } from 'react';

import { SatirDugme, Bolum } from '@/tasarim/form';
import { geriGit } from '@/tasarim/geri';
import { Adim, BaslikDugmesi, Durum } from '@/tasarim/parcalar';
import { renk } from '@/tasarim/tema';
import { useVeri, yayinServisi } from '@/tesis/veri';
import { YayinMaclari } from '@/yayin/YayinKarti';
import { skorlariPaylas } from '@/yayin/adres';

const YENILEME_MS = 8_000;

/** Turnuva maçları ve oyuncuların yayınladığı skorlar. */
export default function Skorlar() {
  const { veri, hata, yenile, tazele } = useVeri('skorlar', () => yayinServisi.liste());
  useEffect(() => {
    const sayac = setInterval(tazele, YENILEME_MS);
    return () => clearInterval(sayac);
  }, []);
  const maclar = (...durumlar: string[]) => veri?.maclar.filter((m) => durumlar.includes(m.durum)) ?? [];
  return (
    <Adim baslik="Canlı skorlar" aciklama="" geri={geriGit} sag={<BaslikDugmesi ad="Skor sayfasını paylaş" simge="paylas" bas={() => skorlariPaylas()} />}>
      {!veri ? (
        hata ? <Durum baslik="Skorlar yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} /> : <Durum />
      ) : veri.maclar.length + veri.turnuvalar.length === 0 ? (
        <Durum simge="yayin" baslik="Yayınlanan skor bulunmuyor" metin="Turnuva maçları ve oyuncuların yayınladığı skorlar bu sayfada listelenir." />
      ) : (
        <>
          <YayinMaclari ad="Oynanan maçlar" maclar={maclar('devam')} />
          <YayinMaclari ad="Bugünkü maçlar" maclar={maclar('sirada', 'bekliyor')} />
          {veri.turnuvalar.length > 0 && (
            <Bolum ad="Turnuvalar">
              {veri.turnuvalar.map((t) => <SatirDugme key={t.id} simge="kupa" zemin={renk.turnuva} ad={t.ad} not={`${t.tesisAd}, ${t.sehir}\n${t.tarih}, ${t.durumAd.toLocaleLowerCase('tr')}`} bas={() => router.push({ pathname: '/skorlar/[id]', params: { id: t.id } })} />)}
            </Bolum>
          )}
          <YayinMaclari ad="Sonuçlar" maclar={maclar('bitti')} />
        </>
      )}
    </Adim>
  );
}
