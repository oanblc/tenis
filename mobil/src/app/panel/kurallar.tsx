import { useState } from 'react';

import { useDegisti } from '@/tasarim/ayrilma';
import { geriGit } from '@/tasarim/geri';
import { TesisleAc, useAyarKaydet } from '@/panel/ayar';
import { OnayAlani, SaatAlanlari } from '@/panel/TesisAlanlari';
import { EN_AZ_DERS_IPTAL, EN_COK_SURE, bitisi } from '@/rezervasyon/kurallar';
import { islemHatasi } from '@/rezervasyon/islem';
import { Bolum, Sayac, SecimListesi } from '@/tasarim/form';
import { Adim, AnaDugme, Hata } from '@/tasarim/parcalar';
import { sor } from '@/tasarim/Popup';
import { aralikYaz, gunParcala, saatYaz } from '@/tesis/saat';
import type { Tesis } from '@/tesis/tipler';
import { panelServisi } from '@/tesis/veri';

const SURELER = Array.from({ length: EN_COK_SURE }, (_, i) => i + 1);
/** Bir günde ayrılabilecek saatlerin tamamı. */
const SINIRSIZ = 24;
/** Uyarıda adıyla yazılan en fazla kayıt. */
const EN_COK_SATIR = 4;

export default function Kurallar() {
  return <TesisleAc baslik="Rezervasyon kuralları">{(tesis) => <Form tesis={tesis} />}</TesisleAc>;
}

