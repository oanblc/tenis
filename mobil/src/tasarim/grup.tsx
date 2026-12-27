import { Children, Fragment, cloneElement, createContext, isValidElement, useContext, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { renk } from './tema';

const Grupta = createContext<false | 'tek' | 'cok'>(false);

/** Satır bir grubun içindeyse kendi zeminini ve köşelerini çizmez; 'cok' ise kartta başka satırlar da vardır. */
export const useGrupta = () => useContext(Grupta);

/** Karttaki bir satırdan açılan pencerenin içeriği o kartın satırı sayılmaz. */
export const GrupDisi = ({ children }: { children: ReactNode }) => <Grupta.Provider value={false}>{children}</Grupta.Provider>;

/** Bileşen `gruplanir` ile işaretlenirse art arda gelen satırları tek kartta toplanır. */
export const gruplanir = <T extends object>(bilesen: T): T => Object.assign(bilesen, { gruplanir: true });

/** Parçanın içindeki satırların anahtarı dıştakilerle çakışmasın diye parçanın anahtarını da taşır. */
const duzlestir = (children: ReactNode): ReactNode[] =>
  Children.toArray(children).flatMap((c) => (isValidElement<{ children?: ReactNode }>(c) && c.type === Fragment ? duzlestir(c.props.children).map((x) => (isValidElement(x) ? cloneElement(x, { key: `${c.key}${x.key}` }) : x)) : [c]));

/** İnce çizgilerle ayrılmış satırları tek kartta gösterir. */
export function Grup({ children }: { children: ReactNode }) {
  return (
    <Grupta.Provider value={Children.count(children) > 1 ? 'cok' : 'tek'}>
      <View style={s.grup}>
        {Children.toArray(children).map((c, i) => (
          <View key={isValidElement(c) ? c.key : i}>
            {c}
            {i > 0 && <View pointerEvents="none" style={s.cizgi} />}
          </View>
        ))}
      </View>
    </Grupta.Provider>
  );
}

/** Art arda gelen satırları tek kartta toplar; düğme ve form gibi diğer parçaları ayrı bırakır. */
export function Liste({ children }: { children: ReactNode }) {
  const parcalar: { grup: boolean; ogeler: ReactNode[] }[] = [];
  for (const c of duzlestir(children)) {
    const grup = isValidElement(c) && typeof c.type === 'function' && 'gruplanir' in c.type;
    const son = parcalar.at(-1);
    if (grup && son?.grup) son.ogeler.push(c);
    else parcalar.push({ grup, ogeler: [c] });
  }
  return <View style={{ gap: 8 }}>{parcalar.map((p, i) => (p.grup ? <Grup key={i}>{p.ogeler}</Grup> : p.ogeler))}</View>;
}

const s = StyleSheet.create({
  grup: { overflow: 'hidden', borderRadius: 24, backgroundColor: renk.kart },
  cizgi: { position: 'absolute', top: 0, left: 16, right: 16, height: 1, backgroundColor: 'rgba(20,20,22,0.08)' },
});
