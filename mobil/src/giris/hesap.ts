import type { Davet } from '@/davet/ornekServis';
import type { DavetServisi } from '@/davet/kurallar';
import type { DersServisi, Paket } from '@/ders/kurallar';
import type { Ani } from '@/ani/ornekServis';
import type { Mac } from '@/mac/kurallar';
import { koleksiyon } from '@/rezervasyon/koleksiyon';
import { RezervasyonHatasi, acik, musteriIptali, type Kisi, type Rezervasyon, type RezervasyonServisi } from '@/rezervasyon/kurallar';
import { teklifDurumu, type RakipServisi } from '@/rakip/kurallar';
import type { Profil, Teklif } from '@/rakip/ornekServis';
import type { Sikayet } from '@/sikayet/ornekServis';
import type { TakipServisi } from '@/rezervasyon/takip';
import { baslamadi, etkin, turnuvaDurumu, type Basvuru, type TurnuvaServisi } from '@/turnuva/kurallar';

import { adGecerli, adSade } from './ad';
import type { Depo } from './sahteServis';
import type { Roller } from './servis';

export const SILINEN_AD = 'Silinmiş hesap';

export interface HesapServisi {
  /** Açık rezervasyon, paket ve turnuva kayıtlarındaki adı da günceller. */
  adDegistir(telefon: string, ad: string): Promise<void>;
  /** Açık kayıtları sonlandırır, geçmiş kayıtlardan kişisel bilgileri kaldırır. */
  sil(telefon: string): Promise<void>;
}

type Ic = {
  /** İzlenmeyen depo; ad değişikliği ve silme bildirim üretmez. */
  depo: Depo;
  simdi: () => number;
  sirayla<T>(is: () => Promise<T>): Promise<T>;
  roller(telefon: string): Promise<Roller>;
  oyuncu: RezervasyonServisi;
  ders: DersServisi;
  davet: DavetServisi;
  rakip: RakipServisi;
  turnuva: TurnuvaServisi;
  takip: TakipServisi;
  dosyaSil(dosya: string): void;
};

const hata = (metin: string) => new RezervasyonHatasi('degistirilemez', metin);

