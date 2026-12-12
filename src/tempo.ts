import type { Palavra, Tempos } from './tipos';

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '');

// segundo em que a voz diz o trecho "em" dentro da cena (sem trecho: início da cena)
export function momento(tempos: Tempos, cena: string, em?: string): number {
  const ini = tempos.cenas[cena]?.de ?? 0;
  if (!em) return ini + 0.25;
  const alvo = em.split(/\s+/).map(norm).filter(Boolean);
  const ws: Palavra[] = tempos.palavras.filter((p) => p.cena === cena);
  for (let i = 0; i + alvo.length <= ws.length; i++) {
    if (alvo.every((a, k) => norm(ws[i + k].t) === a || (a.length >= 3 && norm(ws[i + k].t).startsWith(a)))) return ws[i].de;
  }
  console.warn(`[${cena}] trecho "${em}" não encontrado na fala; usando o início da cena`);
  return ini + 0.25;
}

export { norm };
