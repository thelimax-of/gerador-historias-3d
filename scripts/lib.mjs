// Funções comuns dos scripts.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

export const RAIZ = path.resolve(import.meta.dirname, '..');
export const pastaProjeto = (slug) => path.join(RAIZ, 'public', 'projetos', slug);

export function slugDoArgv() {
  const slug = process.argv[2];
  if (!slug) {
    console.error('Informe o nome (slug) do vídeo. Ex.: npm run imagens -- muro-de-berlim');
    process.exit(1);
  }
  if (!fs.existsSync(path.join(pastaProjeto(slug), 'roteiro.json'))) {
    console.error(`Não achei public/projetos/${slug}/roteiro.json. Crie com: npm run novo -- ${slug}`);
    process.exit(1);
  }
  return slug;
}

export const lerJson = (arq, padrao) => (fs.existsSync(arq) ? JSON.parse(fs.readFileSync(arq, 'utf8')) : padrao);
export const gravarJson = (arq, obj) => fs.writeFileSync(arq, JSON.stringify(obj, null, 2) + '\n');
export const lerRoteiro = (slug) => lerJson(path.join(pastaProjeto(slug), 'roteiro.json'));

export function chaveGemini() {
  const env = path.join(RAIZ, '.env');
  const v = process.env.GEMINI_API_KEY || (fs.existsSync(env) ? fs.readFileSync(env, 'utf8').match(/GEMINI_API_KEY=(.*)/)?.[1]?.trim() : '');
  return v || null;
}

// ffmpeg que já vem com o Remotion (não precisa instalar nada)
export function ffmpeg() {
  const base = path.join(RAIZ, 'node_modules', '@remotion');
  const pasta = fs.readdirSync(base).find((d) => d.startsWith('compositor-'));
  if (!pasta) throw new Error('ffmpeg do Remotion não encontrado. Rode npm install.');
  return path.join(base, pasta, process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg');
}
export const rodarFfmpeg = (args) => execFileSync(ffmpeg(), ['-hide_banner', '-v', 'error', '-y', ...args], { stdio: 'inherit' });

// normaliza palavras para comparar fala do roteiro com a transcrição
export const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '');

// largura x altura lendo só o cabeçalho (JPEG, PNG, WebP)
export function dimensoes(arq) {
  const b = fs.readFileSync(arq);
  if (b[0] === 0x89 && b.toString('ascii', 1, 4) === 'PNG') return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
    const tipo = b.toString('ascii', 12, 16);
    if (tipo === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
    if (tipo === 'VP8L') { const n = b.readUInt32LE(21); return { w: (n & 0x3fff) + 1, h: ((n >> 14) & 0x3fff) + 1 }; }
    if (tipo === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
  }
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  throw new Error(`Formato de imagem não reconhecido: ${arq} (use JPG, PNG ou WebP)`);
}

// atualiza midia.json com as dimensões de todas as imagens da pasta img/ (créditos são mantidos)
export function atualizarMidia(slug) {
  const dir = path.join(pastaProjeto(slug), 'img');
  const arqMidia = path.join(pastaProjeto(slug), 'midia.json');
  const midia = lerJson(arqMidia, {});
  if (fs.existsSync(dir)) {
    for (const f of fs.readdirSync(dir)) {
      if (!/\.(jpe?g|png|webp)$/i.test(f)) continue;
      midia[f] = { ...midia[f], ...dimensoes(path.join(dir, f)) };
    }
  }
  for (const f of Object.keys(midia)) if (!fs.existsSync(path.join(dir, f))) delete midia[f];
  gravarJson(arqMidia, midia);
  return midia;
}

export function acharNarracao(slug) {
  const dir = pastaProjeto(slug);
  const f = fs.readdirSync(dir).find((x) => /^narracao\.(wav|mp3|m4a|aac|ogg|flac)$/i.test(x));
  return f ? path.join(dir, f) : null;
}
