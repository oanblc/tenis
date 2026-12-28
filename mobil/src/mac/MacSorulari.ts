import { useEffect } from 'react';

import { kisaAd } from '@/rakip/kurallar';
import { islemHatasi } from '@/rezervasyon/islem';
import { bildir, sor } from '@/tasarim/Popup';
import { macServisi } from '@/tesis/veri';

import type { MacGorunumu } from './kurallar';

/** Sorulmuş sorular; sayfa yeniden açılınca yinelenmez. */
const soruldu = new Set<string>();

/**
 * Kodla katılan kişinin rakip olup olmadığı maçı başlatana, adının yayınlanması ise rakibin kendisine sorulur.
 * acik: rakip bilgisi ve yayın tercihi hâlâ değiştirilebiliyor.
 */
export function useMacSorulari({ m, telefon, ad, acik, tazele }: { m: MacGorunumu; telefon: string; /** Görüntüleyen kişinin adı. */ ad: string; acik: boolean; tazele: () => void }) {
  const rakipAranir = acik && m.sahibi && !m.sirali && !m.rakipBelirli;
  const katilan = rakipAranir ? m.yonetim?.katilanlar.find((k) => !soruldu.has(`${m.id}:${k.no}`)) : undefined;
  useEffect(() => {
    if (!katilan) return;
    soruldu.add(`${m.id}:${katilan.no}`);
    const evet = () => macServisi.rakipBelirle(telefon, m.id, katilan.no).then(() => bildir('Rakibiniz belirlendi.'), (e) => bildir(islemHatasi(e))).finally(tazele);
    sor(`${katilan.ad} maça katıldı`, 'Bu kişi rakibiniz mi? Skorda kayıtlı adı gösterilir ve maçın sonucu onayına sunulur.', [
      { text: 'Hayır, izleyici', style: 'cancel' },
      { text: 'Evet, rakibim', onPress: () => void evet() },
    ]);
  }, [katilan?.no]);

  const yayin = m.yayin;
  // İzin vermiş kişi yayını sonradan kapattıysa yeniden sorulmaz.
  if (yayin?.ben) soruldu.add(`${m.id}:yayin`);
  const izinAranir = acik && !m.sahibi && !m.sirali && m.rakibi && Boolean(yayin?.diger) && !yayin?.ben;
  useEffect(() => {
    if (!izinAranir || soruldu.has(`${m.id}:yayin`)) return;
    soruldu.add(`${m.id}:yayin`);
    const yayinla = () => macServisi.yayinla(telefon, m.id, true).then(() => bildir('Adınız yayınlanmaktadır.'), (e) => bildir(islemHatasi(e))).finally(tazele);
    sor('Adınız yayınlansın mı?', `${m.oyuncular[0]}, bu maçın skorunu web sitesinde ve uygulamada yayınlamaktadır. İzin verirseniz adınız “${kisaAd(ad)}” olarak görünür.`, [
      { text: 'Gizli kalsın', style: 'cancel' },
      { text: 'Yayınla', onPress: () => void yayinla() },
    ]);
  }, [izinAranir]);
}
