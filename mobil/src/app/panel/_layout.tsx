import { Stack } from 'expo-router';

import { PanelSaglayici } from '@/panel/talepler';
import { renk } from '@/tasarim/tema';

export default function PanelYollari() {
  return (
    <PanelSaglayici>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: renk.zemin } }} />
    </PanelSaglayici>
  );
}
