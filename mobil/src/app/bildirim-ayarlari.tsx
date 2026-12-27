import { router } from 'expo-router';

import { geriGit } from '@/tasarim/geri';
import { AYARLAR, type Grup } from '@/bildirim/kurallar';
import { telefonaGonderilir } from '@/bildirim/telefon';
import { useOturum } from '@/giris/oturum';
import { islemHatasi } from '@/rezervasyon/islem';
import { AcKapa, Bolum, KayitSatiri, SatirDugme } from '@/tasarim/form';
import { Adim, Durum, GelistirmeNotu } from '@/tasarim/parcalar';
import { sor } from '@/tasarim/Popup';
import { renk } from '@/tasarim/tema';
import { bildirimServisi, useVeri } from '@/tesis/veri';

export default function BildirimAyarlari() {
  const { kullanici, gorunum } = useOturum();
  const telefon = kullanici?.telefon ?? '';
  const { veri, hata, yenile, tazele } = useVeri(`bildirim-ayar:${telefon}`, () => bildirimServisi.ayar(telefon));
  const { kapatilabilen, herZaman } = AYARLAR[gorunum];
  const degis = (grup: Grup, acik: boolean) => bildirimServisi.grupYaz(telefon, grup, acik).then(tazele, (e) => sor('İşleminiz tamamlanamadı', islemHatasi(e)));
  return (
    <Adim baslik="Bildirim ayarları" aciklama={kapatilabilen.length > 0 ? 'Kapattığınız bildirimler telefonunuza gönderilmez, uygulamadaki bildirim listesinde yer almaya devam eder.' : 'Telefon izninizi ve size gönderilen bildirimleri bu sayfadan inceleyebilirsiniz.'} geri={geriGit}>
      {hata ? (
        <Durum baslik="Bildirim ayarları yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : !veri ? (
        <Durum />
      ) : (
        <>
          <Bolum ad="Telefon izni">
            {veri.izin === 'verildi' ? (
              <KayitSatiri simge="zil" ad="Bildirimlere izin verildi" not="İzni telefonunuzun ayarlarından değiştirebilirsiniz." />
            ) : (
              <SatirDugme simge="zil" zemin={renk.bekleme} ad="Bildirimlere izin verilmedi" not="İzin verene kadar telefonunuza bildirim gönderilmez." bas={() => router.push('/bildirim-izni')} />
            )}
          </Bolum>
          {kapatilabilen.length > 0 && (
            <Bolum ad="Tercihinize bağlı bildirimler">
              {kapatilabilen.map(({ grup, ad, not }) => <AcKapa key={grup} ad={ad} not={not} acik={!veri.kapali.includes(grup)} degis={(acik) => degis(grup, acik)} />)}
            </Bolum>
          )}
          <Bolum ad="İletişim izni">
            <AcKapa ad="Duyuru ve kampanyalar" not="Etkinlik ve kampanyalar SMS ile iletilir." acik={veri.iletisim?.onay ?? false} degis={(onay) => bildirimServisi.iletisimYaz(telefon, onay).then(tazele, (e) => sor('İşleminiz tamamlanamadı', islemHatasi(e)))} />
          </Bolum>
          <Bolum ad="Her zaman gönderilenler" not={gorunum === 'oyuncu' ? 'Planınızı etkileyen bildirimler kapatılamaz.' : 'İşleminizi veya programınızı etkileyen bildirimler kapatılamaz.'}>
            {herZaman.map(({ simge, ad, not }) => <KayitSatiri key={ad} simge={simge} ad={ad} not={not} />)}
          </Bolum>
          {!telefonaGonderilir && <GelistirmeNotu metin="Geliştirme sürümü: tercihleriniz kaydedilir, telefona bildirim gönderilmez" />}
        </>
      )}
    </Adim>
  );
}
