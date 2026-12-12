// Sincroniza a narração (de qualquer origem: Muse, ElevenLabs, Gemini, gravada) com o roteiro.
// Transcreve o áudio com o Whisper (roda no seu PC, grátis) e acha o instante exato de cada palavra da fala.
// Resultado: public/projetos/<slug>/tempos.json, usado para cortar as cenas, as legendas e os efeitos.
// Uso: npm run sincronizar -- <slug>
import fs from 'node:fs';
import path from 'node:path';
import { installWhisperCpp, downloadWhisperModel, transcribe, toCaptions } from '@remotion/install-whisper-cpp';
import { RAIZ, pastaProjeto, slugDoArgv, lerRoteiro, gravarJson, rodarFfmpeg, norm, acharNarracao, atualizarMidia } from './lib.mjs';

const slug = slugDoArgv();
const dir = pastaProjeto(slug);
const roteiro = lerRoteiro(slug);
const narracao = acharNarracao(slug);
if (!narracao) {
  console.error(`Falta a narração. Coloque o áudio em public/projetos/${slug}/narracao.mp3 (ou .wav/.m4a)`);
  console.error(`ou gere pelo Gemini: npm run narrar -- ${slug}`);
  process.exit(1);
}

const VERSAO = process.env.WHISPER_VERSAO || (process.platform === 'win32' ? '1.5.5' : '1.7.5');
const MODELO = process.env.WHISPER_MODELO || 'small';
const pastaWhisper = path.join(RAIZ, 'whisper', 'cpp');
const pastaModelos = path.join(RAIZ, 'whisper', 'modelos');

// 1) áudio no formato que o Whisper pede (16 kHz, mono)
const wav16 = path.join(dir, '.narracao-16k.wav');
fs.mkdirSync(pastaModelos, { recursive: true });
rodarFfmpeg(['-i', narracao, '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', wav16]);
const duracao = (fs.statSync(wav16).size - 44) / 32000;
console.log(`Narração: ${path.basename(narracao)} (${duracao.toFixed(1)}s)`);

// 2) Whisper (instala e baixa o modelo só na primeira vez)
await installWhisperCpp({ to: pastaWhisper, version: VERSAO, printOutput: false });
const { alreadyExisted } = await downloadWhisperModel({ model: MODELO, folder: pastaModelos, printOutput: false });
if (!alreadyExisted) console.log(`Modelo ${MODELO} do Whisper baixado.`);
console.log('Transcrevendo (pode levar alguns minutos)...');
const prompt = roteiro.cenas.map((c) => c.fala).join(' ').slice(0, 800);
const saida = await transcribe({
  inputPath: wav16,
  whisperPath: pastaWhisper,
  whisperCppVersion: VERSAO,
  model: MODELO,
  modelFolder: pastaModelos,
  tokenLevelTimestamps: true,
  language: 'pt',
  splitOnWord: true,
  printOutput: false,
  additionalArgs: [['--prompt', prompt]],
  onProgress: (p) => process.stdout.write(`\r  ${Math.round(p * 100)}%   `),
});
process.stdout.write('\n');
fs.rmSync(wav16, { force: true });
const ouvidas = toCaptions({ whisperCppOutput: saida }).captions
  .map((c) => ({ n: norm(c.text), de: c.startMs / 1000, ate: c.endMs / 1000 }))
  .filter((c) => c.n);

// 3) palavras do roteiro (a pontuação fica grudada na palavra anterior, para a legenda)
const escritas = [];
for (const c of roteiro.cenas) {
  for (const tok of c.fala.split(/\s+/).filter(Boolean)) {
    const n = norm(tok);
    if (!n && escritas.length && escritas.at(-1).cena === c.id) { escritas.at(-1).t += tok; continue; }
    if (!n) continue;
    escritas.push({ t: tok, n, cena: c.id });
  }
}

