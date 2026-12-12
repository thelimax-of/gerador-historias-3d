// Personagem cartoon montado com formas simples: cabeça grande, olhos grandes, contorno escuro.
// Tudo nele se mexe sozinho: respira, pisca, mexe os olhos, balança o corpo, gesticula ao falar,
// sincroniza a boca com a narração, chora, reage quando muda de emoção.
import React from 'react';
import { M } from './toon';

export type Visual = {
  pele: string;
  camisa: string;
  listras?: string; // cor das listras da camisa
  calca: string;
  sapato?: string;
  cabelo?: { cor: string; estilo: 'curto' | 'cacheado' | 'lados' | 'coque' | 'careca' };
  oculos?: boolean;
  bigode?: string;
  altura?: number; // 1 = adulto; criança ~0.78
};

export type Expressao = 'neutro' | 'feliz' | 'triste' | 'surpreso';

export type Pose = {
  t: number; // segundos (para animar ciclos)
  semente?: number; // cada personagem pisca e olha em momentos diferentes
  andando: number; // 0..1 (intensidade do ciclo de caminhada)
  sentado?: boolean;
  boca?: number; // 0..1: abertura da boca (sincronizada com a narração)
  fala?: number; // 0..1: quanto está "no meio de uma fala" (gestos)
  expressao?: Expressao;
  chorando?: boolean;
  segurando?: boolean; // braços para frente, segurando algo (o objeto vem em children)
  jogando?: boolean; // dedos/braços mexendo no controle
  acenando?: boolean;
  pulando?: boolean; // pulinhos de alegria
  reacao?: number; // 0..1: pulso logo depois de mudar de emoção (estica e encolhe)
  olharY?: number; // giro da cabeça (rad)
  olharX?: number; // inclinação da cabeça (rad): + olha para baixo
};

const escurecer = (hex: string, f: number) => {
  const n = parseInt(hex.slice(1), 16);
  const c = (s: number) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f)));
  return `#${((c(16) << 16) | (c(8) << 8) | c(0)).toString(16).padStart(6, '0')}`;
};

const hash = (n: number, s: number) => { const x = Math.sin(n * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
// movimento orgânico (soma de senos com fases diferentes)
const ruido = (t: number, s: number) => Math.sin(t * 1.3 + s) * 0.5 + Math.sin(t * 2.7 + s * 1.7) * 0.3 + Math.sin(t * 0.55 + s * 3.1) * 0.2;
const suave = (x: number) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };

// eventos espaçados de forma irregular (piscadas, olhadas): devolve o índice e o tempo desde o início do evento
function agenda(t: number, s: number, min: number, max: number) {
  let ini = hash(0, s) * min, i = 0;
  while (true) {
    const prox = ini + min + hash(i + 1, s) * (max - min);
    if (prox > t || i > 2000) return { i, desde: t - ini };
    ini = prox; i++;
  }
}

function piscada(t: number, s: number) {
  const { i, desde } = agenda(t, s, 1.8, 4.6);
  const fecha = (d: number) => (d < 0 ? 0 : d < 0.06 ? d / 0.06 : d < 0.16 ? 1 - (d - 0.06) / 0.1 : 0);
  return Math.max(fecha(desde), hash(i, s + 9) < 0.25 ? fecha(desde - 0.22) : 0); // às vezes pisca duas vezes
}

function olhada(t: number, s: number) {
  const { i, desde } = agenda(t, s + 50, 0.7, 2.3);
  const alvo = (k: number) => (k === 0 ? [0, 0] : [(hash(k, s + 3) * 2 - 1) * 0.024, (hash(k, s + 4) * 2 - 1) * 0.014]);
  const a = alvo(i - 1), b = alvo(i), e = suave(desde / 0.07);
  return [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e];
}

// lágrimas: gotas que nascem no canto de baixo do olho, escorrem pela bochecha e caem do queixo
const Lagrimas: React.FC<{ t: number; s: number }> = ({ t, s }) => {
  const R = 0.315;
  const gotas: React.ReactNode[] = [];
  for (const l of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const u = (t * 0.75 + k / 3 + hash(k, s + l) * 0.2) % 1;
      const x = (0.115 + u * 0.03) * l;
      let y: number, z: number, esc: number;
      if (u < 0.65) {
        y = -0.02 - (u / 0.65) * 0.2;
        z = Math.sqrt(Math.max(0, R * R - x * x - y * y)) + 0.012;
        esc = 0.5 + u;
      } else {
        const q = (u - 0.65) / 0.35;
        y = -0.22 - q * q * 0.9;
        z = 0.2 + q * 0.12;
        esc = 1.1 * (1 - q * 0.6);
      }
      gotas.push(
        <M key={`${l}${k}`} cor="#8fd8ff" pos={[x, y, z]} esc={[esc, esc * 1.35, esc]} brilho="#bdeaff" intensidade={0.35} contorno={1.5} sombra={false}>
          <sphereGeometry args={[0.022, 10, 10]} />
        </M>,
      );
    }
    // rastro molhado na bochecha
    for (let k = 0; k < 6; k++) {
      const y = -0.03 - k * 0.032, x = (0.115 + k * 0.004) * l;
      gotas.push(<M key={`r${l}${k}`} cor="#a8e1ff" pos={[x, y, Math.sqrt(R * R - x * x - y * y) - 0.002]} contorno={false} sombra={false}><sphereGeometry args={[0.014, 8, 8]} /></M>);
    }
  }
  return <>{gotas}</>;
};

