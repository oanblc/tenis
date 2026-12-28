import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { renk } from './tema';

const SIMGE = {
  tesisler: 'M4 4h16v16H4zM12 4v16M4 12h16',
  takvim: 'M5 6h14v14H5zM5 11h14M9 3v5M15 3v5',
  talepler: 'M4 13h4l1.500 3h5l1.500-3h4M4 13v6h16v-6M4 13l3-8h10l3 8',
  dersler: 'M12 5L2.500 9.500 12 14l9.500-4.500zM6.500 11.500V16c3 2.500 8 2.500 11 0v-4.500',
  gecmis: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.500 2',
  hesap: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20.500c1-4 4-5.500 7.500-5.500s6.500 1.500 7.500 5.500',
  kupa: 'M7 4h10v6a5 5 0 0 1-10 0zM7 6H3.500v1.500a3 3 0 0 0 3.500 3M17 6h3.500v1.500a3 3 0 0 1-3.500 3M12 15v5.500M8 20.500h8',
  bina: 'M3.500 20h17M6 20V9.500l6-5 6 5V20M10 20v-5h4v5',
  konum: 'M12 21c4.500-4.600 7-8 7-11a7 7 0 1 0-14 0c0 3 2.500 6.400 7 11zM12 12.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  kort: 'M3.500 5h17v14h-17zM12 5v14M3.500 8.500h17M3.500 15.500h17',
  ayar: 'M4 8h8M17 8h3M4 16h3M12 16h8M14.500 10.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM9.500 18.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  kisiler: 'M9 11.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 19.500c.8-3.300 3.300-5 6.500-5s5.700 1.700 6.500 5M16 4.900a3.500 3.500 0 0 1 0 6.200M18 14.900c1.800.8 3 2.300 3.500 4.600',
  belge: 'M6 3.500h8.500L19 8v12.500H6zM14 3.500v5h5M9 12.500h7M9 16.500h7',
  bilet: 'M4 7h16v3.200a1.800 1.800 0 0 0 0 3.600V17H4v-3.200a1.800 1.800 0 0 0 0-3.600zM14.500 7v10',
  arama: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l4.500 4.500',
  degistir: 'M7 4L3.500 7.500 7 11M3.500 7.500H17M17 13l3.500 3.500L17 20M20.500 16.500H7',
  cikis: 'M14 4.500H5.500v15H14M10.500 12h10M17 8.500l3.500 3.500-3.500 3.500',
  telefon: 'M7 3.500h10v17H7zM11 17.500h2',
  ahize: 'M5.500 4h3.500l1.800 4.500-2.300 1.700a12 12 0 0 0 5.300 5.300l1.700-2.300L20 15v3.500a1.500 1.500 0 0 1-1.500 1.500C10.500 20 4 13.500 4 5.500A1.500 1.500 0 0 1 5.500 4z',
  kapali: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM5.700 5.700l12.600 12.600',
  arti: 'M12 5v14M5 12h14',
  top: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM5.800 5.600c3.400 3.300 3.400 9.500 0 12.800M18.200 5.600c-3.400 3.300-3.400 9.500 0 12.800',
  geri: 'M8.500 4.500L4 9l4.500 4.500M4 9h10a5.500 5.500 0 0 1 0 11H8',
  zil: 'M6 10.500a6 6 0 0 1 12 0c0 4.500 1.800 6 1.800 6H4.200s1.800-1.500 1.800-6zM10 20a2.300 2.300 0 0 0 4 0',
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2.500v2.500H14zM20 14v2.500M17.500 20H20M14 20v-.01',
  sag: 'M9 5.500l6.500 6.500L9 18.500',
  yayin: 'M12 12v.01M8.700 8.700a4.700 4.700 0 0 0 0 6.600M15.300 8.700a4.700 4.700 0 0 1 0 6.600M5.600 5.600a9 9 0 0 0 0 12.800M18.400 5.600a9 9 0 0 1 0 12.800',
  grafik: 'M5 20v-7M12 20V4M19 20V9',
  onay: 'M5 12.500l4.500 4.500L19 7.500',
  gorsel: 'M4 5h16v14H4zM4 16l4.500-4.500 4 4 2.500-2.500 5 4.500M15.500 10v-.01',
  kamera: 'M3.5 8h4l1.8-2.5h5.400L16.500 8h4v11.500h-17zM12 17a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z',
  video: 'M3.500 6.500h12v11h-12zM15.500 11l5-3v8l-5-3',
  oynat: 'M8.500 5.500l10 6.500-10 6.500z',
  sil: 'M4.500 7h15M9.500 7V4.500h5V7M6.500 7l1 13h9l1-13M10.500 11v5M13.500 11v5',
  paylas: 'M12 15V4M8 7.500L12 3.500l4 4M5 12.500v7.500h14v-7.500',
  carpi: 'M6 6l12 12M18 6L6 18',
  soru: 'M8.800 8.800a3.300 3.300 0 1 1 4.900 2.900c-1.200.7-1.700 1.300-1.700 2.600M12 18v.01',
  uyari: 'M12 5v9M12 18.500v.01',
  bilgi: 'M12 10.500V18M12 6v.01',
} as const;
export type SimgeAdi = keyof typeof SIMGE;

export function Cizim({ ad, boy = 24, renk: r = renk.murekkep, kalin = 1.8 }: { ad: SimgeAdi; boy?: number; renk?: string; kalin?: number }) {
  return (
    <Svg width={boy} height={boy} viewBox="0 0 24 24" accessible={false}>
      <Path d={SIMGE[ad]} fill="none" stroke={r} strokeWidth={kalin} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** Yuvarlak zemin üzerinde simge. */
export function SimgeKutu({ ad, zemin = renk.zemin, boy = 44, renk: r }: { ad: SimgeAdi; zemin?: string; boy?: number; renk?: string }) {
  return (
    <View style={{ width: boy, height: boy, borderRadius: boy / 2, backgroundColor: zemin, alignItems: 'center', justifyContent: 'center' }}>
      <Cizim ad={ad} boy={Math.round(boy * 0.48)} renk={r} />
    </View>
  );
}

/** Sekme çubuğu simgesi; açık sekme zeminle vurgulanır. */
export const simge = (ad: SimgeAdi) =>
  function Simge({ color, focused }: { color: unknown; focused: boolean }) {
    return (
      <View style={[s.sekme, focused && { backgroundColor: renk.lime }]}>
        <Cizim ad={ad} boy={22} renk={color as string} />
      </View>
    );
  };

const s = StyleSheet.create({
  sekme: { width: 52, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
});
