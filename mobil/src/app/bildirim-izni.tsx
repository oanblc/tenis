import { Linking, View } from 'react-native';

import { geriGit } from '@/tasarim/geri';
import { useOturum } from '@/giris/oturum';
import type { Gorunum } from '@/giris/servis';
import { telefonaGonderilir, telefonuKaydet } from '@/bildirim/telefon';
import { bildirimIzniVar } from '@/izin/cihaz';
import { useIslem } from '@/rezervasyon/islem';
import { Liste } from '@/tasarim/grup';
import { KayitSatiri } from '@/tasarim/form';
import { Adim, AnaDugme, GelistirmeNotu, Hata, Ikincil } from '@/tasarim/parcalar';
import { sor } from '@/tasarim/Popup';
import { SimgeKutu, type SimgeAdi } from '@/tasarim/simge';
import { renk } from '@/tasarim/tema';
import { bildirimServisi } from '@/tesis/veri';

const ORNEKLER: Record<Gorunum, [SimgeAdi, string, string][]> = {
  oyuncu: [
    ['onay', 'Onaylar', 'Rezervasyon, ders ve turnuva kaydı'],
    ['kapali', 'İptal ve değişiklikler', 'Kort, saat ve maç programı'],
    ['gecmis', 'Hatırlatmalar', 'Yaklaşan rezervasyon, ders ve maçlar'],
  ],
  tesis: [
    ['talepler', 'Talepler', 'Yeni rezervasyon ve ders paketi talepleri'],
    ['kapali', 'İptaller', 'Oyuncuların iptal ettiği rezervasyonlar'],
    ['kupa', 'Turnuvalar', 'Yeni kayıtlar ve maç ertelemeleri'],
  ],
  antrenor: [
    ['dersler', 'Dersler', 'Yeni ders, iptal ve kort değişiklikleri'],
    ['gecmis', 'Hatırlatmalar', 'Günün dersleri ve bekleyen katılım bilgileri'],
  ],
  yonetim: [['bina', 'Tesis incelemeleri', 'Yeni ve yeniden gönderilen tesisler']],
};

/** Telefonun kendi izin penceresinden önce gösterilen açıklama. */
export default function BildirimIzni() {
  const { kullanici, gorunum } = useOturum();
  const { bekliyor, hata, calistir } = useIslem();
  if (!kullanici) return null;
  const yaz = (izin: 'verildi' | 'ertelendi') => calistir(async () => {
    await bildirimServisi.izinYaz(kullanici.telefon, izin);
    void telefonuKaydet(kullanici.telefon).catch(() => {});
  }, geriGit, izin === 'verildi' ? 'Bildirim tercihiniz kaydedildi.' : undefined);
  const izinVer = async () => {
    if (await bildirimIzniVar(true)) return yaz('verildi');
    sor('Bildirim izni kapalı', 'Bildirim gönderebilmemiz için telefonunuzun ayarlarından izin vermeniz gerekmektedir.', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Ayarları aç', onPress: () => void Linking.openSettings() },
    ], 'zil');
  };
  return (
    <Adim
      baslik="Gelişmelerden haberdar olunuz"
      aciklama={gorunum === 'oyuncu' ? 'Onay, iptal ve saat değişikliklerini bildirimle iletebilmemiz için izniniz gerekmektedir.' : 'İşlem bekleyen kayıtları ve değişiklikleri bildirimle iletebilmemiz için izniniz gerekmektedir.'}
      ust={<View style={{ marginTop: 24, marginBottom: 20 }}><SimgeKutu ad="zil" boy={76} zemin={renk.lime} /></View>}
      alt={
        <View style={{ gap: 10 }}>
          <Hata metin={hata} />
          <AnaDugme ad="Bildirimlere izin ver" bekliyor={bekliyor} bas={izinVer} />
          <Ikincil ad="Şimdi değil" bas={() => yaz('ertelendi')} />
        </View>
      }>
      <Liste>
        {ORNEKLER[gorunum].map(([simge, ad, not]) => <KayitSatiri key={ad} simge={simge} ad={ad} not={not} />)}
      </Liste>
      {!telefonaGonderilir && <GelistirmeNotu metin="Geliştirme sürümü: tercihiniz kaydedilir, telefona bildirim gönderilmez" />}
    </Adim>
  );
}
