// Cria a pasta de um vídeo novo com um roteiro modelo.
// Uso: npm run novo -- <slug>                 historinha 3D (padrão)
//      npm run novo -- <slug> documentario    documentário com imagens de arquivo
//      npm run novo -- <slug> documentario horizontal
import fs from 'node:fs';
import path from 'node:path';
import { pastaProjeto, gravarJson, lerJson, RAIZ } from './lib.mjs';

const slug = process.argv[2];
if (!slug || !/^[a-z0-9-]+$/.test(slug)) { console.error('Uso: npm run novo -- nome-do-video   (só letras minúsculas, números e hífen)'); process.exit(1); }
const dir = pastaProjeto(slug);
if (fs.existsSync(path.join(dir, 'roteiro.json'))) { console.error(`Já existe: public/projetos/${slug}/roteiro.json`); process.exit(1); }
fs.mkdirSync(dir, { recursive: true });
const doc = process.argv[3] === 'documentario';

if (!doc) {
  // começa a partir da história de exemplo: troque falas, cenas e elenco
  const base = lerJson(path.join(RAIZ, 'public', 'projetos', 'parceiro-de-jogo', 'roteiro.json'));
  gravarJson(path.join(dir, 'roteiro.json'), { ...base, titulo: 'Título da história' });
  console.log(`Criado public/projetos/${slug}/roteiro.json (cópia de "parceiro-de-jogo" para editar).
Siga o HISTORIAS.md para escrever. Depois: salve a narração como narracao.mp3 nessa pasta e rode npm run tudo -- ${slug}`);
  process.exit(0);
}

fs.mkdirSync(path.join(dir, 'img'), { recursive: true });
gravarJson(path.join(dir, 'roteiro.json'), {
  titulo: 'Título do documentário',
  modelo: 'documentario',
  formato: process.argv[4] === 'horizontal' ? 'horizontal' : 'vertical',
  voz: 'Charon',
  estilo: 'Narre como um documentário: voz grave, calma e envolvente, com pausas dramáticas.',
  musica: 'padrao.wav',
  volumeMusica: 0.14,
  cenas: [
    { id: 'c01', fala: 'Primeira frase da narração.', busca: ['termo de busca em inglês'], destaques: ['narração'], elementos: [{ tipo: 'data', texto: 'LUGAR · ANO', em: 'Primeira' }] },
    { id: 'c02', fala: 'Segunda frase.', busca: ['outro termo'] },
  ],
});
console.log(`Criado public/projetos/${slug}/roteiro.json. Edite o roteiro e depois rode: npm run tudo -- ${slug}`);
