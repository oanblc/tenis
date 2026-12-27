import qrcode from 'qrcode-generator';
import { useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

/** Kameranın ayırt edebilmesi için beyaz zemin ve kenar boşluğuyla çizilir. */
export function QrKod({ metin, ad, boy = 132 }: { metin: string; /** Ekran okuyucuda okunur. */ ad: string; boy?: number }) {
  const { cizim, n } = useMemo(() => {
    const q = qrcode(0, 'M');
    q.addData(metin);
    q.make();
    const adet = q.getModuleCount();
    let yol = '';
    for (let y = 0; y < adet; y++) for (let x = 0; x < adet; x++) if (q.isDark(y, x)) yol += `M${x} ${y}h1v1h-1z`;
    return { cizim: yol, n: adet };
  }, [metin]);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={ad} style={{ padding: 12, borderRadius: 20, backgroundColor: '#FFFFFF' }}>
      <Svg width={boy} height={boy} viewBox={`0 0 ${n} ${n}`}>
        <Path d={cizim} fill="#000000" />
      </Svg>
    </View>
  );
}
