// Fundo de uma cena: imagem de arquivo com movimento de câmera (Ken Burns) e pinos de mapa.
import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { COR, FILTRO_FOTO, FONTE } from './tema';
import type { Camera } from './tipos';

export type PinoAgendado = { x: number; y: number; rotulo?: string; f: number };

type Props = {
  src?: string;
  iw?: number;
  ih?: number;
  camera: Camera;
  foco?: [number, number];
  duracao: number; // frames
  credito?: string;
  pinos: PinoAgendado[];
};

const suave = Easing.inOut(Easing.sin);

export const Foto: React.FC<Props> = ({ src, iw, ih, camera, foco, duracao, credito, pinos }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  if (!src || !iw || !ih) return <FundoEscuro />;

  const p = interpolate(f, [0, Math.max(1, duracao)], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: suave });
  const fx = (foco?.[0] ?? 50) / 100, fy = (foco?.[1] ?? 50) / 100;
  let z = 1.1, cx = fx, cy = fy;
  switch (camera) {
    case 'zoom-in': z = 1.03 + 0.17 * p; break;
    case 'zoom-out': z = 1.2 - 0.17 * p; break;
    case 'pan-esq': z = 1.12; cx = 0.64 - 0.28 * p; break;
    case 'pan-dir': z = 1.12; cx = 0.36 + 0.28 * p; break;
    case 'sobe': z = 1.12; cy = 0.64 - 0.28 * p; break;
    case 'desce': z = 1.12; cy = 0.36 + 0.28 * p; break;
    case 'foco': z = 1.02 + 0.6 * p; cx = 0.5 + (fx - 0.5) * p; cy = 0.5 + (fy - 0.5) * p; break;
    case 'parada': z = 1.06 + 0.02 * p; break;
  }
  const s0 = Math.max(W / iw, H / ih);
  const dw = iw * s0 * z, dh = ih * s0 * z;
  const left = Math.min(0, Math.max(W - dw, W / 2 - cx * dw));
  const top = Math.min(0, Math.max(H - dh, H / 2 - cy * dh));
  const vertical = H > W;

  return (
    <AbsoluteFill style={{ backgroundColor: COR.fundo, overflow: 'hidden' }}>
      <Img src={staticFile(src)} style={{ position: 'absolute', left, top, width: dw, height: dh, filter: FILTRO_FOTO }} />
      {pinos.map((pn, i) => (
        <Pino key={i} x={left + (pn.x / 100) * dw} y={top + (pn.y / 100) * dh} rotulo={pn.rotulo} f={f - pn.f} esquerda={left + (pn.x / 100) * dw > W * 0.6} />
      ))}
      {credito && (
        <div style={{ position: 'absolute', right: 28, bottom: vertical ? 40 : 22, maxWidth: W * 0.6, textAlign: 'right', fontFamily: FONTE.texto, fontWeight: 500, fontSize: 17, color: 'rgba(255,255,255,0.5)', textShadow: '0 1px 4px rgba(0,0,0,0.9)' }}>
          {credito}
        </div>
      )}
    </AbsoluteFill>
  );
};

export const FundoEscuro: React.FC = () => {
  const f = useCurrentFrame();
  const x = 50 + 12 * Math.sin(f / 90), y = 40 + 8 * Math.cos(f / 110);
  return <AbsoluteFill style={{ background: `radial-gradient(ellipse at ${x}% ${y}%, #2a231b 0%, #110e0b 45%, ${COR.fundo} 100%)` }} />;
};

const Pino: React.FC<{ x: number; y: number; rotulo?: string; f: number; esquerda: boolean }> = ({ x, y, rotulo, f, esquerda }) => {
  if (f < 0) return null;
  const queda = interpolate(f, [0, 10], [-90, 0], { extrapolateRight: 'clamp', easing: Easing.bounce });
  const op = interpolate(f, [0, 4], [0, 1], { extrapolateRight: 'clamp' });
  const linha = interpolate(f, [8, 20], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const texto = interpolate(f, [16, 26], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const ondas = [0, 20, 40].map((d) => ((f - 10 + d) % 60) / 60).filter((v) => f >= 10 && v >= 0);
  const L = 120;
  return (
    <div style={{ position: 'absolute', left: x, top: y, opacity: op }}>
      {ondas.map((v, i) => (
        <div key={i} style={{ position: 'absolute', left: -60 * v, top: -60 * v, width: 120 * v, height: 120 * v, borderRadius: '50%', border: `3px solid ${COR.carimbo}`, opacity: 1 - v }} />
      ))}
      <div style={{ position: 'absolute', left: -14, top: -14 + queda, width: 28, height: 28, borderRadius: '50%', background: COR.carimbo, border: '5px solid #fff', boxShadow: '0 4px 14px rgba(0,0,0,0.7)' }} />
      {rotulo && (
        <>
          <div style={{ position: 'absolute', top: -1.5, [esquerda ? 'right' : 'left']: 20, width: L * linha, height: 3, background: '#fff' }} />
          <div style={{ position: 'absolute', top: -34, [esquerda ? 'right' : 'left']: 20 + L + 10, whiteSpace: 'nowrap', opacity: texto, transform: `translateX(${(1 - texto) * (esquerda ? 20 : -20)}px)`, fontFamily: FONTE.maquina, fontWeight: 700, fontSize: 46, color: '#fff', background: 'rgba(0,0,0,0.65)', padding: '6px 18px', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
            {rotulo}
          </div>
        </>
      )}
    </div>
  );
};
