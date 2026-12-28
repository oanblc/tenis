import { router } from 'expo-router';
import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { TextInput, View } from 'react-native';

import { ORNEK_HESAP, useOturum } from '@/giris/oturum';
import { islemHatasi, useIslem } from '@/rezervasyon/islem';
import type { Kisi } from '@/rezervasyon/kurallar';
import { useAdimAdim } from '@/tasarim/adimAdim';
import { sormadanCik, useDegisti } from '@/tasarim/ayrilma';
import { AcKapa, Bolum, Cipler, SecimListesi } from '@/tasarim/form';
import { geriGit } from '@/tasarim/geri';
import { Adim, AnaDugme, GelistirmeNotu, Hata, MetinAlani } from '@/tasarim/parcalar';
import { bildir } from '@/tasarim/Popup';
import { macServisi } from '@/tesis/veri';
import { YAYIN_ACIKLAMASI, useYayinIzni } from '@/yayin/YayinTercihi';

import { OyuncuSec } from './Karsilasma';
import { FORMATLAR, type MacAyari } from './kurallar';

type Ozellik = {
  /** Rakip olarak önerilen adlar. */
  adlar: string[];
  /** Tek öneri varsa rakip alanı onunla dolu gelir. */
  hazirRakip?: boolean;
  /** Rezervasyonsuz maçta kortun adı da sorulur. */
  yerSor?: boolean;
  ust?: ReactNode;
  /** Açılan maçın numarasını döndürür. */
  baslat: (kisi: Kisi, ayar: MacAyari & { yer: string }) => Promise<string>;
};

/** Rezervasyonlu ve rezervasyonsuz maçın ortak başlangıç formu. */
export function MacFormu({ adlar, hazirRakip = false, yerSor = false, ust, baslat }: Ozellik) {
  const { kullanici } = useOturum();
  const [a, setA] = useState<Omit<MacAyari, 'rakip'> & { rakip: string | null; yer: string }>({ rakip: null, format: 'dokuz', ilkServis: 0, yer: '' });
  useDegisti(a);
  const [yayin, setYayin] = useState(false);
  const yayinIzni = useYayinIzni();
  const degis = (yeni: Partial<typeof a>) => setA((x) => ({ ...x, ...yeni }));
  const { kaydirici, yer, gec } = useAdimAdim<'bicim' | 'servis' | 'yayin'>();
  const yerAlani = useRef<ComponentRef<typeof TextInput>>(null);
  const { bekliyor, hata, calistir } = useIslem();
  /** Yazılan ad önceliklidir. */
  const rakip = a.rakip ?? (hazirRakip && adlar.length === 1 ? adlar[0].slice(0, 40) : '');
  if (!kullanici) return null;
  const basla = () =>
    calistir(async () => {
      const mac = await baslat({ telefon: kullanici.telefon, ad: kullanici.ad }, { ...a, rakip });
      // Yayın açılamazsa maç yine başlar; tercih maç ekranından değiştirilebilir.
      if (yayin) await macServisi.yayinla(kullanici.telefon, mac, true).catch((e) => bildir(islemHatasi(e)));
      sormadanCik(() => router.replace({ pathname: '/mac/[id]', params: { id: mac } }));
    });
  return (
    <Adim
      baslik="Maçı başlat"
      aciklama="Skoru siz girebilir veya maç başladıktan sonra başka birine yetki verebilirsiniz."
      geri={geriGit}
      kaydirici={kaydirici}
      alt={
        <>
          <Hata metin={hata} />
          <AnaDugme ad="Maçı başlat" pasif={rakip.trim().length < 2} bekliyor={bekliyor} bas={basla} />
        </>
      }>
      {ust}
      <Bolum ad={yerSor ? 'Rakip ve yer' : 'Rakip'} not="Çiftler maçında iki oyuncunun adını birlikte yazabilirsiniz.">
        <MetinAlani ad="Rakibin adı" value={rakip} onChangeText={(ad) => degis({ rakip: ad })} maxLength={40} autoCapitalize="words" autoCorrect={false} returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => (yerSor ? yerAlani.current?.focus() : gec('bicim'))} />
        {adlar.length > 0 && <Cipler secenekler={adlar.map((ad) => ({ deger: ad, ad }))} secili={[rakip]} sec={(ad) => { degis({ rakip: ad.slice(0, 40) }); gec('bicim'); }} />}
        {yerSor && <MetinAlani ref={yerAlani} ad="Tesis veya kort (isteğe bağlı)" value={a.yer} onChangeText={(ad) => degis({ yer: ad })} maxLength={40} autoCapitalize="words" autoCorrect={false} returnKeyType="next" onSubmitEditing={() => gec('bicim')} />}
      </Bolum>
      <View {...yer('bicim')}><Bolum ad="Maç biçimi">
        <SecimListesi secenekler={FORMATLAR} secili={a.format} sec={(format) => { degis({ format }); gec('servis'); }} />
      </Bolum></View>
      <View {...yer('servis')}><Bolum ad="İlk servis">
        <OyuncuSec adlar={[kullanici.ad, rakip.trim() || 'Rakip']} secili={a.ilkServis} sec={(ilkServis) => { degis({ ilkServis }); gec('yayin'); }} />
      </Bolum></View>
      <View {...yer('yayin')}><AcKapa ad="Skoru yayınla" not={YAYIN_ACIKLAMASI} acik={yayin} degis={(acik) => (!acik || yayinIzni()) && setYayin(acik)} /></View>
      {!kullanici.sunucu && <GelistirmeNotu metin={ORNEK_HESAP} />}
    </Adim>
  );
}
