import Svg, { Circle, G, Path } from 'react-native-svg';

import type { Zemin } from '@/tesis/tipler';

import { renk } from './tema';

const RENKLER = {
  cim: { dis: renk.lime, ic: '#C7E43C', golge: '#9DB82A' },
  toprak: { dis: '#F3BD98', ic: '#E59A6B', golge: '#BC7243' },
  sert: { dis: '#B3CFF7', ic: '#86AEEA', golge: '#5C84C3' },
} as const;

export function Kort({ zemin = 'cim', topsuz = false }: { zemin?: Zemin; topsuz?: boolean }) {
  const r = RENKLER[zemin];
  return (
    <Svg width="100%" height="100%" viewBox="0 0 390 288" preserveAspectRatio="xMidYMid slice" accessible={false} style={{ backgroundColor: r.dis }}>
      <G transform="rotate(-18 195 144)">
        <Path d="M-30 30h470v250h-470z" fill={r.ic} />
        <Path d="M-30 30h470v250h-470zM-30 66h470M-30 244h470M84 66v178M326 66v178M84 155h242" fill="none" stroke="#FFFFFF" strokeWidth={5} />
        <Path d="M205-70v430" fill="none" stroke={renk.murekkep} strokeWidth={6} />
      </G>
      {!topsuz && (<>
      <Path d="M252 216a40 11 0 1 0 80 0a40 11 0 1 0-80 0z" fill={r.golge} />
      <Circle cx={282} cy={172} r={42} fill="#FFFFFF" />
      <Path d="M252 143c22 12 26 40 10 66M312 201c-22-12-26-40-10-66" fill="none" stroke={renk.murekkep} strokeWidth={4} strokeLinecap="round" />
      </>)}
    </Svg>
  );
}
