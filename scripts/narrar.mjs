// OPCIONAL: gera a narração com o Gemini TTS (precisa de GEMINI_API_KEY no .env).
// Se a narração vier de outro lugar (Muse, ElevenLabs, gravada), pule este passo:
// basta salvar o áudio como public/projetos/<slug>/narracao.mp3 e rodar npm run sincronizar.
// Uso: npm run narrar -- <slug>
//      npm run narrar -- <slug> --windows   (voz de teste do Windows, sem internet: só para pré-visualizar)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pastaProjeto, slugDoArgv, lerRoteiro, chaveGemini } from './lib.mjs';

const slug = slugDoArgv();
const dir = pastaProjeto(slug);
const roteiro = lerRoteiro(slug);
const key = chaveGemini();

if (process.argv.includes('--windows')) {
  if (process.platform !== 'win32') { console.error('--windows só funciona no Windows.'); process.exit(1); }
  // pausa curta entre as cenas, como um narrador faria
  const texto = roteiro.cenas.map((c) => c.fala.replace(/'/g, "''")).join("'); $p.AppendBreak([TimeSpan]::FromMilliseconds(450)); $p.AppendText('");
  const ps = `Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer;
    $v = $s.GetInstalledVoices() | Where-Object { $_.VoiceInfo.Culture.Name -eq 'pt-BR' } | Select-Object -First 1;
    if (-not $v) { throw 'Nenhuma voz pt-BR instalada no Windows' }; $s.SelectVoice($v.VoiceInfo.Name); $s.Rate = 1;
    $p = New-Object System.Speech.Synthesis.PromptBuilder; $p.AppendText('${texto}');
    $s.SetOutputToWaveFile('${path.join(dir, 'narracao.wav').replace(/'/g, "''")}'); $s.Speak($p); $s.Dispose()`;
  for (const f of fs.readdirSync(dir)) if (/^narracao\./.test(f)) fs.unlinkSync(path.join(dir, f));
  execFileSync('powershell.exe', ['-NoProfile', '-Command', ps], { stdio: 'inherit' });
  console.log(`Narração de teste salva. Agora: npm run sincronizar -- ${slug}`);
  process.exit(0);
}
if (!key) { console.error('Falta GEMINI_API_KEY no .env (copie .env.exemplo para .env), ou use --windows para uma voz de teste.'); process.exit(1); }
const MODELOS = (process.env.TTS_MODEL ?? 'gemini-2.5-pro-preview-tts,gemini-2.5-flash-preview-tts').split(',');
const RATE = 24000;
const MAX_PALAVRAS = 300;

// blocos de ~300 palavras (cada chamada gera um pedaço; o plano grátis tem limite diário de chamadas)
const blocos = [];
let atual = [], n = 0;
for (const c of roteiro.cenas) {
  const p = c.fala.split(/\s+/).length;
  if (atual.length && n + p > MAX_PALAVRAS) { blocos.push(atual); atual = []; n = 0; }
  atual.push(c.fala); n += p;
}
if (atual.length) blocos.push(atual);

const pcmDe = (buf, mime) => {
  if (!mime.includes('wav')) return buf;
  let off = 12;
  while (off < buf.length) { const id = buf.toString('ascii', off, off + 4), size = buf.readUInt32LE(off + 4); if (id === 'data') return buf.subarray(off + 8, off + 8 + size); off += 8 + size; }
  return buf;
};

async function gerar(texto, i) {
  const cache = path.join(dir, `.narracao-bloco${i}.pcm`);
  if (fs.existsSync(cache)) return fs.readFileSync(cache);
  const prompt = (roteiro.estilo ? `${roteiro.estilo}\n\n` : '') + texto;
  for (const modelo of MODELOS) {
    for (let tentativa = 1; tentativa <= 3; tentativa++) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
        method: 'POST',
        headers: { 'x-goog-api-key': key, 'content-type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: roteiro.voz ?? 'Charon' } } } },
        }),
      });
      const j = await r.json();
      const d = j.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      if (r.ok && d) {
        const pcm = pcmDe(Buffer.from(d.data, 'base64'), d.mimeType);
        fs.writeFileSync(cache, pcm);
        console.log(`bloco ${i + 1}/${blocos.length} ok via ${modelo} (${(pcm.length / 2 / RATE).toFixed(1)}s)`);
        return pcm;
      }
      if (JSON.stringify(j).includes('PerDay')) { console.log(`${modelo}: limite diário esgotado`); break; }
      console.log(`${modelo} falhou [${r.status}], tentando de novo...`);
      await new Promise((res) => setTimeout(res, (r.status === 429 ? 25 : 5) * tentativa * 1000));
    }
  }
  throw new Error('Sem cota no Gemini agora. Tente amanhã ou use a narração de outra ferramenta.');
}

const pausa = Buffer.alloc(Math.round(RATE * 0.5) * 2);
const partes = [];
for (let i = 0; i < blocos.length; i++) { partes.push(await gerar(blocos[i].join('\n\n'), i)); partes.push(pausa); }
const pcm = Buffer.concat(partes);
const h = Buffer.alloc(44);
h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8); h.write('fmt ', 12);
h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(RATE, 24);
h.writeUInt32LE(RATE * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
for (const f of fs.readdirSync(dir)) if (/^narracao\./.test(f)) fs.unlinkSync(path.join(dir, f));
fs.writeFileSync(path.join(dir, 'narracao.wav'), Buffer.concat([h, pcm]));
for (const f of fs.readdirSync(dir)) if (f.startsWith('.narracao-bloco')) fs.unlinkSync(path.join(dir, f));
console.log(`Narração salva (${(pcm.length / 2 / RATE / 60).toFixed(1)} min). Agora: npm run sincronizar -- ${slug}`);
