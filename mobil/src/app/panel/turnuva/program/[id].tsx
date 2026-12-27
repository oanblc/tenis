import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { geriGit } from '@/tasarim/geri';
import { usePanel } from '@/panel/talepler';
import { TurnuvaylaAc, oyuncuAdlari } from '@/panel/turnuva';
import { useIslem } from '@/rezervasyon/islem';
import { Liste } from '@/tasarim/grup';
import { sor } from '@/tasarim/Popup';
import { Adim, AnaDugme, Durum, Hata, Ikincil } from '@/tasarim/parcalar';
import { renk, yazi } from '@/tasarim/tema';
import { Vurgu } from '@/tasarim/Vurgu';
import { turnuvaPaneli, useSimdi } from '@/tesis/veri';
import type { Kategori, PanelTurnuvasi } from '@/turnuva/kurallar';
import { elemeBekleyen, saatBekler } from '@/turnuva/maclar';
import { Program } from '@/turnuva/Program';

export default function PanelProgrami() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <TurnuvaylaAc id={id} baslik="Maç programı">{(x, tazele) => <Ayrinti x={x} tazele={tazele} />}</TurnuvaylaAc>;
}

function Ayrinti({ x, tazele }: { x: PanelTurnuvasi; tazele: () => void }) {
  const { turnuva: t, maclar, basvurular } = x;
  const { tesisId } = usePanel();
  const simdi = useSimdi();
  const { bekliyor, hata, calistir } = useIslem();
  const [bilgi, setBilgi] = useState('');
  const hazir = elemeBekleyen(t.kategoriler, maclar);
  const taslak = t.program === 'taslak';
  const saatsiz = maclar.filter(saatBekler).length;
  const isle = (is: () => Promise<unknown>, sonra?: () => void, bildirim?: string) => calistir(() => is().finally(tazele), sonra, bildirim);
  const yayimla = () =>
    sor('Maç programını yayımla', `Gruplar ve maç saatleri oyunculara gösterilecektir. Yayımlanan kura yeniden çekilemez.${saatsiz > 0 ? ` ${saatsiz} maçın saati henüz belirlenmemiştir.` : ''}`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Yayımla', onPress: () => isle(() => turnuvaPaneli.yayimla(tesisId, t.id), undefined, 'Maç programı yayımlandı.') },
    ]);
  const sil = () =>
    sor('Taslağı sil', 'Gruplar ve taslak maç saatleri silinecek, ayrılan kortlar boşalacaktır.', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => isle(() => turnuvaPaneli.taslakSil(tesisId, t.id), geriGit, 'Taslak silindi.') },
    ]);
  const yerlestir = () =>
    isle(async () => {
      const n = await turnuvaPaneli.otomatikYerlestir(tesisId, t.id);
      setBilgi(n === 0 ? 'Oyuncuların ortak uygun saatlerinde boş kort bulunamadı. Maçları tek tek açarak saat belirleyebilirsiniz.' : `${n} maçın saati belirlendi.`);
    });
  const elemeYok = (k: Kategori) => {
    const kalan = maclar.filter((m) => m.kategoriId === k.id && m.tur === 0 && !m.sonuc).length;
    if (kalan > 0 || taslak) return <Durum baslik="Eleme tablosu oluşturulmadı" metin={`Tablo, ${k.ad} kategorisinin grup maçları tamamlandığında oluşturulabilir. Kalan maç sayısı: ${kalan}.`} />;
    return (
      <Liste>
        <Text style={s.metin}>Grup maçları tamamlanmıştır. Tablo oluşturulduktan sonra grup maçlarının sonucu değiştirilemez.</Text>
        <Ikincil ad="Eleme tablosunu oluştur" bas={() => isle(() => turnuvaPaneli.elemeKur(tesisId, t.id, k.id), undefined, 'Eleme tablosu oluşturuldu.')} />
      </Liste>
    );
  };
  return (
    <Adim
      baslik="Maç programı"
      aciklama={t.ad}
      geri={geriGit}
      alt={
        <>
          <Hata metin={hata} />
          {taslak && <AnaDugme ad="Programı yayımla" bekliyor={bekliyor} bas={yayimla} />}
        </>
      }>
      {taslak && (
        <Vurgu simge="belge" baslik="Program taslak durumunda" metin="Oyuncular programı henüz görmemektedir. Saatini değiştirmek istediğiniz maça dokununuz.">
          <Liste>
            <Ikincil simge="degistir" ad="Yeniden kura çek" bas={() => router.push({ pathname: '/panel/turnuva/kura/[id]', params: { id: t.id } })} />
            <Ikincil tehlikeli ad="Taslağı sil" bas={sil} />
          </Liste>
        </Vurgu>
      )}
      {(saatsiz > 0 || bilgi !== '') && (
        <Vurgu simge="gecmis" metin={bilgi || `${saatsiz} maç için saat belirlenmesi gerekmektedir.`}>
          {saatsiz > 0 && <Ikincil ad="Uygun saatlere yerleştir" bas={yerlestir} />}
        </Vurgu>
      )}
      {hazir.length > 0 && !t.iptal && <Vurgu simge="kupa" metin={`Grup maçları tamamlanan kategoriler: ${hazir.map((k) => k.ad).join(', ')}. Eleme tablosunu Elemeler bölümünden oluşturabilirsiniz.`} />}
      <Program
        t={t}
        maclar={maclar}
        adlar={oyuncuAdlari(x)}
        cekilenler={basvurular.filter((b) => b.durum === 'cekildi').map((b) => b.id)}
        simdi={simdi}
        bas={(m) => router.push({ pathname: '/panel/turnuva/mac/[id]', params: { id: m.id } })}
        elemeYok={elemeYok}
      />
    </Adim>
  );
}

const s = StyleSheet.create({
  metin: { fontFamily: yazi.normal, fontSize: 16, lineHeight: 23, color: renk.murekkep },
});
