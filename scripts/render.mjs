// Renderiza o vídeo final em out/<slug>.mp4 (e copia os créditos das imagens para out/<slug>-creditos.txt).
// Uso: npm run render -- <slug>
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { RAIZ, pastaProjeto, slugDoArgv, atualizarMidia, lerRoteiro } from './lib.mjs';

const slug = slugDoArgv();
const dir = pastaProjeto(slug);
if (!fs.existsSync(path.join(dir, 'tempos.json'))) { console.error(`Falta sincronizar a narração: npm run sincronizar -- ${slug}`); process.exit(1); }
if (!['sons/woosh.wav', 'musica/padrao.wav', 'musica/piano.wav'].every((f) => fs.existsSync(path.join(RAIZ, 'public', f)))) spawnSync(process.execPath, [path.join(RAIZ, 'scripts', 'sons.mjs')], { stdio: 'inherit' });
atualizarMidia(slug);
const out = path.join(RAIZ, 'out');
fs.mkdirSync(out, { recursive: true });
const props = path.join(out, `.props-${slug}.json`);
fs.writeFileSync(props, JSON.stringify({ slug }));
const cli = path.join(RAIZ, 'node_modules', '@remotion', 'cli', 'remotion-cli.js');
const r = spawnSync(process.execPath, [cli, 'render', lerRoteiro(slug).modelo === 'historia' ? 'Historia' : 'Documentario', path.join(out, `${slug}.mp4`), `--props=${props}`, ...(process.argv.some((a) => a.startsWith('--crf')) ? [] : ['--crf=23']), ...process.argv.slice(3)], { stdio: 'inherit', cwd: RAIZ });
fs.rmSync(props, { force: true });
if (r.status !== 0) process.exit(r.status ?? 1);
const cred = path.join(dir, 'creditos.txt');
if (fs.existsSync(cred)) fs.copyFileSync(cred, path.join(out, `${slug}-creditos.txt`));
console.log(`\nPronto: out/${slug}.mp4`);
