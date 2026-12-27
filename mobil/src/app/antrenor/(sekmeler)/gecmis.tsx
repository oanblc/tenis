
import { AntrenorDersSatiri, ProgramSayfasi } from '@/ders/Program';
import { katilimBekler } from '@/ders/kurallar';
import { acik } from '@/rezervasyon/kurallar';
import { Liste } from '@/tasarim/grup';
import { Durum } from '@/tasarim/parcalar';
import { useSimdi } from '@/tesis/veri';

export default function GecmisDersler() {
  const simdi = useSimdi();
  return (
    <ProgramSayfasi baslik="Geçmiş dersler">
      {(dersler, tesisli) => {
        const gecmis = dersler.filter((d) => !katilimBekler(d, simdi) && (!acik(d, simdi) || d.ders?.katilim)).reverse();
        return gecmis.length === 0 ? (
          <Durum simge="gecmis" baslik="Geçmiş dersiniz bulunmuyor" metin="Tamamlanan ve iptal edilen dersleriniz burada listelenir." />
        ) : (
          <Liste>{gecmis.map((d) => <AntrenorDersSatiri key={d.id} ders={d} simdi={simdi} tarihli tesisli={tesisli} />)}</Liste>
        );
      }}
    </ProgramSayfasi>
  );
}
