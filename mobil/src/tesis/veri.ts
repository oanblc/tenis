import { useIsFocused } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { useEffect, useState } from 'react';

import type { BildirimServisi } from '@/bildirim/kurallar';
import type { AntrenorServisi, DersPaneli, DersServisi } from '@/ders/kurallar';
import type { HesapServisi } from '@/giris/hesap';
import type { Roller } from '@/giris/servis';
import { smsHizmeti } from '@/giris/smsBaglantisi';
import type { DavetServisi } from '@/davet/kurallar';
import type { AniServisi } from '@/ani/kurallar';
import { aniDosyalari, aniDosyasiSil } from '@/ani/dosya';
import { ornekAni } from '@/ani/ornekServis';
import { aniServisiKur } from '@/ani/sunucuServisi';
import type { MacServisi } from '@/mac/kurallar';
import type { PanelServisi, RezervasyonServisi } from '@/rezervasyon/kurallar';
import { ornekRezervasyon } from '@/rezervasyon/ornekServis';
import type { TakipServisi } from '@/rezervasyon/takip';
import type { RakipServisi } from '@/rakip/kurallar';
import type { SikayetPaneli, SikayetServisi } from '@/sikayet/kurallar';
import type { TurnuvaPaneli, TurnuvaServisi } from '@/turnuva/kurallar';
import type { YayinServisi } from '@/yayin/servis';
import type { YonetimServisi } from '@/yonetim/kurallar';

import { birlesikServisler } from '@/sunucu/birlesik';
import { sunucuIstemcisi } from '@/sunucu/istemci';
import { YONETICI } from '@/yonetim/ornekServis';

import { ornekServis } from './ornekServis';
import type { TesisServisi } from './tipler';

const kapali = async (): Promise<never> => {
  throw new Error('Sunucu henüz bağlı değil');
};

// Örnek tesisler yayın sürümünde gerçek sanılmasın diye yalnızca geliştirmede açık.
const ornekRezervasyonlar = __DEV__
  ? ornekRezervasyon({ oku: SecureStore.getItemAsync, yaz: SecureStore.setItemAsync }, () => tesisServisi, Date.now, Math.random, smsHizmeti?.bilgi, aniDosyasiSil, () => macServisi)
  : null;
