import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { useOturum } from '@/giris/oturum';
import { sunucuda } from '@/sunucu/kimlik';
import { TeklifSatiri } from '@/rakip/TeklifSatiri';
import { seviyeAdi, teklifDurumu, uygunOyuncular, vakitYaz, type OyuncuKarti, type OyuncuProfili } from '@/rakip/kurallar';
import { Bolum, Bolumler, Cipler, KayitSatiri, SatirDugme } from '@/tasarim/form';
import { geriGit } from '@/tasarim/geri';
import { Adim, AnaDugme, BaslikDugmesi, Durum, GelistirmeNotu } from '@/tasarim/parcalar';
import { rakipServisi, useSimdi, useVeri } from '@/tesis/veri';

type Bolumu = 'oyuncular' | 'teklifler';

export default function RakipBul() {
  const telefon = useOturum().kullanici?.telefon ?? '';
  const simdi = useSimdi(15_000);
  const { bolum: istenen } = useLocalSearchParams<{ bolum?: Bolumu }>();
  const [bolum, setBolum] = useState<Bolumu>(istenen ?? 'oyuncular');
  useEffect(() => {
    if (istenen) setBolum(istenen);
  }, [istenen]);
  const { veri, hata, yenile } = useVeri(`rakip:${telefon}`, async () => {
    const [profil, oyuncular, teklifler] = await Promise.all([rakipServisi.profil(telefon), rakipServisi.oyuncular(telefon), rakipServisi.teklifler(telefon)]);
    return { profil, oyuncular, teklifler };
  });

  if (!veri) {
    return (
      <Adim baslik="Rakip bul" aciklama="" geri={geriGit}>
        {hata ? <Durum baslik="Oyuncular yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} /> : <Durum />}
      </Adim>
    );
  }
  const { profil, oyuncular, teklifler } = veri;
  const profile = () => router.push({ pathname: '/oyuncu-profili', params: profil ? {} : { rakip: '1' } });
  if (!profil) {
    return (
      <Adim baslik="Rakip bul" aciklama="" geri={geriGit} alt={<AnaDugme ad="Oyuncu profili oluştur" bas={profile} />}>
        <Bolum ad="Nasıl işler?">
          <KayitSatiri simge="hesap" ad="Oyuncu profilinizi oluşturunuz" not="Seviye, ilçe ve uygun zamanlar" />
          <KayitSatiri simge="kisiler" ad="Rakibinizi seçiniz" not="Size uygun oyuncular başta listelenir." />
          <KayitSatiri simge="bina" ad="Tesisi ve saati belirleyiniz" not="Teklif, seçtiğiniz kort için gönderilir." />
          <KayitSatiri simge="top" ad="Maçınızı oynayınız" not="Teklif kabul edildiğinde kort adınıza ayrılır." />
        </Bolum>
      </Adim>
    );
  }
  const yanitBekleyen = teklifler.filter((t) => t.gelen && teklifDurumu(t, simdi) === 'bekliyor');
  return (
    <Adim baslik="Rakip bul" aciklama="" geri={geriGit} sag={<BaslikDugmesi ad="Oyuncu profilim" simge="hesap" bas={() => router.push('/profilim')} />}>
      <View style={{ gap: 16 }}>
        <Bolumler secenekler={[{ deger: 'oyuncular', ad: 'Oyuncular' }, { deger: 'teklifler', ad: yanitBekleyen.length > 0 ? `Teklifler (${yanitBekleyen.length})` : 'Teklifler' }]} secili={bolum} sec={setBolum} />
        {bolum === 'oyuncular' ? <Oyuncular profil={profil} liste={oyuncular} profile={profile} /> : teklifler.length === 0 ? (
          <Durum simge="top" baslik="Maç teklifiniz bulunmuyor" metin="Gönderdiğiniz ve aldığınız teklifler bu bölümde listelenir." />
        ) : (
          <View>
            {[
              { ad: 'Yanıtınızı bekleyenler', l: yanitBekleyen },
              { ad: 'Yanıt beklediğiniz teklifler', l: teklifler.filter((t) => !t.gelen && teklifDurumu(t, simdi) === 'bekliyor') },
              { ad: 'Sonuçlanan teklifler', l: teklifler.filter((t) => teklifDurumu(t, simdi) !== 'bekliyor') },
            ].map(({ ad, l }) => l.length > 0 && <Bolum key={ad} ad={ad}>{l.map((t) => <TeklifSatiri key={t.id} t={t} simdi={simdi} />)}</Bolum>)}
          </View>
        )}
      </View>
    </Adim>
  );
}

const YAKIN = 'yakin';
function Oyuncular({ profil, liste, profile }: { profil: OyuncuProfili; liste: OyuncuKarti[]; profile: () => void }) {
  const gercek = Boolean(useOturum().kullanici?.sunucu);
  const [yakin, setYakin] = useState(true);
  const [semt, setSemt] = useState<string | null>(null);
  if (profil.yonetim?.tur === 'kapali') return <Durum simge="kapali" baslik="Oyuncu profiliniz kapatıldı" metin="Platform yönetiminin kararı nedeniyle maç teklifi gönderemez ve alamazsınız." dugme="Açıklamayı görüntüle" bas={profile} />;
  if (!profil.gorunur) return <Durum simge="kapali" baslik="Profiliniz diğer oyunculara kapalı" metin="Maç teklif edebilmek ve teklif alabilmek için profilinizi açmanız gerekmektedir." dugme="Profili düzenle" bas={profile} />;
  const semtler = [...new Set(liste.flatMap((o) => o.semtler))].sort((a, b) => a.localeCompare(b, 'tr'));
  const sonuc = uygunOyuncular(liste, profil, { yakin, semt });
  return (
    <View style={{ gap: 16 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20 }}>
        <Cipler
          secenekler={[{ deger: YAKIN, ad: 'Seviyeme yakın' }, ...semtler.map((x) => ({ deger: x, ad: x }))]}
          secili={[...(yakin ? [YAKIN] : []), ...(semt ? [semt] : [])]}
          sec={(x) => (x === YAKIN ? setYakin(!yakin) : setSemt(x === semt ? null : x))}
        />
      </ScrollView>
      {sonuc.length === 0 ? (
        <Durum simge="arama" baslik="Uygun oyuncu bulunamadı" metin="Seçtiğiniz seviye ve ilçe ölçütlerini kaldırarak yeniden deneyebilirsiniz." dugme="Tüm oyuncuları görüntüle" bas={() => { setYakin(false); setSemt(null); }} />
      ) : (
        <Bolum ad={`${sonuc.length} oyuncu`}>
          {sonuc.map((o) => (
            <SatirDugme key={o.no} kisi ad={o.ad} etiket={{ ad: seviyeAdi(o.seviye) }} not={`${gercek && !sunucuda(o.no) ? 'Örnek, ' : ''}${o.semtler.join(', ')}\n${vakitYaz(o.vakitler)}`} bas={() => router.push({ pathname: '/oyuncu/[no]', params: { no: o.no } })} />
          ))}
        </Bolum>
      )}
      <GelistirmeNotu metin={gercek ? 'Geliştirme sürümü: “Örnek” yazan oyuncular gerçek değildir ve teklifleri yanıtlamaz' : "Geliştirme sürümü: oyuncular örnektir ve teklifleri kendiliğinden yanıtlamaz. Mert Can'a gönderilen teklif, Hesabım sayfasındaki örnek hesaplardan yanıtlanabilir."} />
    </View>
  );
}
