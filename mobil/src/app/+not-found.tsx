import { anaSayfayaGit, geriGit } from '@/tasarim/geri';
import { Adim, Durum } from '@/tasarim/parcalar';

/** Geçersiz bir bağlantı açıldığında. */
export default function SayfaBulunamadi() {
  return (
    <Adim baslik="Sayfa bulunamadı" aciklama="" geri={geriGit}>
      <Durum baslik="Bu bağlantı geçerli değil" metin="Açmak istediğiniz sayfa kaldırılmış veya bağlantı hatalı olabilir." dugme="Ana sayfaya dön" bas={anaSayfayaGit} />
    </Adim>
  );
}
