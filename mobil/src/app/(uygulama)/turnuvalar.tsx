import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { geriGit } from '@/tasarim/geri';
import { useOturum } from '@/giris/oturum';
import { ayniIl } from '@/konum/iller';
import { useKonum } from '@/konum/Konum';
import { Bolum, SatirDugme } from '@/tasarim/form';
import { Adim, Durum } from '@/tasarim/parcalar';
import { renk } from '@/tasarim/tema';
import { gunParcala } from '@/tesis/saat';
import { turnuvaServisi, useSimdi, useVeri } from '@/tesis/veri';
import { BASVURU_DURUM_ADI, TURNUVA_DURUM_ADI, etkin, tarihYaz, turnuvaDurumu, type TurnuvaGorunumu } from '@/turnuva/kurallar';
import { yerYaz } from '@/turnuva/MacKarti';
import { macBasi, yani } from '@/turnuva/maclar';

export default function Turnuvalar() {
  const telefon = useOturum().kullanici?.telefon ?? '';
  const simdi = useSimdi();
  const { il } = useKonum();
  /** Tesis sayfasından gelindiğinde yalnızca o tesisin turnuvaları listelenir. */
  const { tesis } = useLocalSearchParams<{ tesis?: string }>();
  const { veri, hata, yenile } = useVeri(`turnuvalar:${telefon}`, () => turnuvaServisi.listele(telefon));
  const liste = veri?.filter((x) => !tesis || x.turnuva.tesisId === tesis);
  const gecmis = (x: TurnuvaGorunumu) => ['bitti', 'iptal'].includes(turnuvaDurumu(x.turnuva, simdi, x.maclar));
  const kayitli = liste?.filter((x) => x.kendi && etkin(x.kendi)) ?? [];
  const benim = kayitli.filter((x) => !gecmis(x));
  const eski = kayitli.filter(gecmis);
  const diger = liste?.filter((x) => !kayitli.includes(x) && !gecmis(x) && (tesis || !il || ayniIl(x.yer.sehir, il))) ?? [];
  const satir = ({ turnuva: t, yer, kendi, maclar }: TurnuvaGorunumu) => {
    const durum = turnuvaDurumu(t, simdi, maclar);
    const oynanacak = kendi && !t.iptal ? maclar.filter((m) => m.yer && !m.sonuc && yani(m, kendi.id) !== null).sort((a, b) => macBasi(a)! - macBasi(b)!) : [];
    const siradaki = oynanacak.find((m) => simdi < macBasi(m)!) ?? oynanacak.at(-1);
    return (
      <SatirDugme
        key={t.id}
        simge="kupa"
        ad={t.ad}
        etiket={t.iptal ? { ad: 'İptal edildi', zemin: renk.bekleme } : undefined}
        not={`${yer.tesisAd}, ${tarihYaz(t)}${t.iptal ? '' : `\n${siradaki?.yer ? `${simdi < macBasi(siradaki)! ? 'Sıradaki maç' : 'Sonucu beklenen maç'}: ${yerYaz(siradaki.yer, simdi)}` : kendi && etkin(kendi) && !t.iptal ? `Kaydınız: ${BASVURU_DURUM_ADI[kendi.durum].toLocaleLowerCase('tr')}` : durum === 'kayit' ? `Son kayıt günü: ${gunParcala(t.sonKayit).kisaTarih}` : TURNUVA_DURUM_ADI[durum]}`}`}
        zemin={kendi?.durum === 'onayli' && !t.iptal ? renk.lime : undefined}
        bas={() => router.push({ pathname: '/turnuva/[id]', params: { id: t.id } })}
      />
    );
  };
  return (
    <Adim baslik="Turnuvalar" aciklama="" geri={geriGit}>
      {hata ? (
        <Durum baslik="Turnuvalar yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : !veri ? (
        <Durum />
      ) : kayitli.length + diger.length === 0 ? (
        <Durum simge="kupa" baslik="Yayında turnuva bulunmuyor" {...(il && !tesis ? { metin: `${il} ilindeki tesislerin yayımladığı turnuvalar bu bölümde listelenir.`, dugme: 'İli değiştir', bas: () => router.push('/il-sec') } : { metin: 'Tesislerin yayımladığı turnuvalar bu bölümde listelenir.' })} />
      ) : (
        <View>
          {benim.length > 0 && <Bolum ad="Kayıtlı olduğunuz turnuvalar">{benim.map(satir)}</Bolum>}
          {diger.length > 0 && <Bolum ad={benim.length > 0 ? 'Diğer turnuvalar' : il && !tesis ? `${il} ilindeki turnuvalar` : 'Tüm turnuvalar'}>{diger.map(satir)}</Bolum>}
          {eski.length > 0 && <Bolum ad="Geçmiş turnuvalarınız">{eski.map(satir)}</Bolum>}
        </View>
      )}
    </Adim>
  );
}
