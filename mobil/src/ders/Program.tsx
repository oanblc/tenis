import { router } from 'expo-router';
import type { ReactNode } from 'react';

import { Zil } from '@/bildirim/Zil';
import { useOturum } from '@/giris/oturum';
import { gruplanir } from '@/tasarim/grup';
import { SatirDugme } from '@/tasarim/form';
import { Adim, Durum } from '@/tasarim/parcalar';
import { renk } from '@/tasarim/tema';
import { gunKisa, saatYaz } from '@/tesis/saat';
import { antrenorServisi, useVeri } from '@/tesis/veri';

import { dersNotu, katilimBekler, type AntrenorDersi } from './kurallar';

type Satir = { ders: AntrenorDersi; simdi: number; /** Gün başlığı altında tarih yinelenmez. */ tarihli?: boolean; /** Birden fazla tesiste çalışan antrenör için. */ tesisli?: boolean; /** Öğrencinin kendi geçmişinde ad yinelenmez, notun metni yazılır. */ gecmiste?: boolean };

export const AntrenorDersSatiri = gruplanir(function AntrenorDersSatiri({ ders: d, simdi, tarihli = false, tesisli = false, gecmiste = false }: Satir) {
  const yer = [d.kortAd, tesisli && d.tesisAd].filter(Boolean).join(', ');
  const notlar = [gecmiste ? null : yer, d.kayit === 'iptal' || d.ders?.katilim || katilimBekler(d, simdi) ? dersNotu(d, simdi) : null, d.not && (gecmiste ? `Notunuz: ${d.not.metin}` : 'Not eklendi')].filter(Boolean).join('\n');
  return (
    <SatirDugme
      sol={{ buyuk: saatYaz(d.saat), kucuk: tarihli ? gunKisa(d.gun, simdi) : undefined }}
      ad={gecmiste ? yer : d.ad}
      not={notlar}
      zemin={katilimBekler(d, simdi) ? renk.bekleme : d.kayit === 'onayli' && !d.ders?.katilim ? renk.ders : undefined}
      bas={() => router.push({ pathname: '/antrenor/ders/[id]', params: { id: d.id } })}
    />
  );
});

/** Antrenörün derslerini getirir; yüklenme ve hata durumlarını gösterir. */
export function ProgramSayfasi({ baslik, children }: { baslik: string; children: (dersler: AntrenorDersi[], tesisli: boolean) => ReactNode }) {
  const telefon = useOturum().kullanici?.telefon ?? '';
  const { veri, hata, yenile } = useVeri(`program:${telefon}`, async () => {
    const [dersler, tesisler] = await Promise.all([antrenorServisi.program(telefon), antrenorServisi.tesisler(telefon)]);
    return { dersler, tesisler };
  });
  return (
    <Adim baslik={baslik} sag={<Zil />} aciklama={veri?.tesisler.map((t) => t.tesisAd).join(', ') ?? ''}>
      {hata ? (
        <Durum baslik="Ders programı yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : !veri ? (
        <Durum />
      ) : (
        children(veri.dersler, veri.tesisler.length > 1)
      )}
    </Adim>
  );
}
