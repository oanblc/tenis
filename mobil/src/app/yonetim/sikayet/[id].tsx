import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { sonYaz } from '@/bildirim/kurallar';
import { useOturum } from '@/giris/oturum';
import { useIslem } from '@/rezervasyon/islem';
import { EN_KISA_ACIKLAMA, EN_UZUN_ACIKLAMA, KARARLAR, KARAR_ADI, nedenAdi, type Karar, type SikayetAyrintisi } from '@/sikayet/kurallar';
import { sormadanCik, useAltSayfa } from '@/tasarim/ayrilma';
import { BilgiKutusu } from '@/tasarim/BilgiKutusu';
import { Bolum, SecimListesi } from '@/tasarim/form';
import { geriGit } from '@/tasarim/geri';
import { Adim, AnaDugme, Durum, Hata, Ikincil, MetinAlani } from '@/tasarim/parcalar';
import { sor } from '@/tasarim/Popup';
import { gunParcala, saatYaz } from '@/tesis/saat';
import { sikayetPaneli, useVeri } from '@/tesis/veri';

export default function SikayetIncelemesi() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const telefon = useOturum().kullanici?.telefon ?? '';
  const { veri, hata, yenile, tazele } = useVeri(`sikayet-inceleme:${telefon}:${id}`, () => sikayetPaneli.getir(telefon, id));
  if (veri) return <Inceleme s={veri} telefon={telefon} tazele={tazele} />;
  return (
    <Adim baslik="Şikâyet incelemesi" aciklama="" geri={geriGit}>
      {hata ? <Durum baslik="Şikâyet yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} /> : veri === null ? <Durum baslik="Şikâyet bulunamadı" metin="İnceleme listesinde bu kayıt bulunmamaktadır." dugme="Geri dön" bas={geriGit} /> : <Durum />}
    </Adim>
  );
}

const PROFIL_ADI: Record<SikayetAyrintisi['profil'], string> = { acik: 'Kullanımda', kapali: 'Yönetim tarafından kapatıldı', yok: 'Hesap silindi' };

function Inceleme({ s, telefon, tazele }: { s: SikayetAyrintisi; telefon: string; tazele: () => void }) {
  const { bekliyor, hata, setHata, calistir } = useIslem();
  /** null değilse karar veriliyor. */
  const [k, setK] = useState<{ karar: Karar | ''; aciklama: string } | null>(null);
  const altKapat = useAltSayfa(k !== null, Boolean(k && (k.karar || k.aciklama.trim())), () => {
    setHata('');
    setK(null);
  });

  if (k) {
    const { karar, aciklama } = k;
    const metinli = karar === 'uyari' || karar === 'kapat';
    const uygula = () => karar !== '' && calistir(() => sikayetPaneli.sonuclandir(telefon, s.id, karar, aciklama), sormadanCik, 'Şikâyet sonuçlandırıldı.');
    const bas = () =>
      karar !== 'kapat' ? uygula() : sor('Profili kapat', `${s.edilen} oyuncu listesinden kaldırılır ve bekleyen teklifleri kapatılır. Kesinleşmiş maçları değişmez.`, [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Profili kapat', style: 'destructive', onPress: uygula },
      ]);
    return (
      <Adim
        baslik="Karar"
        aciklama={`${s.edilen} hakkındaki şikâyetin sonucu`}
        geri={altKapat}
        alt={<><Hata metin={hata} /><AnaDugme ad="Kararı uygula" simge="onay" pasif={karar === '' || (metinli && aciklama.trim().length < EN_KISA_ACIKLAMA)} bekliyor={bekliyor} bas={bas} /></>}>
        <Bolum ad="Karar seçimi">
          <SecimListesi secenekler={KARARLAR.filter((x) => x.deger === 'gecersiz' || (s.profil !== 'yok' && (x.deger === 'kapat' || s.profil === 'acik')))} secili={karar} sec={(x) => x !== '' && setK({ ...k, karar: x })} />
        </Bolum>
        {metinli && (
          <Bolum ad="Oyuncuya iletilecek açıklama" not="Şikâyet eden kişiyi belli edecek bilgi yazmayınız.">
            <MetinAlani ad="Açıklama" value={aciklama} onChangeText={(x) => setK({ ...k, aciklama: x })} maxLength={EN_UZUN_ACIKLAMA} multiline scrollEnabled={false} />
          </Bolum>
        )}
      </Adim>
    );
  }

  const acSor = () =>
    sor('Profili yeniden aç', `${s.edilen} yeniden rakip arayabilir ve maç teklifi gönderebilir.`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Profili aç', onPress: () => calistir(() => sikayetPaneli.profilAc(telefon, s.id).finally(tazele), undefined, 'Oyuncu profili yeniden açıldı.') },
    ]);
  const acilabilir = s.karar?.tur === 'kapat' && s.profil === 'kapali';
  return (
    <Adim
      baslik={s.edilen}
      aciklama={nedenAdi(s.neden)}
      geri={geriGit}
      alt={!s.karar || acilabilir ? <><Hata metin={hata} />{s.karar ? <Ikincil ad="Profili yeniden aç" bas={acSor} /> : <AnaDugme ad="Karar ver" bas={() => setK({ karar: '', aciklama: '' })} />}</> : undefined}>
      {s.karar && <Bolum ad="Karar"><BilgiKutusu metin={s.karar.aciklama || undefined} satirlar={[['Sonuç', KARAR_ADI[s.karar.tur]], ['Tarih', sonYaz(s.karar.zaman)]]} /></Bolum>}
      <Bolum ad="Şikâyet">
        <BilgiKutusu
          metin={s.aciklama || undefined}
          satirlar={[
            ['Şikâyet eden', s.sikayetci],
            ['Tarih', sonYaz(s.zaman)],
            ['Son ortak maç', s.sonMac ? `${gunParcala(s.sonMac.gun).kisaTarih} ${saatYaz(s.sonMac.saat)}, ${s.sonMac.tesisAd}` : 'Bulunmuyor'],
          ]}
        />
      </Bolum>
      <Bolum ad="Şikâyet edilen oyuncu">
        <BilgiKutusu
          satirlar={[
            ['Profil', PROFIL_ADI[s.profil]],
            ['Diğer şikâyetler', String(s.gecmis.sikayet)],
            ['Önceki uyarılar', String(s.gecmis.uyari)],
          ]}
        />
      </Bolum>
      {s.tanitim !== '' && <Bolum ad="Tanıtım yazısı"><BilgiKutusu metin={s.tanitim} satirlar={[]} /></Bolum>}
      {s.notlar.length > 0 && <Bolum ad="Şikâyet edene gönderdiği notlar">{s.notlar.map((n, i) => <BilgiKutusu key={i} metin={n} satirlar={[]} />)}</Bolum>}
    </Adim>
  );
}
