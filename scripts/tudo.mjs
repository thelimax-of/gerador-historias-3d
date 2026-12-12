// Faz tudo em sequência: imagens (só documentário) → narração (Gemini, só se não houver narracao.* na pasta) → sincronizar → render.
// Uso: npm run tudo -- <slug>
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { RAIZ, slugDoArgv, acharNarracao, chaveGemini, lerRoteiro } from './lib.mjs';

const slug = slugDoArgv();
const passo = (nome) => {
  console.log(`\n=== ${nome} ===`);
  const r = spawnSync(process.execPath, [path.join(RAIZ, 'scripts', `${nome}.mjs`), slug], { stdio: 'inherit', cwd: RAIZ });
  if (r.status !== 0) process.exit(r.status ?? 1);
};
if (lerRoteiro(slug).modelo !== 'historia') passo('imagens'); // historinhas 3D não usam fotos
if (!acharNarracao(slug)) {
  if (!chaveGemini()) {
    console.error(`\nFalta a narração. Salve o áudio como public/projetos/${slug}/narracao.mp3 e rode de novo.`);
    process.exit(1);
  }
  passo('narrar');
}
passo('sincronizar');
passo('render');
