const HATALAR = {
  20: 'mesaj metni hatalı veya çok uzun', 30: 'kullanıcı adı veya şifre hatalı ya da API erişim izni (IP kısıtı) yok',
  40: 'gönderici adı tanımlı değil', 50: 'İYS kontrollü gönderim hatası', 51: 'İYS marka bilgisi bulunamadı',
  70: 'hatalı parametre', 80: 'gönderim sınırı aşıldı', 85: 'aynı numaraya kısa sürede çok fazla mesaj',
};
const ADRES = 'https://api.netgsm.com.tr/sms/rest/v2';

export function netgsm({ kullanici, sifre, baslik }, getir = fetch) {
  const Authorization = `Basic ${Buffer.from(`${kullanici}:${sifre}`).toString('base64')}`;
  const oku = async (yanit) => {
    const ham = await yanit.text();
    let govde = {};
    try { govde = JSON.parse(ham); } catch { govde = { code: ham.trim().split(/\s+/)[0] }; }
    const kod = String(govde.code ?? '');
    if (!yanit.ok || !['00', '01', '02'].includes(kod)) throw new Error(`Netgsm ${yanit.status} ${kod}: ${HATALAR[kod] ?? 'bilinmeyen yanıt'}`);
    return govde;
  };
  return {
    async gonder(telefon, metin) {
      await oku(await getir(`${ADRES}/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization },
        body: JSON.stringify({ msgheader: baslik, encoding: 'TR', messages: [{ msg: metin, no: `90${telefon}` }] }),
        signal: AbortSignal.timeout(15_000),
      }));
    },
    /** SMS göndermeden kullanıcı bilgilerini ve gönderici adını denetler. */
    async basliklar() {
      const govde = await oku(await getir(`${ADRES}/msgheader`, { headers: { Authorization }, signal: AbortSignal.timeout(15_000) }));
      return govde.msgheaders ?? [];
    },
  };
}
