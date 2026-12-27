import { Animated } from 'react-native';

type Egri = (x: number) => number;
const yavasla: Egri = (x) => 1 - (1 - x) ** 3;
/** Hedefi biraz geçip geri oturur. */
const yayli: Egri = (x) => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;
/** Yarım turda çıkıp iner. */
const kavis: Egri = (x) => 4 * x * (1 - x);

/** Yerel sürücü eğri desteklemediği için eğri noktalara bölünür. */
function noktala(t: Animated.Value, bas: number, son: number, a: number, b: number, egri: Egri, adet = 12) {
  const x = Array.from({ length: adet + 1 }, (_, i) => i / adet);
  return t.interpolate({ inputRange: x.map((i) => bas + (son - bas) * i), outputRange: x.map((i) => a + (b - a) * egri(i)), extrapolate: 'clamp' });
}

export const gel = (t: Animated.Value, bas: number, son: number, a = 0, b = 1) => noktala(t, bas, son, a, b, yavasla);
export const patla = (t: Animated.Value, bas: number, son: number) => noktala(t, bas, son, 0, 1, yayli);
export const zipla = (t: Animated.Value, yukseklik: number, bas = 0, son = 1) => noktala(t, bas, son, 0, -yukseklik, kavis, 16);
