import { AntrenorDersSatiri, ProgramSayfasi } from '@/ders/Program';
import { katilimBekler } from '@/ders/kurallar';
import { acik } from '@/rezervasyon/kurallar';
import { Bolum } from '@/tasarim/form';
import { Durum } from '@/tasarim/parcalar';
import { gunAdi } from '@/tesis/saat';
import { useSimdi } from '@/tesis/veri';

export default function Programim() {
  const simdi = useSimdi();
  return (
    <ProgramSayfasi baslik="Programım">
      {(dersler, tesisli) => {
        const bekleyen = dersler.filter((d) => katilimBekler(d, simdi));
        const yaklasan = dersler.filter((d) => acik(d, simdi) && !d.ders?.katilim && !bekleyen.includes(d));
        const gunler = [...new Set(yaklasan.map((d) => d.gun))];
        return (
          <>
            {bekleyen.length > 0 && (
              <Bolum ad="Katılım bilgisi bekleyenler">
                {bekleyen.map((d) => <AntrenorDersSatiri key={d.id} ders={d} simdi={simdi} tarihli tesisli={tesisli} />)}
              </Bolum>
            )}
            {gunler.map((gun) => {
              const liste = yaklasan.filter((d) => d.gun === gun);
              return (
                <Bolum key={gun} ad={gunAdi(gun, simdi)} not={`${liste.length} ders`}>
                  {liste.map((d) => <AntrenorDersSatiri key={d.id} ders={d} simdi={simdi} tesisli={tesisli} />)}
                </Bolum>
              );
            })}
            {gunler.length === 0 && <Durum simge="takvim" baslik="Yaklaşan dersiniz bulunmuyor" metin="Öğrencileriniz ders ayırdığında dersler burada gün gün listelenir." />}
          </>
        );
      }}
    </ProgramSayfasi>
  );
}
