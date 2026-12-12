// Gera os efeitos sonoros e uma trilha ambiente padrão, sintetizados aqui mesmo (sem direitos autorais).
// Saída: public/sons/*.wav e public/musica/padrao.wav
// Para usar outra trilha, coloque o arquivo em public/musica/ e indique em "musica" no roteiro.
// Uso: npm run sons
import fs from 'node:fs';
import path from 'node:path';
import { RAIZ } from './lib.mjs';

const RATE = 44100;
let semente = 11;
const ruido = () => { semente = (semente * 1103515245 + 12345) & 0x7fffffff; return semente / 0x3fffffff - 1; };

function salvar(arq, seg, f, ganho = 0.9) {
  const n = Math.round(seg * RATE);
  const am = new Float32Array(n);
  let pico = 0;
  for (let i = 0; i < n; i++) { am[i] = f(i / RATE); pico = Math.max(pico, Math.abs(am[i])); }
  const pcm = Buffer.alloc(n * 2);
  for (let i = 0; i < n; i++) pcm.writeInt16LE(Math.round((am[i] / (pico || 1)) * ganho * 32767), i * 2);
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8); h.write('fmt ', 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(RATE, 24);
  h.writeUInt32LE(RATE * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  fs.mkdirSync(path.dirname(arq), { recursive: true });
  fs.writeFileSync(arq, Buffer.concat([h, pcm]));
  console.log('ok', path.relative(RAIZ, arq));
}
const som = (nome) => path.join(RAIZ, 'public', 'sons', `${nome}.wav`);
function varredura(f0, f1, tau) {
  let fase = 0, ant = 0;
  return (t) => { const fr = f1 + (f0 - f1) * Math.exp(-t / tau); fase += 2 * Math.PI * fr * (t - ant); ant = t; return Math.sin(fase); };
}

// woosh: passagem de ar entre cenas
{ let lp = 0; salvar(som('woosh'), 0.9, (t) => { const env = Math.sin(Math.PI * Math.min(1, t / 0.9)) ** 3; lp += (0.015 + 0.2 * env) * (ruido() - lp); return lp * env; }); }

// carimbo: pancada seca no papel
{ const s = varredura(140, 55, 0.03); let lp = 0;
  salvar(som('carimbo'), 0.6, (t) => { lp += 0.5 * (ruido() - lp); return s(t) * Math.exp(-t / 0.09) + 0.9 * lp * Math.exp(-t / 0.025); }); }

// tecla: máquina de escrever
{ let hp = 0, ant = 0; const s = varredura(2400, 1500, 0.005);
  salvar(som('tecla'), 0.09, (t) => { const r = ruido(); hp = 0.7 * (hp + r - ant); ant = r; return (hp * 0.8 + 0.3 * s(t)) * Math.exp(-t / 0.012); }, 0.7); }

// impacto: grave longo de cinema (títulos e números)
{ const s = varredura(70, 30, 0.25); let lp = 0;
  salvar(som('impacto'), 2.5, (t) => { lp += 0.05 * (ruido() - lp); return (s(t) + 0.6 * lp) * Math.exp(-t / 0.7) * Math.min(1, t / 0.004); }); }

// pino: sininho suave (mapas)
salvar(som('pino'), 1.2, (t) => (Math.sin(2 * Math.PI * 1320 * t) + 0.4 * Math.sin(2 * Math.PI * 2640 * t) + 0.2 * Math.sin(2 * Math.PI * 1980 * t)) * Math.exp(-t / 0.25) * Math.min(1, t / 0.003), 0.6);

// trilha padrão: pad escuro em ré menor com sinos esparsos, 64 s em loop perfeito
{
  const DUR = 64, ACORDE = 8;
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  const acordes = [[50, 57, 62, 65], [46, 53, 58, 62], [41, 53, 57, 60], [48, 55, 60, 64]]; // Dm  Bb  F  C
  const sinos = [74, 77, 81, 79, 72, 76, 69, 74];
  const pad = (notas, t) => {
    let v = 0;
    for (const m of notas) for (const [mult, amp, desaf] of [[1, 1, 0], [1, 0.6, 0.35], [2, 0.25, -0.2], [3, 0.08, 0.1]]) v += amp * Math.sin(2 * Math.PI * (hz(m) * mult + desaf) * t);
    return v / notas.length;
  };
  let lp = 0;
  salvar(path.join(RAIZ, 'public', 'musica', 'padrao.wav'), DUR, (t) => {
    // crossfade cossenoidal entre acordes, calculado em módulo para o loop não ter emenda
    const pos = (t / ACORDE) % acordes.length;
    const i = Math.floor(pos), fr = pos - i;
    const mix = fr < 0.75 ? 0 : (1 - Math.cos(Math.PI * (fr - 0.75) / 0.25)) / 2;
    const respira = 0.8 + 0.2 * Math.sin((2 * Math.PI * t) / 16);
    let v = respira * ((1 - mix) * pad(acordes[i], t) + mix * pad(acordes[(i + 1) % acordes.length], t));
    v += 0.35 * Math.sin(2 * Math.PI * hz(38) * t) * (0.7 + 0.3 * Math.sin((2 * Math.PI * t) / 32));
    lp += 0.01 * (ruido() - lp); v += 0.6 * lp; // vento
    // sinos a cada 4 s; antes de 2 s ecoa o último sino do ciclo anterior (loop sem emenda)
    const tk = (((t - 2) % 4) + 4) % 4;
    const n = ((Math.floor((t - 2) / 4) % 16) + 16) % 16;
    v += 0.18 * Math.sin(2 * Math.PI * hz(sinos[n % sinos.length]) * tk) * Math.exp(-tk / 1.4) * Math.min(1, tk / 0.01);
    return v;
  }, 0.7);
}

// piano: trilha emocional (C G Am F) em arpejo, com reverb, 8 compassos em loop perfeito
{
  const BPM = 72, BEAT = 60 / BPM, COMP = 4 * BEAT, N_COMP = 16;
  const DUR = N_COMP * COMP, CAUDA = 4;
  const n = Math.round((DUR + CAUDA) * RATE);
  const buf = new Float32Array(n);
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  const nota = (m, t0, vel, dur = 3) => {
    const f0 = hz(m), i0 = Math.round(t0 * RATE), len = Math.round(dur * RATE);
    for (let i = 0; i < len && i0 + i < n; i++) {
      const t = i / RATE;
      let v = 0;
      for (let h = 1; h <= 6; h++) v += Math.sin(2 * Math.PI * f0 * h * (1 + 0.0004 * h * h) * t) * Math.exp(-t * (0.9 + h * 0.9)) / (h * h * 0.6 + 0.4);
      buf[i0 + i] += vel * v * Math.min(1, t / 0.004);
    }
  };
  const acordes = [[48, 55, 60, 64, 67], [43, 50, 55, 59, 62], [45, 52, 57, 60, 64], [41, 48, 53, 57, 60]]; // C G Am F
  const melodia = [76, 74, 72, 74, 76, 79, 77, 76, 74, 72, 71, 72, 69, 72, 74, 72];
  for (let c = 0; c < N_COMP; c++) {
    const a = acordes[c % 4], t0 = c * COMP;
    nota(a[0] - 12, t0, 0.5, 4.5);
    const arp = [a[1], a[2], a[3], a[4], a[3], a[2], a[3], a[4]];
    arp.forEach((m, k) => nota(m, t0 + k * BEAT / 2, 0.16 + (k === 0 ? 0.05 : 0), 2.5));
    if (c >= 4) { nota(melodia[c % 16], t0, 0.28, 3.5); if (c % 2) nota(melodia[(c + 5) % 16], t0 + 2 * BEAT, 0.22, 3); }
  }
  // reverb simples (Schroeder) e o rabo do reverb volta para o começo: loop sem emenda
  const comb = (x, d, g) => { const y = new Float32Array(x.length); for (let i = 0; i < x.length; i++) y[i] = x[i] + (i >= d ? g * y[i - d] : 0); return y; };
  const allp = (x, d, g) => { const y = new Float32Array(x.length); for (let i = 0; i < x.length; i++) y[i] = -g * x[i] + (i >= d ? x[i - d] + g * y[i - d] : 0); return y; };
  const ds = [1557, 1617, 1491, 1422].map((d) => Math.round(d * RATE / 25000));
  let rev = new Float32Array(n);
  for (const d of ds) { const c = comb(buf, d, 0.84); for (let i = 0; i < n; i++) rev[i] += c[i] / 4; }
  rev = allp(allp(rev, Math.round(225 * RATE / 25000), 0.7), Math.round(556 * RATE / 25000), 0.7);
  const L = Math.round(DUR * RATE);
  const mixd = new Float32Array(L);
  for (let i = 0; i < n; i++) mixd[i % L] += buf[i] * 0.75 + rev[i] * 0.35;
  salvar(path.join(RAIZ, 'public', 'musica', 'piano.wav'), DUR, (t) => mixd[Math.min(L - 1, Math.round(t * RATE))], 0.75);
}
