import { GirisHatasi } from '@/giris/servis';
import type { Istemci } from '@/sunucu/istemci';
import { sunucuda } from '@/sunucu/kimlik';

import type { AniServisi, MacAnilari } from './kurallar';

type Ic = {
  istemci: Istemci;
  /** Telefonda duran anılar: örnek maçlar, önceki sürümün çekimleri ve gönderilmeyi bekleyenler. */
  yerel: AniServisi;
  dosyalar: {
    bilgi(dosya: string): { dosyaTuru: string; boyut: number };
    /** Dosyayı imzalı adrese gönderir; ulaşmazsa hata verir. */
    gonder(dosya: string, adres: string, basliklar: Record<string, string>): Promise<void>;
    sil(dosya: string): void;
  };
  /** Gönderilemeyen çekimlerin telefondaki numaraları. */
  bekleyenler: { oku(): Promise<string[]>; yaz(idler: string[]): Promise<void> };
};

/** Sunucudaki maçların çekimlerini sunucuya yükler. Bağlantı kesilirse çekim telefonda kalır, sonraki açılışta yeniden gönderilir. */
export function aniServisiKur({ istemci: { acik, islem }, yerel, dosyalar, bekleyenler }: Ic): AniServisi {
  async function yukle(macId: string, dosya: string, sure?: number): Promise<string> {
    const { id, yukle: adres, basliklar } = await islem<{ id: string; yukle: string; basliklar: Record<string, string> }>('ani.baslat', macId, dosyalar.bilgi(dosya));
    try {
      await dosyalar.gonder(dosya, adres, basliklar);
      return await islem<string>('ani.tamamla', id, sure === undefined ? undefined : Math.round(sure));
    } catch (e) {
      void islem('ani.vazgec', id).catch(() => {});
      throw e;
    }
  }
  /** Aynı çekim iki kez gönderilmesin. */
  let gonderim: Promise<void> | null = null;
  const bekleyeniGonder = (telefon: string, macId: string): Promise<void> =>
    (gonderim ??= (async () => {
      const idler = await bekleyenler.oku();
      if (idler.length === 0) return;
      const olan = (await yerel.mac(telefon, macId))?.anilar.filter((a) => idler.includes(a.id)) ?? [];
      for (const a of olan) {
        await yukle(macId, a.dosya, a.sure);
        await bekleyenler.yaz((await bekleyenler.oku()).filter((x) => x !== a.id));
        await yerel.sil(telefon, a.id);
      }
    })().catch(() => {}).finally(() => { gonderim = null; }));

  const birlestir = (uzak: MacAnilari, telefonda: MacAnilari | null | undefined): MacAnilari => ({ ...uzak, anilar: [...uzak.anilar, ...(telefonda?.anilar ?? [])].sort((a, b) => a.zaman - b.zaman) });
  return {
    async mac(telefon, macId) {
      if (!sunucuda(macId)) return yerel.mac(telefon, macId);
      await bekleyeniGonder(telefon, macId);
      const [uzak, telefonda] = await Promise.all([islem<MacAnilari | null>('ani.mac', macId), yerel.mac(telefon, macId)]);
      return uzak && birlestir(uzak, telefonda);
    },
    async liste(telefon) {
      const [uzak, telefonda] = await Promise.all([acik().then((a) => (a ? islem<MacAnilari[]>('ani.liste') : [])), yerel.liste(telefon)]);
      const eslesen = new Set(uzak.map((m) => m.macId));
      return [...uzak.map((m) => birlestir(m, telefonda.find((x) => x.macId === m.macId))), ...telefonda.filter((m) => !eslesen.has(m.macId))]
        .sort((a, b) => b.gun.localeCompare(a.gun) || b.saat - a.saat);
    },
    async ekle(kisi, macId, ani) {
      if (!sunucuda(macId)) return yerel.ekle(kisi, macId, ani);
      try {
        const id = await yukle(macId, ani.dosya, ani.sure);
        dosyalar.sil(ani.dosya);
        return id;
      } catch (e) {
        if (!(e instanceof GirisHatasi && e.tur === 'baglanti')) throw e;
        const id = await yerel.ekle(kisi, macId, ani);
        await bekleyenler.yaz([...(await bekleyenler.oku()), id]);
        return id;
      }
    },
    sil: (telefon, id) => (sunucuda(id) ? islem('ani.sil', id) : yerel.sil(telefon, id)),
  };
}
