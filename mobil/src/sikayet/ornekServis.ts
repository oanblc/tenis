import { davetliler } from '@/davet/ornekServis';
import type { Depo } from '@/giris/sahteServis';
import { kisaAd, profilAcik } from '@/rakip/kurallar';
import type { Profil, Taraf, Teklif } from '@/rakip/ornekServis';
import { koleksiyon } from '@/rezervasyon/koleksiyon';
import { RezervasyonHatasi, baslangicMs, type Rezervasyon } from '@/rezervasyon/kurallar';
import { yoneticiDenetle } from '@/yonetim/ornekServis';

import { EN_COK_SIKAYET, EN_KISA_ACIKLAMA, EN_UZUN_ACIKLAMA, sikayetHatasi, type Karar, type SikayetNedeni, type SikayetOzeti, type SikayetPaneli, type SikayetServisi } from './kurallar';

export type Sikayet = {
  id: string; sikayetci: Taraf; edilen: Taraf; neden: SikayetNedeni; aciklama: string; tanitim: string; zaman: number;
  karar?: { tur: Karar; aciklama: string; zaman: number };
  /** Kapatılan profilin yeniden açıldığı zaman. */
  acildi?: number;
};

type Ic = {
  depo: Depo;
  simdi: () => number;
  sirayla<T>(is: () => Promise<T>): Promise<T>;
  engelle(telefon: string, no: string): Promise<void>;
  /** Bekleyen teklifleri kapatır; sırayla çalıştırılmaz. */
  teklifleriKapat(no: string): Promise<void>;
  /** Yönetici olmayan kişide hata verir. */
  yetki?(telefon: string): void;
};

const hata = (metin: string) => new RezervasyonHatasi('degistirilemez', metin);
const gecersiz = (metin: string) => new RezervasyonHatasi('gecersiz', metin);
const sade = (metin: string) => metin.trim().replace(/\s+/g, ' ');

