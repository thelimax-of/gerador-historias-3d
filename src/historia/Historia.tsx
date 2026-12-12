// Modelo "historia": animação 3D cartoon narrada, com legenda karaokê e cartelas de texto.
import React, { useLayoutEffect, useMemo } from 'react';
import { AbsoluteFill, Audio, Easing, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { loadFont as montserrat } from '@remotion/google-fonts/Montserrat';
import { loadFont as lora } from '@remotion/google-fonts/Lora';
import { Boneco, type Visual } from './Boneco';
import { Caixa, Caminhao, Comodo, Console, Mesa, Presente, Rua, Arvore } from './Cenarios';
import { FPS } from '../tema';
import { momento, norm } from '../tempo';
import type { Ator, CenaHistoria, Dados, Gestos, Palavra, Plano, Tempos, V3 } from '../tipos';

const sub = { subsets: ['latin', 'latin-ext'] as ('latin' | 'latin-ext')[] };
const FONTE_LEGENDA = montserrat('normal', { weights: ['900'], ...sub }).fontFamily;
const FONTE_CARTELA = lora('normal', { weights: ['600'], ...sub }).fontFamily;
const CAUDA = 1.2;

export const duracaoHistoria = (d: Dados) => Math.ceil((d.tempos.duracao + CAUDA) * FPS);

const suave = Easing.inOut(Easing.cubic);
const mix = (a: V3, b: V3, p: number): V3 => [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p, a[2] + (b[2] - a[2]) * p];

// câmera da cena: vai do plano "de" ao plano "para", com leve balanço de mão
const Camera: React.FC<{ de: Plano; para?: Plano; p: number; t: number }> = ({ de, para, p, t }) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    const e = suave(p);
    const pos = para ? mix(de.pos, para.pos, e) : de.pos;
    const alvo = para ? mix(de.alvo, para.alvo, e) : de.alvo;
    camera.position.set(pos[0] + Math.sin(t * 0.7) * 0.03, pos[1] + Math.sin(t * 0.9) * 0.02, pos[2]);
    camera.lookAt(alvo[0], alvo[1], alvo[2]);
    camera.updateProjectionMatrix();
  }, [camera, de, para, p, t]);
  return null;
};

const silabas = (w: string) => Math.max(1, (norm(w).match(/[aeiou]+/g) ?? []).length);
// abertura da boca: abre e fecha uma vez por sílaba enquanto a palavra é dita
function bocaEm(T: number, ws: Palavra[]) {
  for (const w of ws) {
    if (T >= w.de && T <= w.ate) {
      const u = (T - w.de) / Math.max(0.06, w.ate - w.de);
      return 0.2 + 0.8 * Math.abs(Math.sin(Math.PI * silabas(w.t) * u));
    }
  }
  return 0;
}
// 1 enquanto fala, caindo suave nas pausas (para os gestos)
function falaEm(T: number, ws: Palavra[]) {
  let m = 0;
  for (const w of ws) { const d = T < w.de ? w.de - T : T > w.ate ? T - w.ate : 0; m = Math.max(m, 1 - d / 0.6); }
  return Math.max(0, m);
}
const ang = (a: number, b: number, e: number) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * e; };
const rad = (g?: number) => ((g ?? 0) * Math.PI) / 180;