const istemci = sunucuIstemcisi(SecureStore.getItemAsync);
const birlesik = birlesikServisler(istemci, ornekRezervasyonlar && {
  tesis: ornekServis(Date.now, 350, ornekRezervasyonlar.doluSaatler, ornekRezervasyonlar.ayar, ornekRezervasyonlar.eklenenTesisler),
  rezervasyon: ornekRezervasyonlar.oyuncu,
  panel: ornekRezervasyonlar.panel,
  yonetim: ornekRezervasyonlar.yonetim,
  bildirim: ornekRezervasyonlar.bildirim,
  mac: ornekRezervasyonlar.mac,
  davet: ornekRezervasyonlar.davet,
  rakip: ornekRezervasyonlar.rakip,
  takip: ornekRezervasyonlar.takip,
  sikayet: ornekRezervasyonlar.sikayet,
  ders: ornekRezervasyonlar.ders,
  dersPanel: ornekRezervasyonlar.dersPanel,
  antrenor: ornekRezervasyonlar.antrenor,
  turnuva: ornekRezervasyonlar.turnuva,
  yayin: ornekRezervasyonlar.yayin,
});
export const tesisServisi: TesisServisi = birlesik.tesis;
export const rezervasyonServisi: RezervasyonServisi = birlesik.rezervasyon;
export const panelServisi: PanelServisi = birlesik.panel;
export const yonetimServisi: YonetimServisi = birlesik.yonetim;
/** Telefondaki örnek kayıtlar; yayın sürümünde örnek kayıt bulunmadığı için yapılacak iş yoktur. */
export const hesapServisi: HesapServisi = ornekRezervasyonlar?.hesap ?? { adDegistir: async () => {}, sil: async () => {} };
export const takipServisi: TakipServisi = birlesik.takip;
export const dersServisi: DersServisi = birlesik.ders;
export const antrenorServisi: AntrenorServisi = birlesik.antrenor;
export const macServisi: MacServisi = birlesik.mac;
const BEKLEYEN_ANI = 'anibekleyen';
export const aniServisi: AniServisi = aniServisiKur({
  istemci, dosyalar: aniDosyalari,
  yerel: ornekRezervasyonlar?.ani ?? ornekAni({ depo: { oku: SecureStore.getItemAsync, yaz: SecureStore.setItemAsync }, simdi: Date.now, sirayla: (is) => is(), dosyaSil: aniDosyasiSil, maclar: () => macServisi }),
  bekleyenler: { oku: async () => JSON.parse((await SecureStore.getItemAsync(BEKLEYEN_ANI)) ?? '[]'), yaz: (idler) => SecureStore.setItemAsync(BEKLEYEN_ANI, JSON.stringify(idler)) },
});
export const davetServisi: DavetServisi = birlesik.davet;
export const rakipServisi: RakipServisi = birlesik.rakip;
void ornekRezervasyonlar?.rakip.ornekleriEkle();
export const turnuvaServisi: TurnuvaServisi = birlesik.turnuva.oyuncu;
export const turnuvaPaneli: TurnuvaPaneli = birlesik.turnuva.panel;
export const yayinServisi: YayinServisi = birlesik.yayin;
void ornekRezervasyonlar?.turnuva.ornekleriEkle();
export const sikayetServisi: SikayetServisi = birlesik.sikayet;
export const sikayetPaneli: SikayetPaneli = ornekRezervasyonlar ? { ...ornekRezervasyonlar.sikayet.panel, /** Örnek şikâyetler yalnızca örnek yöneticiye gösterilir. */ listele: async (telefon) => (telefon === YONETICI.telefon ? ornekRezervasyonlar.sikayet.panel.listele(telefon) : []) } : { listele: kapali, getir: kapali, sonuclandir: kapali, profilAc: kapali };
export const bildirimServisi: BildirimServisi = birlesik.bildirim;
export const cihazKaydet = birlesik.cihazKaydet;
export const roller: (telefon: string) => Promise<Roller> = ornekRezervasyonlar?.roller ?? kapali;
export const dersPaneli: DersPaneli = birlesik.dersPanel;

type Durum<T> = { anahtar: string; veri?: T; hata: boolean };

/** Ekrana her dönüşte tazeler; anahtar değişince eski yanıt yeni seçimin üstüne yazılamaz. */
export function useVeri<T>(anahtar: string, getir: () => Promise<T>) {
  const [durum, setDurum] = useState<Durum<T>>({ anahtar, hata: false });
  const [deneme, setDeneme] = useState(0);

  // useFocusEffect burada kullanılamıyor: Expo Router 58, oturum açılıp korumalı ekrana
  // geçilince odak olayını göndermiyor ve istek hiç başlamıyor.
  const odakta = useIsFocused();
  useEffect(() => {
    if (!odakta) return;
    let gecersiz = false;
    getir().then(
      (veri) => !gecersiz && setDurum({ anahtar, veri, hata: false }),
      () => !gecersiz && setDurum({ anahtar, hata: true }),
    );
    return () => {
      gecersiz = true;
    };
    // getir, anahtarın belirlediği değerlerden başka bir şeye bağlı değil.
  }, [anahtar, deneme, odakta]);

  const guncel = durum.anahtar === anahtar ? durum : { anahtar, veri: undefined, hata: false };
  return {
    veri: guncel.veri,
    hata: guncel.hata,
    /** Ekrandaki veriyi silmeden yeniden sorar. */
    tazele: () => setDeneme((d) => d + 1),
    yenile: () => {
      setDurum({ anahtar, hata: false });
      setDeneme((d) => d + 1);
    },
  };
}

/** Ekran açık kaldıkça geçmiş saatler listeden düşsün diye düzenli ilerler. */
export function useSimdi(aralikMs = 60_000): number {
  const [simdi, setSimdi] = useState(Date.now);
  useEffect(() => {
    const sayac = setInterval(() => setSimdi(Date.now()), aralikMs);
    return () => clearInterval(sayac);
  }, [aralikMs]);
  return simdi;
}
