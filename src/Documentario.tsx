// Monta o documentário: cenas cortadas no ritmo da narração, câmera nas fotos,
// elementos no instante da fala, legendas, trilha e efeitos sonoros.
import React from 'react';
import { AbsoluteFill, Audio, Easing, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Foto, type PinoAgendado } from './Foto';
import { Carimbo, Citacao, DataMaquina, Numero, Titulo } from './Elementos';
import { Legendas } from './Legendas';
import { momento } from './tempo';
import { FPS, TRANSICAO } from './tema';
import type { Camera, Cena, Dados, Elemento } from './tipos';

const CAUDA = 1.5; // segundos depois da última palavra

export const duracaoEmFrames = (d: Dados) => Math.ceil((d.tempos.duracao + CAUDA) * FPS);

type Agendado = { e: Elemento; f: number };

function plano(d: Dados) {
  const total = duracaoEmFrames(d);
  const cenas = d.roteiro.cenas;
  return cenas.map((c, i) => {
    const ini = i === 0 ? 0 : Math.round(((d.tempos.cenas[c.id]?.de ?? 0) - 0.15) * FPS);
    const fim = i === cenas.length - 1 ? total : Math.round(((d.tempos.cenas[cenas[i + 1].id]?.de ?? 0) - 0.15) * FPS);
    const elementos: Agendado[] = (c.elementos ?? []).map((e) => ({ e, f: Math.round(momento(d.tempos, c.id, e.em) * FPS) - ini }));
    return { c, ini, dur: Math.max(1, fim - ini), elementos };
  });
}

function cameraPadrao(c: Cena, i: number, iw: number | undefined, ih: number | undefined, vertical: boolean): Camera {
  if (c.camera) return c.camera;
  if (c.elementos?.some((e) => e.tipo === 'pino')) return 'foco';
  const larga = iw && ih ? iw / ih > 1.2 : false;
  const ciclo: Camera[] = vertical && larga ? ['pan-dir', 'zoom-in', 'pan-esq', 'zoom-out'] : ['zoom-in', 'pan-dir', 'zoom-out', 'pan-esq'];
  return ciclo[i % ciclo.length];
}

const SOM: Partial<Record<Elemento['tipo'], { arq: string; vol: number }>> = {
  carimbo: { arq: 'carimbo', vol: 0.8 },
  numero: { arq: 'impacto', vol: 0.45 },
  titulo: { arq: 'impacto', vol: 0.55 },
  pino: { arq: 'pino', vol: 0.4 },
  citacao: { arq: 'woosh', vol: 0.25 },
};

