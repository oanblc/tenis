export function adSade(yazi: string): string {
  return yazi.trim().replace(/\s+/g, ' ');
}

/** Tesis listesinde ayırt edilebilsin diye ad ve soyad birlikte istenir. */
export function adGecerli(yazi: string): boolean {
  const parcalar = adSade(yazi).split(' ');
  return parcalar.length >= 2 && parcalar.every((p) => /^[\p{L}\p{M}'’.-]+$/u.test(p)) && adSade(yazi).length <= 60;
}