function Form({ tesis }: { tesis: Tesis }) {
  const [a, setA] = useState({
    onay: tesis.onay, acilis: tesis.acilis, kapanis: tesis.kapanis, aksam: tesis.aksam,
    yanitDakika: tesis.yanitDakika, yetismeyen: tesis.yetismeyen ?? 'bekle', acikSinir: tesis.acikSinir, enAzSure: tesis.enAzSure, gunlukSinir: tesis.gunlukSinir, iptalSaat: tesis.iptalSaat, dersIptalSaat: tesis.dersIptalSaat,
  });
  const degis = (yeni: Partial<typeof a>) => setA((x) => ({ ...x, ...yeni }));
  // Onay gerektiren ilk saat açılışa yeterince uzaksa her talep yetişir, seçim gerekmez.
  const yetismeyebilir = a.onay !== 'otomatik' && (a.onay === 'onayli' ? a.acilis : a.aksam) < a.acilis + a.yanitDakika / 60;
  const degisti = useDegisti(a);
  const { bekliyor, hata, setHata, kaydet } = useAyarKaydet();
  /** Çalışma saatleri kısalınca dışarıda kalacak kayıtlar kaydetmeden önce gösterilir. */
  const kaydetSor = async () => {
    try {
      const disarida = await panelServisi.saatDisi(tesis.id, a.acilis, a.kapanis);
      if (disarida.length === 0) return void kaydet(a);
      const satirlar = disarida.slice(0, EN_COK_SATIR).map((x) => `${gunParcala(x.gun).kisaTarih} ${aralikYaz(x.saat, bitisi(x))}, ${x.kortAd}: ${x.ad}`);
      if (disarida.length > EN_COK_SATIR) satirlar.push(`ve ${disarida.length - EN_COK_SATIR} kayıt daha`);
      sor('Çalışma saatleri dışında kalan kayıtlar var', `${satirlar.join('\n')}\n\nBu kayıtlar geçerliliğini korur. Dilerseniz takvimden iptal edebilirsiniz.`, [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Yine de kaydet', onPress: () => void kaydet(a) },
      ]);
    } catch (e) {
      setHata(islemHatasi(e));
    }
  };

  return (
    <Adim
      baslik="Rezervasyon kuralları"
      aciklama="Değişiklikler yeni rezervasyonlara uygulanır. Mevcut rezervasyonların koşulları korunur."
      geri={geriGit}
      alt={
        <>
          <Hata metin={hata} />
          <AnaDugme simge="onay" ad="Değişiklikleri kaydet" pasif={!degisti} bekliyor={bekliyor} bas={kaydetSor} />
        </>
      }>
      <Bolum ad="Onay yöntemi">
        <OnayAlani onay={a.onay} aksam={a.aksam} sec={(onay) => degis({ onay })} />
        {a.onay !== 'otomatik' && (
          <Sayac ad="Yanıt süresi" not="Süre yalnızca tesisin açık olduğu saatlerde işler. Süresi içinde yanıtlanmayan talep kapatılır." degerler={[15, 30, 45, 60, 90, 120]} deger={a.yanitDakika} yaz={(n) => `${n} dk`} degis={(yanitDakika) => degis({ yanitDakika })} />
        )}
      </Bolum>
      {yetismeyebilir && (
        <Bolum ad="Açılış saatine yakın talepler" not={`Tesisiniz kapalıyken gönderilen ve ${saatYaz(a.acilis)} açılışından sonra yanıt süresi tamamlanmadan başlayacak rezervasyonlar için geçerlidir.`}>
          <SecimListesi
            secenekler={[
              { deger: 'bekle', ad: 'Onayımı beklesin', not: 'Rezervasyon saatine kadar yanıtlanmayan talep kapatılır.' },
              { deger: 'onayla', ad: 'Otomatik onaylansın', not: 'Rezervasyon, onayınız beklenmeden kesinleşir.' },
            ]}
            secili={a.yetismeyen}
            sec={(yetismeyen) => degis({ yetismeyen })}
          />
        </Bolum>
      )}
      <SaatAlanlari a={a} degis={degis} />
      <Bolum ad="Kiralama süresi" not={`Uygulamadan gönderilen istekler için geçerlidir. Tek istekte en fazla ${EN_COK_SURE} saat kiralanabilir.`}>
        <Sayac ad="En az süre" not={a.enAzSure === 1 ? 'Müşteri tek saat kiralayabilir.' : `İki rezervasyon arasında kalan ${a.enAzSure} saatten kısa boşluklar uygulamadan kiralanamaz.`} degerler={SURELER} deger={a.enAzSure} yaz={(n) => `${n} saat`} degis={(enAzSure) => degis({ enAzSure, gunlukSinir: Math.max(a.gunlukSinir, enAzSure) })} />
        <Sayac ad="Günlük sınır" not={a.gunlukSinir === SINIRSIZ ? 'Müşterinin aynı güne ayırabileceği toplam süre sınırlanmaz.' : 'Bir müşterinin aynı güne ayırabileceği toplam kort süresi.'} degerler={[1, 2, 3, 4, 5, 6, SINIRSIZ].filter((n) => n >= a.enAzSure)} deger={a.gunlukSinir} yaz={(n) => (n === SINIRSIZ ? 'Yok' : `${n} saat`)} degis={(gunlukSinir) => degis({ gunlukSinir })} />
      </Bolum>
      <Bolum ad="Müşteri kuralları">
        <Sayac ad="Rezervasyon sınırı" not="Bir müşterinin aynı anda bulundurabileceği kort rezervasyonu." degerler={[1, 2, 3, 4, 5, 10]} deger={a.acikSinir} yaz={(n) => `${n} adet`} degis={(acikSinir) => degis({ acikSinir })} />
        <Sayac ad="Kort iptal süresi" not={a.iptalSaat === 0 ? 'Müşteri, başlangıç saatine kadar iptal edebilir.' : `Başlangıca ${a.iptalSaat} saatten az kaldığında müşteri iptal edemez.`} degerler={[0, 1, 2, 3, 6, 12, 24, 48]} deger={a.iptalSaat} yaz={(n) => (n === 0 ? 'Yok' : `${n} saat`)} degis={(iptalSaat) => degis({ iptalSaat })} />
        <Sayac ad="Ders iptal süresi" not={`Başlangıca ${a.dersIptalSaat} saatten az kala iptal edilen ders paketten düşülür. En az ${EN_AZ_DERS_IPTAL} saat seçilebilir.`} degerler={[EN_AZ_DERS_IPTAL, 12, 24, 48]} deger={a.dersIptalSaat} yaz={(n) => `${n} saat`} degis={(dersIptalSaat) => degis({ dersIptalSaat })} />
      </Bolum>
    </Adim>
  );
}
