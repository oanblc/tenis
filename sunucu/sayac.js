const GUN_MS = 24 * 3_600_000;

/** Numara başına son 24 saatteki SMS sayısını tutar; sınır dolduysa false döner. */
export function gunlukSayac(sinir, simdi) {
  const gonderimler = new Map();
  return (telefon) => {
    const son = (gonderimler.get(telefon) ?? []).filter((z) => simdi() - z < GUN_MS);
    if (son.length >= sinir) return false;
    gonderimler.set(telefon, [...son, simdi()]);
    return true;
  };
}
