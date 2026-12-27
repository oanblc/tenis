import { useState } from 'react';
import { View } from 'react-native';

import { ILLER, ilAra } from '@/konum/iller';
import { useKonum } from '@/konum/Konum';
import { Bolum, SatirDugme } from '@/tasarim/form';
import { geriGit } from '@/tasarim/geri';
import { bildir } from '@/tasarim/Popup';
import { Adim, Durum, MetinAlani } from '@/tasarim/parcalar';
import { renk } from '@/tasarim/tema';
import { tesisServisi, useVeri } from '@/tesis/veri';

/** Tesislerin ve turnuvaların listeleneceği il. */
export default function IlSec() {
  const { il: secili, konumdan, sec, konumuKullan } = useKonum();
  const [arama, setArama] = useState('');
  const [araniyor, setAraniyor] = useState(false);
  const { veri } = useVeri('iller', tesisServisi.iller);
  const adet = new Map(veri?.map((x) => [x.il, x.adet]));
  const uyan = arama.trim() ? ilAra(arama) : ILLER;
  const satir = (il: string) => (
    <SatirDugme key={il} ad={il} not={adet.has(il) ? `${adet.get(il)} tesis` : undefined} etiket={il === secili ? { ad: 'Seçili', zemin: renk.lime } : undefined} bas={() => { sec(il); geriGit(); }} />
  );
  const konum = async () => {
    if (araniyor) return;
    setAraniyor(true);
    const oldu = (await konumuKullan()) === 'tamam';
    setAraniyor(false);
    if (oldu) {
      bildir('İliniz konumunuza göre belirlendi.');
      geriGit();
    }
  };
  const tesisli = uyan.filter((x) => adet.has(x));
  const diger = uyan.filter((x) => !adet.has(x));
  return (
    <Adim baslik="İl seçimi" aciklama="" geri={geriGit}>
      <View style={{ gap: 14, marginBottom: 24 }}>
        <SatirDugme simge="konum" zemin={renk.lime} ad={araniyor ? 'Konumunuz belirleniyor' : 'Konumumu kullan'} not={konumdan ? 'Şu anda konumunuz kullanılıyor.' : 'Size en yakın tesisler başta listelenir.'} bas={konum} />
        <MetinAlani ad="İl arayın" value={arama} onChangeText={setArama} autoCorrect={false} returnKeyType="search" />
        {uyan.length === 0 && <Durum simge="arama" baslik="İl bulunamadı" metin="Lütfen yazdığınız adı kontrol ediniz." />}
      </View>
      {tesisli.length > 0 && <Bolum ad="Tesis bulunan iller">{tesisli.map(satir)}</Bolum>}
      {diger.length > 0 && <Bolum ad={veri ? 'Diğer iller' : 'Tüm iller'}>{diger.map(satir)}</Bolum>}
    </Adim>
  );
}
