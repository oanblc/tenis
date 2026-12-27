import { ODEMELER, type Odeme } from '@/ders/kurallar';
import { Bolum, Cipler } from '@/tasarim/form';

const SONRA = 'sonra';

export function OdemeSecimi({ odeme, sec }: { odeme: Odeme | null; sec: (o: Odeme | null) => void }) {
  return (
    <Bolum ad="Ödeme" not={odeme ? undefined : 'Paket kullanıma açılır, ödeme bekleniyor olarak görünür.'}>
      <Cipler
        secenekler={[...ODEMELER.map((o) => ({ deger: o as string, ad: o })), { deger: SONRA, ad: 'Daha sonra alınacak' }]}
        secili={[odeme ?? SONRA]}
        sec={(x) => sec(ODEMELER.find((o) => o === x) ?? null)}
      />
    </Bolum>
  );
}
