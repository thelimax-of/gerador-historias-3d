// Gera amostras curtas de várias vozes do Gemini para escolher a do canal.
// Uso: npm run vozes -- <slug> [Voz1,Voz2,...]   → out/vozes/<slug>-<Voz>.wav
import fs from 'node:fs';
import path from 'node:path';
import { RAIZ, slugDoArgv, lerRoteiro, chaveGemini } from './lib.mjs';

const slug = slugDoArgv();
const roteiro = lerRoteiro(slug);
const key = chaveGemini();
if (!key) { console.error('Falta GEMINI_API_KEY no .env'); process.exit(1); }
const vozes = (process.argv[3] ?? 'Charon,Algenib,Enceladus,Sulafat').split(',');
const MODELOS = (process.env.TTS_MODEL ?? 'gemini-2.5-pro-preview-tts,gemini-2.5-flash-preview-tts').split(',');
const texto = roteiro.cenas.slice(0, 3).map((c) => c.fala).join(' ');
const prompt = (roteiro.estilo ? `${roteiro.estilo}\n\n` : '') + texto;
const out = path.join(RAIZ, 'out', 'vozes');
fs.mkdirSync(out, { recursive: true });

const wav = (pcm, rate = 24000) => {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28);
  h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
};

const esgotado = new Set();
for (const voz of vozes) {
  const arq = path.join(out, `${slug}-${voz}.wav`);
  if (fs.existsSync(arq)) { console.log(`${voz}: já existe`); continue; }
  let ok = false;
  for (const modelo of MODELOS.filter((m) => !esgotado.has(m))) {
    for (let tent = 1; tent <= 3 && !ok; tent++) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
        method: 'POST', headers: { 'x-goog-api-key': key, 'content-type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voz } } } } }),
      });
      const j = await r.json();
      const d = j.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      if (r.ok && d) { fs.writeFileSync(arq, wav(Buffer.from(d.data, 'base64'))); console.log(`${voz}: ok (${modelo})`); ok = true; break; }
      if (JSON.stringify(j).includes('PerDay')) { esgotado.add(modelo); console.log(`${modelo}: limite diário esgotado`); break; }
      await new Promise((res) => setTimeout(res, (r.status === 429 ? 30 : 5) * tent * 1000));
    }
    if (ok) break;
  }
  if (!ok) console.log(`${voz}: falhou`);
}
