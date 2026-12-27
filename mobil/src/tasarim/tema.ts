export const renk = {
  zemin: '#F1F1F3',
  kart: '#FFFFFF',
  murekkep: '#141416',
  soluk: '#55555F',
  lime: '#DCF65A',
  hata: '#B3261E',
  hataZemin: '#FBE3E0',
  cizgi: '#E6E6EA',
  pasif: '#DADADF',
  bekleme: '#FFDDAE',
  ders: '#CFC3FF',
  turnuva: '#BFE3F5',
} as const;

export const yazi = {
  ince: 'Geist_300Light',
  normal: 'Geist_400Regular',
  orta: 'Geist_500Medium',
} as const;

/** Alt menü rozeti simgenin üstünü kapatmadan sağ köşesinde durur. */
export const ROZET = { backgroundColor: renk.bekleme, color: renk.murekkep, fontFamily: yazi.orta, fontSize: 12, minWidth: 20, height: 20, lineHeight: 20, borderRadius: 10, transform: [{ translateX: 16 }, { translateY: -4 }] } as const;

export const SEKME_AYARI = {
  headerShown: false,
  sceneStyle: { backgroundColor: renk.zemin },
  tabBarActiveTintColor: renk.murekkep,
  tabBarInactiveTintColor: '#6F6F79',
  tabBarLabelStyle: { fontFamily: yazi.orta, fontSize: 12, marginTop: 3 },
  tabBarStyle: { backgroundColor: renk.kart, borderTopWidth: 0, paddingTop: 6 },
} as const;