// 4) alinhamento (programação dinâmica): casa cada palavra escrita com a palavra ouvida
function parecido(a, b) {
  if (a === b) return 2;
  if (Math.min(a.length, b.length) >= 3 && (a.startsWith(b) || b.startsWith(a))) return 1;
  const m = a.length, n = b.length;
  if (Math.abs(m - n) > 3) return -1;
  let ant = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(ant[j] + 1, cur[j - 1] + 1, ant[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    ant = cur;
  }
  return 1 - ant[n] / Math.max(m, n) >= 0.7 ? 1 : -1;
}
const N = escritas.length, M = ouvidas.length, GAP = -0.6;
const dp = Array.from({ length: N + 1 }, () => new Float32Array(M + 1));
const vem = Array.from({ length: N + 1 }, () => new Uint8Array(M + 1)); // 0 diag, 1 cima, 2 esquerda
for (let i = 1; i <= N; i++) { dp[i][0] = i * GAP; vem[i][0] = 1; }
for (let j = 1; j <= M; j++) { dp[0][j] = 0; vem[0][j] = 2; } // falas extras no começo não custam
for (let i = 1; i <= N; i++) {
  for (let j = 1; j <= M; j++) {
    const d = dp[i - 1][j - 1] + parecido(escritas[i - 1].n, ouvidas[j - 1].n);
    const c = dp[i - 1][j] + GAP;
    const e = dp[i][j - 1] + (i === N ? 0 : GAP); // falas extras no fim não custam
    if (d >= c && d >= e) { dp[i][j] = d; vem[i][j] = 0; } else if (c >= e) { dp[i][j] = c; vem[i][j] = 1; } else { dp[i][j] = e; vem[i][j] = 2; }
  }
}
const par = new Array(N).fill(-1);
for (let i = N, j = M; i > 0 || j > 0;) {
  const v = vem[i][j];
  if (i > 0 && j > 0 && v === 0) { if (parecido(escritas[i - 1].n, ouvidas[j - 1].n) > 0) par[i - 1] = j - 1; i--; j--; }
  else if (i > 0 && (v === 1 || j === 0)) i--;
  else j--;
}

// 5) tempos: palavras casadas usam o tempo ouvido; as outras são distribuídas entre as vizinhas
const casadas = par.filter((p) => p >= 0).length;
for (let i = 0; i < N; i++) if (par[i] >= 0) Object.assign(escritas[i], { de: ouvidas[par[i]].de, ate: ouvidas[par[i]].ate });
for (let i = 0; i < N;) {
  if (escritas[i].de !== undefined) { i++; continue; }
  let k = i; while (k < N && escritas[k].de === undefined) k++;
  const ini = i > 0 ? escritas[i - 1].ate : 0;
  const fim = k < N ? escritas[k].de : duracao;
  const tam = escritas.slice(i, k).map((w) => w.n.length + 1);
  const soma = tam.reduce((a, b) => a + b, 0);
  let t = ini;
  for (let x = i; x < k; x++) { const d = ((fim - ini) * tam[x - i]) / soma; escritas[x].de = t; escritas[x].ate = t + d; t += d; }
  i = k;
}
// garante ordem crescente (o Whisper às vezes devolve tempos sobrepostos)
for (let i = 1; i < N; i++) if (escritas[i].de < escritas[i - 1].de) escritas[i].de = escritas[i - 1].de;

const cenas = {};
for (const w of escritas) {
  cenas[w.cena] ??= { de: w.de, ate: w.ate };
  cenas[w.cena].ate = Math.max(cenas[w.cena].ate, w.ate);
}
const r3 = (x) => Math.round(x * 1000) / 1000;
gravarJson(path.join(dir, 'tempos.json'), {
  audio: path.basename(narracao),
  duracao: r3(duracao),
  palavras: escritas.map((w) => ({ t: w.t, de: r3(w.de), ate: r3(w.ate), cena: w.cena })),
  cenas: Object.fromEntries(Object.entries(cenas).map(([k, v]) => [k, { de: r3(v.de), ate: r3(v.ate) }])),
});
atualizarMidia(slug);

const taxa = casadas / Math.max(N, 1);
console.log(`Sincronizado: ${casadas}/${N} palavras reconhecidas (${Math.round(taxa * 100)}%).`);
for (const c of roteiro.cenas) console.log(`  ${c.id}  ${cenas[c.id].de.toFixed(1)}s → ${cenas[c.id].ate.toFixed(1)}s`);
if (taxa < 0.6) console.warn('\nAtenção: menos de 60% das palavras bateram. A narração segue mesmo o texto do roteiro.json?');
