// Legenda palavra por palavra: cada palavra surge quando é dita; as destacadas vêm em serifa itálica.
import React, { useMemo } from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { COR, FONTE } from './tema';
import { norm } from './tempo';
import type { Palavra, Roteiro } from './tipos';

type Pagina = { de: number; ate: number; palavras: (Palavra & { destaque: boolean })[] };

export const Legendas: React.FC<{ palavras: Palavra[]; roteiro: Roteiro; ocultar: [number, number][] }> = ({ palavras, roteiro, ocultar }) => {
  const f = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const vertical = H > W;
  const MAX_PAL = vertical ? 4 : 7, MAX_CHARS = vertical ? 20 : 40;

  const paginas = useMemo(() => {
    const dest = new Map(roteiro.cenas.map((c) => [c.id, new Set((c.destaques ?? []).flatMap((d) => d.split(/\s+/)).map(norm))]));
    const out: Pagina[] = [];
    let atual: Pagina | null = null;
    for (const p of palavras) {
      const ant = atual?.palavras.at(-1);
      const chars = (atual?.palavras.reduce((s, w) => s + w.t.length + 1, 0) ?? 0) + p.t.length;
      const quebra = !atual || !ant || ant.cena !== p.cena || atual.palavras.length >= MAX_PAL || chars > MAX_CHARS || /[.!?;:]$/.test(ant.t) || (/,$/.test(ant.t) && atual.palavras.length >= 2) || p.de - ant.ate > 0.5;
      if (quebra) { atual = { de: p.de, ate: p.ate, palavras: [] }; out.push(atual); }
      atual!.palavras.push({ ...p, destaque: dest.get(p.cena)?.has(norm(p.t)) ?? false });
      atual!.ate = p.ate;
    }
    out.forEach((pg, i) => { pg.ate = Math.min(pg.ate + 0.6, out[i + 1]?.de ?? Infinity); });
    return out;
  }, [palavras, roteiro, MAX_PAL, MAX_CHARS]);

  const t = f / fps;
  if (ocultar.some(([a, b]) => t >= a && t < b)) return null;
  const pg = paginas.find((p) => t >= p.de - 0.05 && t < p.ate);
  if (!pg) return null;
  const tam = vertical ? 76 : 58;

  return (
    <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: vertical ? H * 0.24 : H * 0.09, pointerEvents: 'none' }}>
      <div style={{ maxWidth: W * (vertical ? 0.86 : 0.8), textAlign: 'center', lineHeight: 1.18 }}>
        {pg.palavras.map((w, i) => {
          const k = (t - w.de) * fps;
          const op = interpolate(k, [-1, 3], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
          const y = interpolate(k, [-1, 4], [10, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
          return (
            <span key={i} style={{
              display: 'inline-block', opacity: op, transform: `translateY(${y}px)`, marginRight: '0.28em',
              fontFamily: w.destaque ? FONTE.serifaItalica : FONTE.texto,
              fontWeight: w.destaque ? 700 : 800,
              fontStyle: w.destaque ? 'italic' : 'normal',
              fontSize: w.destaque ? tam * 1.18 : tam,
              color: w.destaque ? COR.destaque : COR.texto,
              textShadow: '0 3px 14px rgba(0,0,0,0.95), 0 0 4px rgba(0,0,0,0.8)',
            }}>
              {w.t}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