export function ornekSikayet({ depo, simdi, sirayla, engelle, teklifleriKapat, yetki = yoneticiDenetle }: Ic): { oyuncu: SikayetServisi; panel: SikayetPaneli } {
  const sikayetler = koleksiyon<Sikayet>(depo, 'sikayet');
  const profiller = koleksiyon<Profil>(depo, 'profil');
  const teklifler = koleksiyon<Teklif>(depo, 'teklif');
  const rezler = koleksiyon<Rezervasyon>(depo, 'rez2');

  const aradakiler = async (a: string, b: string) => (await teklifler.hepsi({ no: a })).filter((t) => (t.gonderen.no === a && t.alan.no === b) || (t.gonderen.no === b && t.alan.no === a));
  /** Teklifle veya davetle birlikte yer aldıkları, başlangıç saati geçmiş son kort rezervasyonu; iptal edilen rezervasyon sayılmaz. */
  const sonMac = async (liste: Teklif[], a: string, b: string) => {
    const teklifle = new Set(liste.map((t) => t.rezId));
    const oynanan: Rezervasyon[] = [];
    for (const r of await rezler.hepsi({ kisi: [a, b].filter(Boolean) })) {
      if (r.kayit !== 'onayli' || r.ders || baslangicMs(r.gun, r.saat) > simdi()) continue;
      const oyuncular = [r.telefon, ...(await davetliler(depo)(r.id)).map((k) => k.telefon)];
      if (teklifle.has(r.id) || [a, b].every((telefon) => telefon && oyuncular.includes(telefon))) oynanan.push(r);
    }
    const r = oynanan.sort((x, y) => baslangicMs(y.gun, y.saat) - baslangicMs(x.gun, x.saat))[0];
    return r ? { tesisAd: r.tesisAd, gun: r.gun, saat: r.saat } : null;
  };
  /** Listede görünen veya daha önce teklif gönderilen oyuncu şikâyet edilebilir. */
  const bul = async (telefon: string, no: string) => {
    const [ben, p, hepsi] = await Promise.all([profiller.hepsi({ kisi: telefon }).then((l) => l.find((x) => x.telefon === telefon)), profiller.oku(no), sikayetler.hepsi({ kisi: telefon })]);
    if (!ben || !p || p.id === ben.id) return null;
    const ortak = await aradakiler(ben.id, no);
    if (!profilAcik(p) && ortak.length === 0) return null;
    const acik = hepsi.filter((s) => s.sikayetci.no === ben.id && !s.karar);
    return { ben, p, acik, bekleyen: acik.some((s) => s.edilen.no === no), macVar: (await sonMac(ortak, telefon, p.telefon)) !== null };
  };
  const ozet = ({ id, neden, sikayetci, edilen, zaman, karar }: Sikayet): SikayetOzeti => ({ id, neden, sikayetci: sikayetci.ad, edilen: edilen.ad, zaman, karar: karar ?? null });

  return {
    oyuncu: {
      async hedef(telefon, no) {
        const b = await bul(telefon, no);
        return b && { ad: kisaAd(b.p.ad), bekleyen: b.bekleyen, macVar: b.macVar, engelli: b.ben.engelli?.includes(no) ?? false };
      },
      async gonder(telefon, no, istek) {
        await sirayla(async () => {
          const sorun = sikayetHatasi(istek);
          if (sorun) throw gecersiz(sorun);
          const b = await bul(telefon, no);
          if (!b) throw hata('Bu oyuncu bulunamadı.');
          if (b.bekleyen) throw hata('Bu oyuncu hakkındaki şikâyetiniz incelenmektedir.');
          if (istek.neden === 'gelmedi' && !b.macVar) throw gecersiz('Bu neden, yalnızca saati geçmiş ortak bir maçınız varsa seçilebilir.');
          if (b.acik.length >= EN_COK_SIKAYET) throw new RezervasyonHatasi('sinir', `Aynı anda en fazla ${EN_COK_SIKAYET} şikâyetiniz inceleme bekleyebilir.`);
          const taraf = (p: Profil): Taraf => ({ no: p.id, telefon: p.telefon, ad: p.ad });
          await sikayetler.ekle((id) => ({ id, sikayetci: taraf(b.ben), edilen: taraf(b.p), neden: istek.neden, aciklama: sade(istek.aciklama), tanitim: b.p.tanitim, zaman: simdi() }));
        });
        if (istek.engelle) await engelle(telefon, no);
      },
    },
    panel: {
      async listele(telefon) {
        yetki(telefon);
        return (await sikayetler.hepsi()).map(ozet).sort((a, b) => b.zaman - a.zaman);
      },
      async getir(telefon, id) {
        yetki(telefon);
        const s = await sikayetler.oku(id);
        if (!s) return null;
        const [ortak, p, hepsi] = await Promise.all([aradakiler(s.sikayetci.no, s.edilen.no), profiller.oku(s.edilen.no), sikayetler.hepsi({ no: s.edilen.no })]);
        const diger = hepsi.filter((x) => x.id !== id && x.edilen.no === s.edilen.no);
        return {
          ...ozet(s),
          aciklama: s.aciklama,
          tanitim: s.tanitim,
          notlar: ortak.filter((t) => t.gonderen.no === s.edilen.no && t.mesaj).map((t) => t.mesaj),
          sonMac: await sonMac(ortak, s.sikayetci.telefon, s.edilen.telefon),
          gecmis: { sikayet: diger.length, uyari: diger.filter((x) => x.karar?.tur === 'uyari').length },
          profil: !p ? 'yok' : p.yonetim?.tur === 'kapali' ? 'kapali' : 'acik',
        };
      },
      sonuclandir: (telefon, id, tur, aciklama) =>
        sirayla(async () => {
          yetki(telefon);
          const s = await sikayetler.oku(id);
          if (!s || s.karar) throw hata('Bu şikâyet daha önce sonuçlandırılmıştır.');
          const metin = tur === 'gecersiz' ? '' : sade(aciklama);
          const zaman = simdi();
          if (tur !== 'gecersiz') {
            if (metin.length < EN_KISA_ACIKLAMA || metin.length > EN_UZUN_ACIKLAMA) throw gecersiz('Oyuncuya iletilecek açıklama belirtilmelidir.');
            const p = await profiller.oku(s.edilen.no);
            if (!p) throw hata('Oyuncunun hesabı silindiği için bu karar uygulanamaz.');
            if (tur === 'uyari' && p.yonetim?.tur === 'kapali') throw hata('Profili kapalı olan oyuncuya uyarı gönderilemez.');
            await profiller.yaz({ ...p, yonetim: { tur: tur === 'kapat' ? 'kapali' : 'uyari', aciklama: metin, zaman } });
            if (tur === 'kapat') await teklifleriKapat(p.id);
          }
          await sikayetler.yaz({ ...s, karar: { tur, aciklama: metin, zaman } });
        }),
      profilAc: (telefon, id) =>
        sirayla(async () => {
          yetki(telefon);
          const s = await sikayetler.oku(id);
          const p = s && (await profiller.oku(s.edilen.no));
          if (!p || p.yonetim?.tur !== 'kapali') throw hata('Bu oyuncunun profili kapalı değildir.');
          // Silinen hesaptan kalan kayıtta zaman bilgisi bulunmaz; karar kalkınca numara da silinir.
          if (p.vakitler.length === 0) await profiller.sil(p.id);
          else await profiller.yaz({ ...p, yonetim: undefined });
          await sikayetler.yaz({ ...s, acildi: simdi() });
        }),
    },
  };
}

const EKLENDI = 'sikayetornek_1';
/** İnceleme ekranı boş görünmesin diye uydurma bir şikâyet. */
export async function ornekSikayetEkle(depo: Depo, ms: number): Promise<void> {
  if (await depo.oku(EKLENDI)) return;
  const profiller = await koleksiyon<Profil>(depo, 'profil').hepsi();
  const [a, b] = ['5550000101', '5550000104'].map((telefon) => profiller.find((p) => p.telefon === telefon));
  if (a && b) {
    const taraf = (p: Profil): Taraf => ({ no: p.id, telefon: p.telefon, ad: p.ad });
    await koleksiyon<Sikayet>(depo, 'sikayet').ekle((id) => ({ id, sikayetci: taraf(a), edilen: taraf(b), neden: 'profil', aciklama: 'Profilinde lisanslı yazıyor ancak seviyesi belirttiğinden oldukça farklı.', tanitim: b.tanitim, zaman: ms - 5 * 3_600_000 }));
  }
  await depo.yaz(EKLENDI, '1');
}
