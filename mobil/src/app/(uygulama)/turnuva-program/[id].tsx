import { router, useLocalSearchParams } from 'expo-router';

import { geriGit } from '@/tasarim/geri';
import { useOturum } from '@/giris/oturum';
import { Adim, Durum } from '@/tasarim/parcalar';
import { turnuvaServisi, useSimdi, useVeri } from '@/tesis/veri';
import { yani } from '@/turnuva/maclar';
import { Program } from '@/turnuva/Program';

export default function OyuncuProgrami() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const telefon = useOturum().kullanici?.telefon ?? '';
  const simdi = useSimdi();
  const { veri: x, hata, yenile } = useVeri(`turnuva:${telefon}:${id}`, () => turnuvaServisi.getir(telefon, id));
  const benim = x?.kendi?.id;
  return (
    <Adim baslik="Maç programı" aciklama={x?.turnuva.ad ?? ''} geri={geriGit}>
      {x === null && !hata ? (
        <Durum baslik="Turnuva bulunamadı" metin="Görüntülemek istediğiniz turnuva yayında değildir." dugme="Geri dön" bas={geriGit} />
      ) : hata ? (
        <Durum baslik="Maç programı yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : !x ? (
        <Durum />
      ) : x.maclar.length === 0 ? (
        <Durum baslik="Maç programı yayımlanmadı" metin="Gruplar ve maç saatleri tesis tarafından yayımlandığında bu ekranda gösterilir." />
      ) : (
        <Program
          t={x.turnuva}
          maclar={x.maclar}
          adlar={x.adlar}
          cekilenler={x.cekilenler}
          simdi={simdi}
          kendi={benim}
          ilkKategori={x.kendi?.kategoriId}
          bas={(m) => {
            if (benim && yani(m, benim) !== null) router.push({ pathname: '/turnuva-maci/[id]', params: { id: m.id } });
          }}
          elemeYok={(k) => <Durum baslik="Eleme tablosu oluşturulmadı" metin={`${k.ad} kategorisinin grup maçları tamamlandığında eleme eşleşmeleri bu bölümde gösterilir.`} />}
        />
      )}
    </Adim>
  );
}
