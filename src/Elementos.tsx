// Elementos que surgem por cima da imagem no momento exato da fala.
import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { COR, FONTE } from './tema';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

const Escurece: React.FC<{ ate: number }> = ({ ate }) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ background: `rgba(0,0,0,${interpolate(f, [0, 10], [0, ate], clamp)})` }} />;
};

// textura de tinta falhada (carimbo)
const FiltroTinta: React.FC = () => (
  <svg width="0" height="0" style={{ position: 'absolute' }}>
    <filter id="tinta">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4" result="ruido" />
      <feColorMatrix in="ruido" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.6 1.9" result="mascara" />
      <feComposite in="SourceGraphic" in2="mascara" operator="in" />
    </filter>
  </svg>
);

export const Carimbo: React.FC<{ texto: string; cor?: string; x?: number; y?: number; rot?: number }> = ({ texto, cor = COR.carimbo, x = 50, y = 40, rot = -8 }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const escala = interpolate(f, [0, 5], [2.4, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const op = interpolate(f, [0, 3], [0, 1], clamp);
  const tam = Math.min(W, H) * (texto.length > 10 ? 0.095 : 0.13);
  return (
    <AbsoluteFill>
      <FiltroTinta />
      <div style={{ position: 'absolute', left: (x / 100) * W, top: (y / 100) * H, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${escala})`, opacity: op, filter: 'url(#tinta)' }}>
        <div style={{ border: `${tam * 0.09}px solid ${cor}`, padding: `${tam * 0.08}px`, borderRadius: 8 }}>
          <div style={{ border: `${tam * 0.04}px solid ${cor}`, padding: `${tam * 0.12}px ${tam * 0.35}px`, fontFamily: FONTE.carimbo, fontSize: tam, color: cor, letterSpacing: '0.08em', textTransform: 'uppercase', whiteSpace: 'nowrap', lineHeight: 1 }}>
            {texto}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// local e data datilografados ("BERLIM · AGOSTO DE 1961")
export const DataMaquina: React.FC<{ texto: string }> = ({ texto }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const vertical = H > W;
  const n = Math.min(texto.length, Math.floor(f / 2));
  const cursor = Math.floor(f / 8) % 2 === 0;
  const op = interpolate(f, [0, 4], [0, 1], clamp);
  return (
    <div style={{ position: 'absolute', left: vertical ? '7%' : '5%', top: vertical ? '13%' : '8%', opacity: op, display: 'flex', alignItems: 'center', gap: 18 }}>
      <div style={{ width: 6, height: vertical ? 56 : 48, background: COR.destaque }} />
      <div style={{ fontFamily: FONTE.maquina, fontWeight: 700, fontSize: vertical ? 44 : 38, color: COR.creme, letterSpacing: '0.12em', textTransform: 'uppercase', background: 'rgba(0,0,0,0.55)', padding: '8px 16px', textShadow: '0 2px 6px rgba(0,0,0,0.8)' }}>
        {texto.slice(0, n)}
        <span style={{ opacity: cursor || n < texto.length ? 1 : 0 }}>▌</span>
      </div>
    </div>
  );
};

export const Numero: React.FC<{ valor: number; prefixo?: string; sufixo?: string; rotulo?: string; casas?: number }> = ({ valor, prefixo = '', sufixo = '', rotulo, casas = 0 }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const vertical = H > W;
  const v = valor * interpolate(f, [0, 40], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const fmt = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }).format(v);
  const escala = interpolate(f, [0, 12], [0.85, 1], { ...clamp, easing: Easing.out(Easing.back(1.6)) });
  const op = interpolate(f, [0, 6], [0, 1], clamp);
  const rot = interpolate(f, [18, 30], [0, 1], clamp);
  return (
    <AbsoluteFill>
      <Escurece ate={0.55} />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'column', paddingBottom: vertical ? H * 0.12 : 0 }}>
        <div style={{ opacity: op, transform: `scale(${escala})`, fontFamily: FONTE.serifa, fontWeight: 700, fontSize: (vertical ? 0.26 : 0.2) * Math.min(W, H) * (fmt.length + prefixo.length + sufixo.length > 9 ? 0.7 : 1) * 1.6, color: COR.destaque, textShadow: '0 6px 30px rgba(0,0,0,0.8)', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
          {prefixo}{fmt}{sufixo}
        </div>
        {rotulo && (
          <div style={{ opacity: rot, transform: `translateY(${(1 - rot) * 14}px)`, marginTop: 6, fontFamily: FONTE.texto, fontWeight: 700, fontSize: vertical ? 40 : 36, letterSpacing: '0.22em', textTransform: 'uppercase', color: COR.creme, textAlign: 'center', maxWidth: W * 0.85 }}>
            {rotulo}
          </div>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const Citacao: React.FC<{ texto: string; autor?: string }> = ({ texto, autor }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const vertical = H > W;
  const palavras = texto.split(/\s+/);
  return (
    <AbsoluteFill>
      <Escurece ate={0.65} />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', padding: vertical ? '0 9%' : '0 16%', flexDirection: 'column' }}>
        <div style={{ fontFamily: FONTE.serifa, fontSize: 260, lineHeight: 0.6, color: COR.destaque, opacity: interpolate(f, [0, 10], [0, 0.55], clamp), height: 110 }}>“</div>
        <div style={{ fontFamily: FONTE.serifaItalica, fontWeight: 400, fontSize: vertical ? 66 : 58, lineHeight: 1.3, color: COR.creme, textAlign: 'center' }}>
          {palavras.map((p, i) => (
            <span key={i} style={{ opacity: interpolate(f, [4 + i * 2, 10 + i * 2], [0, 1], clamp) }}>{p} </span>
          ))}
        </div>
        {autor && (
          <div style={{ marginTop: 36, fontFamily: FONTE.texto, fontWeight: 700, fontSize: 32, letterSpacing: '0.25em', textTransform: 'uppercase', color: COR.destaque, opacity: interpolate(f, [10 + palavras.length * 2, 20 + palavras.length * 2], [0, 1], clamp) }}>
            — {autor}
          </div>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// cartela de capítulo
export const Titulo: React.FC<{ texto: string; sobre?: string }> = ({ texto, sobre }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const vertical = H > W;
  const linha = interpolate(f, [0, 18], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const t = interpolate(f, [6, 26], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  return (
    <AbsoluteFill>
      <Escurece ate={0.6} />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'column', padding: '0 8%', paddingBottom: vertical ? H * 0.1 : 0 }}>
        {sobre && (
          <div style={{ fontFamily: FONTE.texto, fontWeight: 700, fontSize: vertical ? 34 : 30, letterSpacing: '0.45em', textTransform: 'uppercase', color: COR.destaque, opacity: linha, marginBottom: 26 }}>
            {sobre}
          </div>
        )}
        <div style={{ width: W * 0.5 * linha, height: 2, background: COR.destaque, opacity: 0.8 }} />
        <div style={{ margin: '34px 0', fontFamily: FONTE.serifa, fontWeight: 700, fontSize: (vertical ? 0.1 : 0.085) * Math.min(W, H) * 1.6 * (texto.length > 22 ? 0.72 : 1), lineHeight: 1.08, color: COR.texto, textAlign: 'center', opacity: t, filter: `blur(${(1 - t) * 14}px)`, transform: `scale(${1.08 - 0.08 * t})`, textShadow: '0 6px 30px rgba(0,0,0,0.7)' }}>
          {texto}
        </div>
        <div style={{ width: W * 0.5 * linha, height: 2, background: COR.destaque, opacity: 0.8 }} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