const CenaVisual: React.FC<{ d: Dados; c: Cena; i: number; dur: number; elementos: Agendado[]; primeira: boolean }> = ({ d, c, i, dur, elementos, primeira }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const m = c.img ? d.midia[c.img] : undefined;
  const pinos: PinoAgendado[] = elementos.filter((a) => a.e.tipo === 'pino').map((a) => ({ ...(a.e as Extract<Elemento, { tipo: 'pino' }>), f: a.f + (primeira ? 0 : TRANSICAO) }));
  const primeiroPino = pinos[0];
  const foco: [number, number] | undefined = c.foco ?? (primeiroPino ? [primeiroPino.x, primeiroPino.y] : undefined);
  const off = primeira ? 0 : TRANSICAO;
  const entrada = primeira ? 1 : interpolate(f, [0, TRANSICAO], [0, 1], { extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad) });
  // tremida de câmera quando um carimbo bate
  let tx = 0, ty = 0;
  for (const a of elementos) {
    if (a.e.tipo !== 'carimbo') continue;
    const k = f - (a.f + off + 4);
    if (k >= 0 && k < 10) { const amp = 14 * (1 - k / 10); tx += amp * Math.sin(k * 2.7); ty += amp * Math.cos(k * 3.3); }
  }
  return (
    <AbsoluteFill style={{ opacity: entrada, transform: `translate(${tx}px,${ty}px)` }}>
      <Foto src={c.img ? `projetos/${d.slug}/img/${c.img}` : undefined} iw={m?.w} ih={m?.h} credito={m?.credito} pinos={pinos}
        camera={cameraPadrao(c, i, m?.w, m?.h, H > W)} foco={foco} duracao={dur + (primeira ? 0 : TRANSICAO)} />
      {elementos.filter((a) => a.e.tipo !== 'pino').map((a, k) => (
        <Sequence key={k} from={a.f + off} layout="none">
          <ElementoVisual e={a.e} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

const ElementoVisual: React.FC<{ e: Elemento }> = ({ e }) => {
  switch (e.tipo) {
    case 'carimbo': return <Carimbo {...e} />;
    case 'data': return <DataMaquina texto={e.texto} />;
    case 'numero': return <Numero {...e} />;
    case 'citacao': return <Citacao texto={e.texto} autor={e.autor} />;
    case 'titulo': return <Titulo texto={e.texto} sobre={e.sobre} />;
    default: return null;
  }
};

const Acabamento: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(0,0,0,0.78) 100%)' }} />
      <AbsoluteFill style={{ opacity: 0.09, mixBlendMode: 'overlay' }}>
        <svg width="100%" height="100%">
          <filter id="grao"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={f % 12} /></filter>
          <rect width="100%" height="100%" filter="url(#grao)" />
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const Documentario: React.FC<Dados> = (d) => {
  const f = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const cenas = plano(d);
  const fadeGeral = interpolate(f, [0, 15, durationInFrames - 30, durationInFrames - 1], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const volMusica = d.roteiro.volumeMusica ?? 0.14;
  const musica = d.roteiro.musica === undefined ? 'padrao.wav' : d.roteiro.musica;
  // citações já mostram o texto na tela: a legenda some enquanto elas estão visíveis
  const ocultar: [number, number][] = cenas.flatMap(({ c, ini, dur, elementos }) =>
    elementos.filter((a) => a.e.tipo === 'citacao').map((a) => [(ini + a.f) / FPS, (ini + dur) / FPS] as [number, number]));

  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      <AbsoluteFill style={{ opacity: fadeGeral }}>
        {cenas.map(({ c, ini, dur, elementos }, i) => {
          const from = i === 0 ? 0 : ini - TRANSICAO;
          return (
            <Sequence key={c.id} from={from} durationInFrames={dur + (i === 0 ? 0 : TRANSICAO)} name={c.id}>
              <CenaVisual d={d} c={c} i={i} dur={dur} elementos={elementos} primeira={i === 0} />
              {i > 0 && <Audio src={staticFile('sons/woosh.wav')} volume={0.3} />}
              {elementos.map((a, k) => {
                const s = SOM[a.e.tipo];
                return s ? (
                  <Sequence key={k} from={a.f + (i === 0 ? 0 : TRANSICAO)} durationInFrames={75} layout="none">
                    <Audio src={staticFile(`sons/${s.arq}.wav`)} volume={s.vol} />
                  </Sequence>
                ) : null;
              })}
              {elementos.filter((a) => a.e.tipo === 'data').map((a, k) => {
                const n = Math.min(24, (a.e as { texto: string }).texto.replace(/\s/g, '').length);
                return Array.from({ length: n }, (_, j) => (
                  <Sequence key={`${k}-${j}`} from={a.f + (i === 0 ? 0 : TRANSICAO) + j * 2} durationInFrames={4} layout="none">
                    <Audio src={staticFile('sons/tecla.wav')} volume={0.35} />
                  </Sequence>
                ));
              })}
            </Sequence>
          );
        })}
        {d.roteiro.legendas !== false && <Legendas palavras={d.tempos.palavras} roteiro={d.roteiro} ocultar={ocultar} />}
        <Acabamento />
      </AbsoluteFill>
      <Audio src={staticFile(`projetos/${d.slug}/${d.tempos.audio}`)} />
      {musica && (
        <Audio src={staticFile(`musica/${musica}`)} loop
          volume={(k) => volMusica * interpolate(k, [0, 45, durationInFrames - 60, durationInFrames], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })} />
      )}
    </AbsoluteFill>
  );
};
