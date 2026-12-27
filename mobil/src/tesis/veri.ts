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
import { aniDosyasiSil } from '@/ani/dosya';
import type { MacServisi } from '@/mac/kurallar';
import type { PanelServisi, RezervasyonServisi } from '@/rezervasyon/kurallar';
import { ornekRezervasyon } from '@/rezervasyon/ornekServis';
import type { TakipServisi } from '@/rezervasyon/takip';
import type { RakipServisi } from '@/rakip/kurallar';
import type { SikayetPaneli, SikayetServisi } from '@/sikayet/kurallar';
import type { TurnuvaPaneli, TurnuvaServisi } from '@/turnuva/kurallar';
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
  ? ornekRezervasyon({ oku: SecureStore.getItemAsync, yaz: SecureStore.setItemAsync }, () => tesisServisi, Date.now, Math.random, smsHizmeti?.bilgi, aniDosyasiSil)
  : null;
const birlesik = birlesikServisler(sunucuIstemcisi(SecureStore.getItemAsync), ornekRezervasyonlar && {
  tesis: ornekServis(Date.now, 350, ornekRezervasyonlar.doluSaatler, ornekRezervasyonlar.ayar, ornekRezervasyonlar.eklenenTesisler),
  rezervasyon: ornekRezervasyonlar.oyuncu,
  panel: ornekRezervasyonlar.panel,
  yonetim: ornekRezervasyonlar.yonetim,
  bildirim: ornekRezervasyonlar.bildirim,
  yansit: ornekRezervasyonlar.yansit,
});
export const tesisServisi: TesisServisi = birlesik.tesis;
export const rezervasyonServisi: RezervasyonServisi = birlesik.rezervasyon;
export const panelServisi: PanelServisi = birlesik.panel;
export const yonetimServisi: YonetimServisi = birlesik.yonetim;
export const hesapServisi: HesapServisi = ornekRezervasyonlar?.hesap ?? { adDegistir: kapali, sil: kapali };
export const takipServisi: TakipServisi = ornekRezervasyonlar?.takip ?? { listele: kapali, ekle: kapali, birak: kapali };
export const dersServisi: DersServisi = ornekRezervasyonlar?.ders ?? { paketler: kapali, paket: kapali, talepEt: kapali, talebiGeriCek: kapali, uygunSaatler: kapali, dersAyir: kapali, uzatmaIste: kapali, antrenorNotu: kapali };
export const antrenorServisi: AntrenorServisi = ornekRezervasyonlar?.antrenor ?? { tesisler: kapali, program: kapali, ders: kapali, katilim: kapali, saatler: kapali, saatKaydet: kapali, izinler: kapali, izinEkle: kapali, izinKaldir: kapali, notKaydet: kapali };
export const macServisi: MacServisi = ornekRezervasyonlar?.mac ?? { baslat: kapali, serbestBaslat: kapali, katil: kapali, mac: kapali, maclar: kapali, rezervasyonMaci: kapali, skorYaz: kapali, yetkiVer: kapali, rakipBelirle: kapali, sonucYanitla: kapali, bitir: kapali, yenidenAc: kapali, siraliKaydet: kapali, sirali: kapali, siradakiniBaslat: kapali };
export const aniServisi: AniServisi = ornekRezervasyonlar?.ani ?? { mac: kapali, liste: kapali, ekle: kapali, sil: kapali };
export const davetServisi: DavetServisi = ornekRezervasyonlar?.davet ?? { durum: kapali, olustur: kapali, cikar: kapali, bul: kapali, kabulEt: kapali, ayril: kapali, listele: kapali, getir: kapali };
export const rakipServisi: RakipServisi = ornekRezervasyonlar?.rakip ?? { profil: kapali, profilKaydet: kapali, oyuncular: kapali, oyuncu: kapali, paylasilanMaclar: kapali, paylasilabilirMaclar: kapali, aradakiMaclar: kapali, dereceler: kapali, paylasilabilirDereceler: kapali, sonucOzetleri: kapali, paylasimDegistir: kapali, engelle: kapali, engelKaldir: kapali, engelliler: kapali, teklifEt: kapali, teklifler: kapali, teklif: kapali, geriCek: kapali, yanitla: kapali };
void ornekRezervasyonlar?.rakip.ornekleriEkle();
export const turnuvaServisi: TurnuvaServisi = ornekRezervasyonlar?.turnuva.oyuncu ?? { listele: kapali, getir: kapali, kaydol: kapali, musaitlikKaydet: kapali, cekil: kapali, ertelemeSaatleri: kapali, ertele: kapali };
export const turnuvaPaneli: TurnuvaPaneli = ornekRezervasyonlar?.turnuva.panel ?? { listele: kapali, getir: kapali, kaydet: kapali, iptal: kapali, bitisUzat: kapali, bosKortSaati: kapali, oyuncuEkle: kapali, onayla: kapali, reddet: kapali, cikar: kapali, musaitlikKaydet: kapali, kuraCek: kapali, taslakSil: kapali, yayimla: kapali, elemeKur: kapali, otomatikYerlestir: kapali, macSaatleri: kapali, macTasi: kapali, gelisKaydet: kapali, skorKaydet: kapali, hukmenKaydet: kapali, yedekAl: kapali };
void ornekRezervasyonlar?.turnuva.ornekleriEkle();
export const sikayetServisi: SikayetServisi = ornekRezervasyonlar?.sikayet.oyuncu ?? { hedef: kapali, gonder: kapali };
export const sikayetPaneli: SikayetPaneli = ornekRezervasyonlar ? { ...ornekRezervasyonlar.sikayet.panel, /** Örnek şikâyetler yalnızca örnek yöneticiye gösterilir. */ listele: async (telefon) => (telefon === YONETICI.telefon ? ornekRezervasyonlar.sikayet.panel.listele(telefon) : []) } : { listele: kapali, getir: kapali, sonuclandir: kapali, profilAc: kapali };
export const bildirimServisi: BildirimServisi = ornekRezervasyonlar ? { ...ornekRezervasyonlar.bildirim, liste: birlesik.bildirimListesi } : { liste: kapali, okundu: kapali, hepsiOkundu: kapali, ayar: kapali, izinYaz: kapali, iletisimYaz: kapali, grupYaz: kapali };
export const roller: (telefon: string) => Promise<Roller> = ornekRezervasyonlar?.roller ?? kapali;
export const dersPaneli: DersPaneli = ornekRezervasyonlar?.dersPanel ?? {
  paketler: kapali, paket: kapali, tanimla: kapali, dogrudanTanimla: kapali, reddet: kapali, odemeAl: kapali, uzat: kapali, uzatmayiReddet: kapali, aktarmaPlani: kapali, antrenorDegistir: kapali, iptal: kapali, isaretlenecek: kapali, katilim: kapali, iade: kapali,
};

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