const AtorEmCena: React.FC<{ a: Ator; visual: Visual; p: number; t: number; T: number; cena: string; tempos: Tempos; semente: number }> = ({ a, visual, p, t, T, cena, tempos, semente }) => {
  // estado atual = gestos base + ações cujo trecho já foi narrado
  const acoes = useMemo(() => (a.acoes ?? []).map((x) => ({ ...x, tc: momento(tempos, cena, x.em) })).sort((x, y) => x.tc - y.tc), [a, tempos, cena]);
  const g: Gestos = { ...a };
  let mudouEm = -99;
  for (const x of acoes) {
    if (x.tc > T) break;
    Object.assign(g, x);
    if (x.expressao || x.chorando !== undefined || x.pulando) mudouEm = x.tc;
  }
  const reacao = Math.max(0, 1 - (T - mudouEm) / 0.45);

  // caminhada com aceleração e freada; ao chegar, vira para o lado pedido
  const anda = a.acao === 'andar' && a.para;
  const ate = a.ate ?? 0.8;
  const pw = Math.min(1, Math.max(0, p / ate));
  const e = pw * pw * (3 - 2 * pw);
  const andando = anda ? Math.min(1, 6 * pw * (1 - pw)) : 0;
  const pos: V3 = anda ? mix(a.pos, a.para!, e) : [...a.pos];
  if (a.acao === 'sentado') pos[1] += 0.58 - 0.62 * (visual.altura ?? 1);
  const dir = anda ? Math.atan2(a.para![0] - a.pos[0], a.para![2] - a.pos[2]) : rad(g.rot);
  const final = g.rot !== undefined ? rad(g.rot) : dir;
  const rot = anda ? ang(dir, final, Math.min(1, Math.max(0, (pw - 0.92) / 0.08))) : rad(g.rot);

  // boca sincronizada com a narração da cena (ou a partir de um trecho)
  const ws = useMemo(() => {
    if (!g.falando) return [];
    const doCena = tempos.palavras.filter((w) => w.cena === cena);
    if (typeof g.falando !== 'string') return doCena;
    const de = momento(tempos, cena, g.falando) - 0.01;
    return doCena.filter((w) => w.de >= de);
  }, [g.falando, tempos, cena]);

  return (
    <group position={pos} rotation={[0, rot, 0]}>
      <Boneco v={visual} p={{
        t, semente, andando, sentado: a.acao === 'sentado', boca: bocaEm(T, ws), fala: falaEm(T, ws), reacao,
        expressao: g.expressao, chorando: g.chorando, segurando: g.segurando, jogando: g.jogando, acenando: g.acenando, pulando: g.pulando,
        olharY: rad(g.olhar), olharX: rad(g.olharBaixo),
      }}>
        {g.segurando && (g.objeto === 'caixa' ? <Caixa pos={[0, 0.36, 0.36]} esc={[0.5, 0.36, 0.4]} /> : g.objeto === 'presente' ? <Presente pos={[0, 0.36, 0.36]} esc={0.95} /> : <Console pos={[0, 0.31, 0.37]} rot={[0.15, 0, 0]} esc={0.85} />)}
      </Boneco>
    </group>
  );
};

const Mundo: React.FC<{ c: CenaHistoria; elenco: Record<string, Visual>; dur: number; t0: number; tempos: Tempos }> = ({ c, elenco, dur, t0, tempos }) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const p = interpolate(f, [0, Math.max(1, dur)], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const noite = !!c.noite;
  const interno = (c.cenario ?? 'rua') !== 'rua';
  const ceu = noite ? '#1a2350' : '#9fd6f2';
  const inicioTela = useMemo(() => (c.tela ? momento(tempos, c.id, c.tela.em) : 0), [c, tempos]);
  const telaTexto = c.tela ? { texto: c.tela.texto, n: Math.max(0, Math.floor((t + t0 - inicioTela) * 16)), cor: c.tela.cor ?? '#ffffff', fundo: c.tela.fundo ?? '#1b2a6b', fonte: FONTE_LEGENDA } : undefined;
  const cam = c.cam ?? { de: { pos: [0, 1.6, 9] as V3, alvo: [0, 1.2, 2] as V3 } };
  return (
    <>
      <color attach="background" args={[ceu]} />
      <fog attach="fog" args={[ceu, 28, 70]} />
      <hemisphereLight args={[noite ? '#6c7cc4' : '#eaf6ff', noite ? '#1d2233' : '#8a9a6a', interno ? (noite ? 1.35 : 1.3) : noite ? 0.7 : 1.5]} />
      <directionalLight position={[7, 12, 8]} intensity={interno ? 0.25 : noite ? 0.7 : 2.4} color={noite ? '#9fb0ff' : '#fff6e5'} castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-18} shadow-camera-right={18} shadow-camera-top={18} shadow-camera-bottom={-18} shadow-bias={-0.0004} shadow-normalBias={0.03} />
      {interno && noite && <ambientLight intensity={1.1} color="#9aa6e6" />}
      <Camera de={cam.de} para={cam.para} p={p} t={t} />
      {(c.cenario ?? 'rua') === 'rua' ? <Rua noite={noite} t={t + t0} /> : <Comodo noite={noite} mobilia={c.cenario === 'sala' ? 'sala' : 'quarto'} tv={c.tv ?? (c.tela ? c.tela.fundo ?? '#1b2a6b' : undefined)} t={t + t0} telaTexto={telaTexto} />}
      {(c.objetos ?? []).map((o, i) => {
        const rot: V3 = [0, ((o.rot ?? 0) * Math.PI) / 180, 0];
        const q = Math.min(1, p / (o.ate ?? 0.6));
        const e = 1 - Math.pow(1 - q, 3); // chega e freia
        const pos = o.para ? mix(o.pos, o.para, e) : o.pos;
        if (o.tipo === 'mesa') return <group key={i} rotation={rot}><Mesa pos={pos} cor={o.cor} /></group>;
        if (o.tipo === 'console') return <Console key={i} pos={pos} rot={rot} />;
        if (o.tipo === 'arvore') return <Arvore key={i} pos={pos} t={t + t0} />;
        if (o.tipo === 'presente') return <Presente key={i} pos={pos} rot={rot} cor={o.cor} />;
        if (o.tipo === 'caminhao') {
          const dist = o.para ? Math.hypot(o.para[0] - o.pos[0], o.para[2] - o.pos[2]) * e : 0;
          return <Caminhao key={i} pos={pos} rot={rot[1]} cor={o.cor} rodando={dist} />;
        }
        return <Caixa key={i} pos={pos} cor={o.cor} />;
      })}
      {(c.atores ?? []).map((a, i) => {
        const v = elenco[a.quem];
        if (!v) throw new Error(`Personagem "${a.quem}" não está no elenco do roteiro`);
        return <AtorEmCena key={i} a={a} visual={v} p={p} t={t + t0} T={t + t0} cena={c.id} tempos={tempos} semente={i * 7 + 1 + (a.quem.length % 5)} />;
      })}
    </>
  );
};

