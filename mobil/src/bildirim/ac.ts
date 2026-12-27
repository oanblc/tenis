import { router, type Href } from 'expo-router';

/** Sekmeler geri yığınında zaten bulunur; üst üste açılmaz. */
const SEKMELER = ['/rezervasyonlar', '/dersler', '/panel', '/panel/dersler', '/antrenor'];

export const bildirimSayfasiniAc = (yol: string) => (SEKMELER.includes(yol) ? router.dismissTo(yol as Href) : router.push(yol as Href));
