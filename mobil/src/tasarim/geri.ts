import { router, type Href } from 'expo-router';

// '/' hem giriş hem oyuncu ana sayfasıyla eşleştiği için adresler grubuyla yazılır.
const ANA_SAYFA = { giris: '/(giris)', oyuncu: '/(uygulama)/(sekmeler)', antrenor: '/antrenor', tesis: '/panel', yonetim: '/yonetim' } as const;
let anaSayfa: Href = ANA_SAYFA.giris;
/** Kök yerleşim, açık görünüm değiştikçe bildirir. */
export const anaSayfaBelirle = (gorunum: keyof typeof ANA_SAYFA) => {
  anaSayfa = ANA_SAYFA[gorunum];
};

/** Bağlantıdan ya da görünüm değişiminden sonra açılan sayfanın öncesi olmayabilir; o zaman ana sayfa açılır. */
export const geriGit = () => (router.canGoBack() ? router.back() : anaSayfayaGit());
export const anaSayfayaGit = () => router.dismissTo(anaSayfa);