export const Boneco: React.FC<{ v: Visual; p: Pose; children?: React.ReactNode }> = ({ v, p, children }) => {
  const s = p.semente ?? 1;
  const t = p.t;
  const alt = v.altura ?? 1;
  const triste = p.expressao === 'triste', feliz = p.expressao === 'feliz', surpreso = p.expressao === 'surpreso';
  const sentado = !!p.sentado;
  const boca = Math.min(1, Math.max(0, p.boca ?? 0));
  const fala = p.fala ?? 0;
  const reacao = p.reacao ?? 0;
  const pisca = piscada(t, s);
  const [ox, oy] = olhada(t, s);

  // corpo
  const ciclo = t * 9;
  const passo = Math.sin(ciclo) * 0.6 * p.andando;
  const quica = Math.abs(Math.sin(ciclo)) * 0.05 * p.andando;
  const pulo = p.pulando ? Math.abs(Math.sin(t * 6.5)) * 0.16 : feliz && !sentado && p.andando < 0.1 ? Math.abs(Math.sin(t * 3.2)) * 0.02 : 0;
  const respira = Math.sin(t * 2.1 + s) * 0.018;
  const soluco = p.chorando ? Math.pow(Math.max(0, Math.sin(t * 5.5)), 6) * 0.05 : 0;
  const inclina = 0.12 * p.andando + (triste ? 0.12 : 0) + (surpreso ? -0.08 : 0) + soluco * 1.5; // para frente
  const balanco = ruido(t * 0.8, s) * 0.035 + Math.sin(ciclo) * 0.05 * p.andando;
  const estica = 1 + reacao * 0.12 * Math.sin(reacao * Math.PI * 3);

  // cabeça
  const cabX = (p.olharX ?? 0) + (triste ? 0.2 : 0) + ruido(t * 0.9, s + 2) * 0.05 + boca * 0.07 + soluco * 2 - (surpreso ? 0.08 : 0);
  const cabY = (p.olharY ?? 0) + ruido(t * 0.7, s + 5) * 0.09 + fala * Math.sin(t * 2.3 + s) * 0.1;
  const cabZ = ruido(t * 0.6, s + 7) * 0.06 + (feliz ? Math.sin(t * 2.4) * 0.06 : 0);

  // braços: [ombro x (para frente é negativo), ombro z (abre), cotovelo]
  const bracos = [-1, 1].map((l) => {
    const idle = ruido(t * 0.9, s + l * 4) * 0.08;
    if (p.acenando && l < 0) return [-0.3, -2.5 + Math.sin(t * 11) * 0.35, -0.5];
    if (p.segurando) {
      const mexe = p.jogando ? Math.sin(t * 13 + l) * 0.05 + Math.sin(t * 7.1 + l * 2) * 0.04 : 0;
      return [-0.62 + mexe, 0.08 * l, -0.95 + mexe];
    }
    if (sentado) return [-0.45 + idle * 0.5, 0.15 * l, -0.75];
    if (p.andando > 0.05) return [-passo * l * 0.9, 0.12 * l, -0.35 - p.andando * 0.2];
    // gesticula ao falar: braço da frente sobe e desenha no ar
    const g = fala * (l > 0 ? 1 : 0.45);
    const gx = -0.25 - g * (0.55 + ruido(t * 2.2, s + l) * 0.35);
    const gc = -0.2 - g * (0.9 + Math.sin(t * 3.4 + l) * 0.35);
    return [gx + idle, (0.12 + g * 0.25 + (triste ? -0.05 : 0)) * l, gc];
  });
  const ombroY = 0.5 + respira * 0.6 - (triste ? 0.025 : 0) + soluco * 0.4;

  // olhos e pálpebras
  const palpebra = Math.max(pisca, triste ? 0.4 : feliz ? 0.18 : surpreso ? 0 : 0.12);
  const palpebraBaixo = feliz ? 0.28 : 0;
  const pupila = p.chorando ? 1.25 : surpreso ? 0.8 : 1;
  const olhoEsc = surpreso ? 1.15 : 1;

  // sobrancelhas
  const sobeSobr = (surpreso ? 0.05 : 0) + boca * 0.015 + reacao * 0.03;
  const inclSobr = triste || p.chorando ? 0.38 : feliz ? -0.12 : 0;

  // boca
  const abre = boca;
  const cabeloCor = v.cabelo?.cor ?? '#3a2618';
  const sapato = v.sapato ?? '#f2f2f2';
  const corBoca = '#5b1f1f';

  return (
    <group scale={alt}>
      <group position={[0, quica + pulo, 0]} scale={[2 - estica, estica, 2 - estica]}>
        {/* pernas (giram no quadril) */}
        {[-1, 1].map((l) => (
          <group key={l} position={[0.1 * l, 0.62, 0]} rotation={[sentado ? -Math.PI / 2 : passo * l, 0, sentado ? 0.06 * l : 0]}>
            <M cor={v.calca} pos={[0, -0.15, 0]}><capsuleGeometry args={[0.095, 0.2, 6, 12]} /></M>
            <group position={[0, -0.3, 0]} rotation={[sentado ? Math.PI / 2 + Math.sin(t * 1.7 + l * 2) * 0.08 : Math.max(0, -passo * l) * 1.1, 0, 0]}>
              <M cor={v.calca} pos={[0, -0.12, 0]}><capsuleGeometry args={[0.09, 0.16, 6, 12]} /></M>
              <M cor={sapato} pos={[0, -0.27, 0.06]}><boxGeometry args={[0.17, 0.1, 0.28]} /></M>
            </group>
          </group>
        ))}
        {/* tronco, braços e cabeça giram juntos a partir do quadril */}
        <group position={[0, 0.62, 0]} rotation={[inclina, 0, balanco]}>
          <group position={[0, 0.3, 0]} scale={[1 + respira * 0.5, 1 + respira, 1 + respira * 0.5]}>
            <M cor={v.camisa}><capsuleGeometry args={[0.22, 0.32, 6, 16]} /></M>
            {v.listras && [-0.12, 0, 0.12].map((y) => (
              <M key={y} cor={v.listras!} pos={[0, y, 0]} contorno={false}><cylinderGeometry args={[0.226, 0.226, 0.05, 20]} /></M>
            ))}
          </group>
          {[-1, 1].map((l, i) => {
            const [bx, bz, cot] = bracos[i];
            return (
              <group key={l} position={[0.29 * l, ombroY, 0]} rotation={[bx, 0, bz]}>
                <M cor={v.camisa} pos={[0, -0.12, 0]}><capsuleGeometry args={[0.072, 0.15, 6, 10]} /></M>
                <group position={[0, -0.24, 0]} rotation={[cot, 0, 0]}>
                  <M cor={v.camisa} pos={[0, -0.09, 0]}><capsuleGeometry args={[0.066, 0.12, 6, 10]} /></M>
                  <M cor={v.pele} pos={[0, -0.21, 0]}><sphereGeometry args={[0.075, 12, 12]} /></M>
                </group>
              </group>
            );
          })}
          {children}
          {/* cabeça */}
          <group position={[0, 0.88, 0]} rotation={[cabX, cabY, cabZ]}>
            <M cor={v.pele}><sphereGeometry args={[0.31, 24, 24]} /></M>
            {[-1, 1].map((l) => <M key={l} cor={v.pele} pos={[0.3 * l, -0.02, 0]}><sphereGeometry args={[0.065, 10, 10]} /></M>)}
            <M cor={escurecer(v.pele, 0.85)} pos={[0, -0.05, 0.31]}><sphereGeometry args={[0.05, 12, 12]} /></M>
            {/* bochechas coradas quando feliz ou chorando */}
            {(feliz || p.chorando) && [-1, 1].map((l) => (
              <M key={l} cor="#f08a7a" pos={[0.19 * l, -0.08, 0.23]} esc={[1, 0.6, 0.4]} contorno={false} sombra={false}><sphereGeometry args={[0.05, 10, 10]} /></M>
            ))}
            {/* olhos */}
            {[-1, 1].map((l) => (
              <group key={l} position={[0.105 * l, 0.06, 0.255]} scale={olhoEsc}>
                <M cor="#ffffff" contorno={2.5}><sphereGeometry args={[0.09, 16, 16]} /></M>
                <group position={[ox, oy, 0]} scale={pupila}>
                  <M cor="#16110e" pos={[0, 0, 0.068]} contorno={false}><sphereGeometry args={[0.042, 12, 12]} /></M>
                  <M cor="#ffffff" pos={[0.016, 0.018, 0.104]} contorno={false} sombra={false}><sphereGeometry args={[0.013, 8, 8]} /></M>
                  {p.chorando && <M cor="#ffffff" pos={[-0.014, -0.016, 0.104]} contorno={false} sombra={false}><sphereGeometry args={[0.008, 8, 8]} /></M>}
                </group>
                {/* pálpebra de cima: desce para piscar; fica meio fechada quando triste */}
                <group rotation={[0, 0, (triste || p.chorando ? -0.3 : feliz ? 0.1 : 0) * l]}>
                  <M cor={v.pele} contorno={2} sombra={false}>
                    <sphereGeometry args={[0.095, 16, 12, 0, Math.PI * 2, 0, Math.PI * Math.max(0.02, palpebra)]} />
                  </M>
                </group>
                {palpebraBaixo > 0 && pisca < 0.5 && (
                  <M cor={v.pele} contorno={2} sombra={false}>
                    <sphereGeometry args={[0.095, 16, 12, 0, Math.PI * 2, Math.PI * (1 - palpebraBaixo), Math.PI * palpebraBaixo]} />
                  </M>
                )}
              </group>
            ))}
            {p.chorando && <Lagrimas t={t} s={s} />}
            {/* sobrancelhas */}
            {[-1, 1].map((l) => (
              <M key={l} cor={escurecer(cabeloCor === '#e8e8e8' ? '#9a9a9a' : cabeloCor, 0.9)} pos={[0.105 * l, 0.19 + sobeSobr + (inclSobr > 0 ? 0.01 : 0), 0.272]} rot={[0, 0, inclSobr * l]} contorno={false}>
                <boxGeometry args={[0.11, 0.026, 0.02]} />
              </M>
            ))}
            {/* boca */}
            <group position={[0, -0.15, 0.272]} rotation={[0, 0, ruido(t, s + 11) * 0.06]}>
              {abre > 0.04 ? (
                <>
                  <M cor={corBoca} esc={[feliz ? 1.2 - abre * 0.15 : 1 - abre * 0.2, 0.18 + abre * 0.95, 0.5]} contorno={false}><sphereGeometry args={[0.062, 14, 12]} /></M>
                  {abre > 0.35 && <M cor="#e56b6f" pos={[0, -0.03 * abre, 0.012]} esc={[1, 0.5, 0.5]} contorno={false}><sphereGeometry args={[0.03, 10, 8]} /></M>}
                </>
              ) : surpreso ? (
                <M cor={corBoca} esc={[0.7, 0.8, 0.5]} contorno={false}><sphereGeometry args={[0.06, 12, 12]} /></M>
              ) : feliz ? (
                <M cor={corBoca} rot={[0, 0, Math.PI]} contorno={false}><torusGeometry args={[0.075, 0.017, 6, 16, Math.PI]} /></M>
              ) : triste || p.chorando ? (
                <M cor={corBoca} pos={[0, -0.04, -0.005]} contorno={false}><torusGeometry args={[0.06, 0.015, 6, 16, Math.PI]} /></M>
              ) : (
                <M cor={corBoca} esc={[1, 0.16, 0.5]} contorno={false}><sphereGeometry args={[0.06, 12, 12]} /></M>
              )}
            </group>
            {v.bigode && <M cor={v.bigode} pos={[0, -0.1 - abre * 0.01, 0.29]} rot={[0, 0, Math.PI / 2]} contorno={2.5}><capsuleGeometry args={[0.03, 0.12, 4, 8]} /></M>}
            {v.oculos && (
              <group position={[0, 0.06, 0.33]}>
                {[-1, 1].map((l) => <M key={l} cor="#2b2b2b" pos={[0.105 * l, 0, 0]} contorno={false}><torusGeometry args={[0.1, 0.014, 6, 20]} /></M>)}
                <M cor="#2b2b2b" contorno={false}><boxGeometry args={[0.03, 0.015, 0.015]} /></M>
              </group>
            )}
            <Cabelo estilo={v.cabelo?.estilo ?? 'curto'} cor={cabeloCor} t={t} />
          </group>
        </group>
      </group>
    </group>
  );
};

