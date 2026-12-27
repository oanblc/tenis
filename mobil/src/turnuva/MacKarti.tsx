import { SkorKarti } from '@/mac/SkorKarti';
import { renk } from '@/tasarim/tema';
import { gunAdi, saatYaz } from '@/tesis/saat';

import { macAdi, macBasi, type MacYeri, type TurnuvaMaci } from './maclar';

export const yerYaz = (y: MacYeri, simdi: number) => `${gunAdi(y.gun, simdi)} ${saatYaz(y.saat)}, ${y.kortAd}`;
/** Önceki turu bitmemiş maçta oyuncunun yerine nereden geleceği yazılır. */
export function oyuncuAdi(m: TurnuvaMaci, yan: 0 | 1, adlar: Record<string, string>): string {
  const id = m.oyuncular[yan];
  return id !== null ? (adlar[id] ?? 'Oyuncu') : `${macAdi({ tur: m.tur * 2, grup: 0, sira: m.sira * 2 + yan })} galibi`;
}

type Ozellik = { m: TurnuvaMaci; adlar: Record<string, string>; simdi: number; kendi?: string; /** Kategori gibi ek bilgi. */ ek?: string; /** Listelerde yer ve saat üst satıra yazılır; gün başlıkta geçiyorsa yinelenmez. */ liste?: 'gunlu' | 'gunsuz'; bas?: () => void };

export function MacKarti({ m, adlar, simdi, kendi, ek, liste, bas }: Ozellik) {
  const basi = macBasi(m);
  const bekler = !m.sonuc && basi !== null && simdi >= basi;
  const durum = m.sonuc ? (m.sonuc.hukmen ? 'Hükmen' : 'Sonuçlandı') : bekler ? 'Sonuç bekleniyor' : m.degisiklik ? 'Saati değişti' : null;
  const yer = m.yer ? yerYaz(m.yer, simdi) : m.sonuc ? 'Oynanmadı' : m.oyuncular.includes(null) ? 'Oyuncular belli olduğunda planlanır' : 'Saati belirlenecek';
  const kisaYer = m.yer ? (liste === 'gunsuz' ? `${saatYaz(m.yer.saat)}, ${m.yer.kortAd}` : yer) : null;
  // Yeri belli olmayan maçın neden beklediği listede de yazılır.
  const ustte = liste !== undefined && kisaYer !== null;
  const adlari = [oyuncuAdi(m, 0, adlar), oyuncuAdi(m, 1, adlar)];
  const skor = m.sonuc?.setler.map((x) => x.join('-')).join(', ');
  const etiket = [macAdi(m), ek, adlari.join(' ile '), yer, durum, m.sonuc && m.sonuc.kazanan !== null && `Kazanan: ${adlari[m.sonuc.kazanan]}, ${skor}`].filter(Boolean).join(', ');
  const benim = kendi !== undefined && m.oyuncular.includes(kendi);
  const zemin = benim && !m.sonuc ? renk.lime : !benim && ((!m.sonuc && !m.yer && !m.oyuncular.includes(null)) || (bas && bekler)) ? renk.bekleme : undefined;
  return (
    <SkorKarti
      ust={[ustte && kisaYer, ek, macAdi(m)].filter(Boolean).join(', ')}
      durum={durum && !(ustte && durum === 'Sonuçlandı') ? { ad: durum, renk: durum === 'Saati değişti' && !zemin ? renk.bekleme : undefined } : null}
      oyuncular={adlari.map((ad, i) => ({ ad, belirsiz: m.oyuncular[i] === null }))}
      setler={m.sonuc?.setler ?? []}
      kazanan={m.sonuc?.kazanan ?? null}
      alt={ustte ? undefined : { simge: 'takvim', metin: yer }}
      zemin={zemin}
      etiket={etiket}
      bas={bas}
    />
  );
}