export function ornekHesap({ depo, simdi, sirayla, roller, oyuncu, ders, davet, rakip, turnuva, takip, dosyaSil }: Ic): HesapServisi {
  const rezler = koleksiyon<Rezervasyon>(depo, 'rez2');
  const paketler = koleksiyon<Paket>(depo, 'paket');
  const basvurular = koleksiyon<Basvuru>(depo, 'turnuvakayit');
  const maclar = koleksiyon<Mac>(depo, 'mac');
  const profiller = koleksiyon<Profil>(depo, 'profil');
  const teklifler = koleksiyon<Teklif>(depo, 'teklif');
  const sikayetler = koleksiyon<Sikayet>(depo, 'sikayet');
  const json = async <T,>(anahtar: string) => JSON.parse((await depo.oku(anahtar)) || 'null') as T | null;
  const yaz = (anahtar: string, deger: unknown) => depo.yaz(anahtar, JSON.stringify(deger));

  /** Kişinin geçtiği kayıtları değiştirir; hepsi verilmezse yalnızca süren kayıtlar değişir. */
  async function isle(telefon: string, yeni: Kisi, hepsi: boolean) {
    const ms = simdi();
    const degis = <K extends Kisi>(k: K): K => (k.telefon === telefon ? { ...k, ...yeni } : k);
    for (const r of await rezler.hepsi({ kisi: telefon })) {
      if (!hepsi && !acik(r, ms)) continue;
      if (r.telefon === telefon) await rezler.yaz({ ...r, ...yeni });
      // Antrenörün öğrenci hakkındaki notu da kaldırılır.
      if (hepsi && r.ders && r.telefon === telefon) await depo.yaz(`dersnotu_${r.id}`, 'null');
      const d = await json<Davet>(`davet_${r.id}`);
      if (d?.oyuncular.some((o) => o.telefon === telefon)) await yaz(`davet_${r.id}`, { ...d, oyuncular: d.oyuncular.map(degis) });
      const s = await json<{ oyuncular: Kisi[] }>(`sirali_${r.id}`);
      if (s?.oyuncular.some((o) => o.telefon === telefon)) await yaz(`sirali_${r.id}`, { ...s, oyuncular: s.oyuncular.map(degis) });
    }
    for (const p of await paketler.hepsi({ kisi: telefon })) if (p.telefon === telefon && (hepsi || p.kayit === 'aktif' || p.kayit === 'talep')) await paketler.yaz({ ...p, ...yeni, ...(hepsi && p.kayit === 'aktif' ? { kayit: 'iptal' } : {}) });
    for (const b of await basvurular.hepsi({ kisi: telefon })) if (b.telefon === telefon && (hepsi || etkin(b))) await basvurular.yaz({ ...b, ...yeni });
    for (const t of await teklifler.hepsi({ kisi: telefon })) if ((t.gonderen.telefon === telefon || t.alan.telefon === telefon) && (hepsi || teklifDurumu(t, ms) === 'bekliyor')) await teklifler.yaz({ ...t, gonderen: degis(t.gonderen), alan: degis(t.alan), ...(hepsi ? { mesaj: '' } : {}) });
    for (const s of await sikayetler.hepsi({ kisi: telefon })) if ((s.sikayetci.telefon === telefon || s.edilen.telefon === telefon) && (hepsi || !s.karar)) await sikayetler.yaz({ ...s, sikayetci: degis(s.sikayetci), edilen: degis(s.edilen), ...(hepsi && s.edilen.telefon === telefon ? { tanitim: '' } : {}) });
    for (const p of await profiller.hepsi({ kisi: telefon })) {
      if (p.telefon !== telefon) continue;
      if (!hepsi) await profiller.yaz({ ...p, ...yeni });
      // Hesabını silip yeniden kaydolan oyuncu kapatma kararından kurtulmasın diye yalnızca numara ve karar kalır.
      else if (p.yonetim?.tur === 'kapali') await profiller.yaz({ id: p.id, telefon, ad: yeni.ad, seviye: p.seviye, semtler: [], vakitler: [], tanitim: '', gorunur: false, yonetim: p.yonetim });
      else await profiller.sil(p.id);
    }
    if (!hepsi) return;
    const no = (t?: string | null) => (t === telefon ? undefined : t);
    for (const m of await maclar.hepsi({ kisi: telefon })) {
      const katilan = (await json<Kisi[]>(`mackatilan_${m.id}`)) ?? [];
      if (katilan.some((k) => k.telefon === telefon)) await yaz(`mackatilan_${m.id}`, katilan.map(degis));
      const rakip = m.rakipTelefon === telefon || m.taraflar?.[1].telefon === telefon ? yeni.ad : m.rakip;
      await maclar.yaz({ ...m, sahip: degis(m.sahip), rakip, ...(m.rakipTelefon === telefon ? { rakipYazilan: undefined } : {}), ...(m.taraflar ? { taraflar: [degis(m.taraflar[0]), degis(m.taraflar[1])] } : {}), rakipTelefon: no(m.rakipTelefon) ?? undefined, yetkili: no(m.yetkili) ?? null, baslatan: no(m.baslatan) ?? undefined, ...(m.yayin ? { yayin: m.yayin.filter((t) => t !== telefon) } : {}) });
    }
    const anilar = koleksiyon<Ani>(depo, 'ani');
    for (const a of await anilar.hepsi({ kisi: telefon })) {
      if (a.ceken.telefon !== telefon) continue;
      await anilar.sil(a.id);
      dosyaSil(a.dosya);
    }
    // Sona eren takipler de numarayı taşır.
    const takipler = koleksiyon<{ id: string; telefon: string }>(depo, 'takip');
    for (const t of await takipler.hepsi({ kisi: telefon })) if (t.telefon === telefon) await takipler.sil(t.id);
    for (const g of ['o', 'a']) {
      const kutu = koleksiyon<{ id: string }>(depo, `bil_${g}_${telefon}`);
      for (const b of await kutu.hepsi()) await kutu.sil(b.id);
    }
    await depo.yaz(`bilayar_${telefon}`, 'null');
  }

  return {
    adDegistir: (telefon, ad) =>
      sirayla(async () => {
        if (!adGecerli(ad)) throw new RezervasyonHatasi('gecersiz', 'Adınızı ve soyadınızı birlikte belirtiniz.');
        await isle(telefon, { telefon, ad: adSade(ad) }, false);
      }),
    async sil(telefon) {
      const rol = await roller(telefon);
      if (rol.tesisId) throw hata('Tesis yetkilisi olarak tanımlısınız. Hesabınızın silinebilmesi için tesis yetkisinin platform yönetimi tarafından kaldırılması gerekmektedir.');
      if (rol.antrenor) throw hata('Antrenörlük kaydınız kullanımda olduğu için hesabınız silinememektedir. Hesabınızı, tesisiniz ders paketlerinizi başka bir antrenöre aktarıp sizi listeden çıkardıktan sonra silebilirsiniz.');
      if (rol.yonetici) throw hata('Platform yöneticisi hesabı uygulamadan silinemez.');
      const ms = simdi();
      const kayitlar = (await oyuncu.listele(telefon)).filter((r) => acik(r, ms));
      // Kort son anda boş kalmasın diye iptal kuralı burada da geçerlidir.
      if (kayitlar.some((r) => musteriIptali(r, ms) === 'kapali')) throw hata('İptal süresi geçmiş bir rezervasyonunuz bulunmaktadır. Hesabınızı bu rezervasyon tamamlandıktan sonra silebilirsiniz.');
      const turnuvalar = (await turnuva.listele(telefon)).filter((x) => x.kendi && etkin(x.kendi) && !['bitti', 'iptal'].includes(turnuvaDurumu(x.turnuva, ms, x.maclar)));
      if (turnuvalar.some(({ turnuva: t }) => t.program === 'taslak' || (!t.program && !baslamadi(t, ms)))) throw hata('Kayıtlı olduğunuz turnuvanın maç programı hazırlanmaktadır. Hesabınızı program yayımlandıktan sonra silebilirsiniz.');
      for (const x of turnuvalar) await turnuva.cekil(telefon, x.turnuva.id);
      for (const r of kayitlar) await oyuncu.iptal(telefon, r.id);
      for (const { paket } of await ders.paketler(telefon)) if (paket.kayit === 'talep') await ders.talebiGeriCek(telefon, paket.id);
      for (const r of await davet.listele(telefon)) if (acik(r, ms)) await davet.ayril(telefon, r.id);
      for (const t of await rakip.teklifler(telefon)) if (teklifDurumu(t, ms) === 'bekliyor') await (t.gelen ? rakip.yanitla(telefon, t.id, 'ret') : rakip.geriCek(telefon, t.id));
      for (const t of await takip.listele(telefon)) await takip.birak(telefon, t.id);
      await sirayla(() => isle(telefon, { telefon: '', ad: SILINEN_AD }, true));
    },
  };
}