const Cabelo: React.FC<{ estilo: NonNullable<Visual['cabelo']>['estilo']; cor: string; t: number }> = ({ estilo, cor, t }) => {
  if (estilo === 'careca') return null;
  if (estilo === 'curto') return <M cor={cor} pos={[0, 0.03, -0.02]} rot={[-0.35, 0, 0]}><sphereGeometry args={[0.325, 24, 16, 0, Math.PI * 2, 0, 1.25]} /></M>;
  if (estilo === 'lados') return (
    <>
      {[-1, 1].map((l) => <M key={l} cor={cor} pos={[0.27 * l, 0.02, -0.08]}><sphereGeometry args={[0.11, 10, 10]} /></M>)}
      <M cor={cor} pos={[0, 0.02, -0.25]}><sphereGeometry args={[0.15, 10, 10]} /></M>
    </>
  );
  if (estilo === 'coque') return (
    <>
      <M cor={cor} pos={[0, 0.03, -0.02]} rot={[-0.35, 0, 0]}><sphereGeometry args={[0.325, 24, 16, 0, Math.PI * 2, 0, 1.3]} /></M>
      <M cor={cor} pos={[0, 0.3 + Math.sin(t * 4) * 0.008, -0.18]}><sphereGeometry args={[0.13, 12, 12]} /></M>
    </>
  );
  // cacheado: bolinhas cobrindo o topo e a nuca, com um leve balanço
  const bolas: [number, number, number][] = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 * 2.6, r = 0.12 + (i % 5) * 0.035;
    const mola = Math.sin(t * 5 + i) * 0.006;
    bolas.push([Math.cos(a) * r, 0.24 + ((i * 7) % 5) * 0.012 - r * 0.25 + mola, Math.sin(a) * r - 0.06]);
  }
  return <>{bolas.map((b, i) => <M key={i} cor={cor} pos={b} contorno={2.5}><sphereGeometry args={[0.1, 10, 10]} /></M>)}</>;
};