// cartela de texto: papel claro numa moldura, sobre fundo colorido com luzes flutuando;
// cada palavra aparece no momento em que o narrador a diz
const Cartela: React.FC<{ texto: string; fundo?: string; ws: Palavra[]; t0: number }> = ({ texto, fundo = '#e8913a', ws, t0 }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const T = t0 + f / FPS;
  const palavras = texto.split(/\s+/);
  const quando = useMemo(() => {
    let k = 0, ult = ws[0]?.de ?? t0;
    return palavras.map((p) => {
      for (let j = k; j < ws.length; j++) if (norm(ws[j].t) === norm(p)) { k = j + 1; ult = ws[j].de; return ult; }
      return (ult += 0.18);
    });
  }, [texto, ws, t0]);
  const s = interpolate(f, [0, 12], [0.8, 1], { extrapolateRight: 'clamp', easing: Easing.out(Easing.back(1.8)) });
  const gira = Math.sin(f / 30) * 1.2 + interpolate(f, [0, 12], [-6, 0], { extrapolateRight: 'clamp' });
  const flutua = Math.sin(f / 22) * 10;
  const luzes = Array.from({ length: 18 }, (_, i) => {
    const r = (n: number) => { const x = Math.sin(i * 91.7 + n * 13.3) * 43758.5; return x - Math.floor(x); };
    const y = ((r(1) * H - f * (0.6 + r(2) * 1.4)) % H + H) % H;
    return <div key={i} style={{ position: 'absolute', left: r(3) * W + Math.sin(f / 40 + i) * 30, top: y, width: 20 + r(4) * 60, height: 20 + r(4) * 60, borderRadius: '50%', background: 'rgba(255,240,210,0.18)', filter: 'blur(6px)' }} />;
  });
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 45%, ${fundo} 0%, ${fundo} 45%, #3a2314 140%)`, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      {luzes}
      <div style={{ transform: `scale(${s}) translateY(${flutua}px) rotate(${gira}deg)`, background: '#6e4126', padding: 34, borderRadius: 6, boxShadow: '0 30px 60px rgba(0,0,0,0.4)', width: W * 0.86 }}>
        <div style={{ background: 'radial-gradient(circle at 40% 30%, #f7eedb 0%, #eadcbf 100%)', padding: '90px 60px', textAlign: 'center', fontFamily: FONTE_CARTELA, fontWeight: 600, fontSize: texto.length > 40 ? 76 : 96, lineHeight: 1.22, color: '#2e2219' }}>
          {palavras.map((p, i) => {
            const k = (T - quando[i] + 0.05) * FPS;
            const o = interpolate(k, [0, 6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            return <span key={i} style={{ display: 'inline-block', opacity: o, transform: `translateY(${(1 - o) * 24}px) scale(${0.9 + o * 0.1})`, marginRight: '0.28em' }}>{p}</span>;
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// legenda karaokê: grupos de até 3 palavras em caixa alta; a palavra falada fica amarela
const Legenda: React.FC<{ d: Dados; ocultar: Set<string> }> = ({ d, ocultar }) => {
  const f = useCurrentFrame();
  const { height: H } = useVideoConfig();
  const grupos = useMemo(() => {
    const out: { de: number; ate: number; ps: typeof d.tempos.palavras }[] = [];
    for (const w of d.tempos.palavras) {
      const g = out.at(-1), ant = g?.ps.at(-1);
      const novo = !g || !ant || g.ps.length >= 3 || ant.cena !== w.cena || /[.!?;:,]$/.test(ant.t) || w.de - ant.ate > 0.45 || (g.ps.reduce((s, x) => s + x.t.length, 0) + w.t.length > 16);
      if (novo) out.push({ de: w.de, ate: w.ate, ps: [w] }); else { g!.ps.push(w); g!.ate = w.ate; }
    }
    out.forEach((g, i) => { g.ate = Math.min(g.ate + 0.35, out[i + 1]?.de ?? Infinity); });
    return out;
  }, [d]);
  const t = f / FPS;
  const g = grupos.find((x) => t >= x.de - 0.04 && t < x.ate);
  if (!g || ocultar.has(g.ps[0].cena)) return null;
  const k = (t - g.de) * FPS;
  const pop = interpolate(k, [0, 4], [0.82, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.back(2)) });
  const atual = [...g.ps].reverse().find((w) => t >= w.de - 0.04) ?? g.ps[0];
  return (
    <AbsoluteFill style={{ alignItems: 'center', top: H * 0.6, height: 'auto' }}>
      <div style={{ transform: `scale(${pop})`, display: 'flex', gap: 22, flexWrap: 'wrap', justifyContent: 'center', maxWidth: '88%' }}>
        {g.ps.map((w, i) => (
          <span key={i} style={{
            fontFamily: FONTE_LEGENDA, fontWeight: 900, fontSize: 74, textTransform: 'uppercase', letterSpacing: '0.01em',
            color: w === atual ? '#ffd52e' : '#ffffff', WebkitTextStroke: '12px #000', paintOrder: 'stroke fill',
            textShadow: '0 6px 0 rgba(0,0,0,0.55)',
          }}>
            {w.t.replace(/[.,;:!?]+$/, '')}
          </span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

export const Historia: React.FC<Dados> = (d) => {
  const { width: W, height: H, durationInFrames } = useVideoConfig();
  const cenas = d.roteiro.cenas as unknown as CenaHistoria[];
  const elenco = d.roteiro.elenco ?? {};
  const total = duracaoHistoria(d);
  const plano = cenas.map((c, i) => {
    const ini = i === 0 ? 0 : Math.round(((d.tempos.cenas[c.id]?.de ?? 0) - 0.1) * FPS);
    const fim = i === cenas.length - 1 ? total : Math.round(((d.tempos.cenas[cenas[i + 1].id]?.de ?? 0) - 0.1) * FPS);
    return { c, ini, dur: Math.max(1, fim - ini) };
  });
  const ocultar = new Set(cenas.filter((c) => c.cartela).map((c) => c.id));
  const volMusica = d.roteiro.volumeMusica ?? 0.16;
  const musica = d.roteiro.musica === undefined ? 'piano.wav' : d.roteiro.musica;
  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      {plano.map(({ c, ini, dur }) => (
        <Sequence key={c.id} from={ini} durationInFrames={dur} name={c.id}>
          {c.cartela ? (
            <Cartela texto={c.cartela.texto} fundo={c.cartela.fundo} t0={ini / FPS} ws={d.tempos.palavras.filter((w) => w.cena === c.id)} />
          ) : (
            <ThreeCanvas width={W} height={H} shadows flat camera={{ fov: 42, near: 0.1, far: 200 }}>
              <Mundo c={c} elenco={elenco} dur={dur} t0={ini / FPS} tempos={d.tempos} />
            </ThreeCanvas>
          )}
        </Sequence>
      ))}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 60%, rgba(0,0,0,0.35) 100%)', pointerEvents: 'none' }} />
      {d.roteiro.legendas !== false && <Legenda d={d} ocultar={ocultar} />}
      <Audio src={staticFile(`projetos/${d.slug}/${d.tempos.audio}`)} />
      {musica && (
        <Audio src={staticFile(`musica/${musica}`)} loop
          volume={(k) => volMusica * interpolate(k, [0, 30, durationInFrames - 45, durationInFrames], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })} />
      )}
    </AbsoluteFill>
  );
};
