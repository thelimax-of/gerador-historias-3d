// Busca imagens reais de arquivo no Wikimedia Commons, só com licença livre
// (domínio público, CC0, CC BY, CC BY-SA), e salva o crédito de cada uma.
// Cenas que já têm "img" com o arquivo na pasta são puladas (coloque suas próprias imagens à vontade).
// Uso: npm run imagens -- <slug>          (TROCAR=c03,c05 busca de novo só essas cenas)
import fs from 'node:fs';
import path from 'node:path';
import { pastaProjeto, slugDoArgv, lerRoteiro, gravarJson, lerJson, atualizarMidia } from './lib.mjs';

const slug = slugDoArgv();
const dir = pastaProjeto(slug);
const dirImg = path.join(dir, 'img');
fs.mkdirSync(dirImg, { recursive: true });
const roteiro = lerRoteiro(slug);
const arqMidia = path.join(dir, 'midia.json');
const midia = lerJson(arqMidia, {});
const trocar = new Set((process.env.TROCAR ?? '').split(',').filter(Boolean));
const UA = { 'User-Agent': 'gerador-documentarios/1.0 (ferramenta pessoal de edição de vídeo)' };
const LARGURA = roteiro.formato === 'horizontal' ? 2400 : 2000;

const limpar = (html = '') => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
function licencaLivre(meta) {
  const l = `${meta.LicenseShortName?.value ?? ''} ${meta.License?.value ?? ''}`.toLowerCase();
  if (/\bnc\b|\bnd\b|non-?commercial|no-?deriv|fair use/.test(l)) return null;
  if (/public domain|^pd|\bpd\b|cc0|cc-zero/.test(l)) return 'Domínio público';
  const m = l.match(/cc[ -]by(?:[ -]sa)?[ -]?[\d.]*/);
  return m ? meta.LicenseShortName?.value ?? m[0].toUpperCase() : null;
}

async function buscar(termo, usados) {
  const url = new URL('https://commons.wikimedia.org/w/api.php');
  Object.entries({
    action: 'query', format: 'json', generator: 'search', gsrnamespace: '6', gsrlimit: '20',
    gsrsearch: termo, prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: String(LARGURA),
  }).forEach(([k, v]) => url.searchParams.set(k, v));
  const r = await pegar(url);
  const paginas = Object.values((await r.json()).query?.pages ?? {}).sort((a, b) => a.index - b.index);
  // relevância: quantas palavras do termo aparecem no nome do arquivo ou na descrição
  const chaves = termo.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
  const candidatos = [];
  for (const p of paginas) {
    const ii = p.imageinfo?.[0];
    if (!ii || !/jpeg|png|webp|tiff|svg/.test(ii.mime) || usados.has(p.title)) continue;
    // pequena demais para vídeo (mapas em SVG escalam sem perder qualidade)
    if (!ii.mime.includes('svg') && (ii.width < 1000 || ii.height < 600)) continue;
    const licenca = licencaLivre(ii.extmetadata ?? {});
    if (!licenca) continue;
    const texto = `${p.title} ${limpar(ii.extmetadata.ImageDescription?.value)}`.toLowerCase();
    const nota = chaves.filter((w) => texto.includes(w)).length / Math.max(chaves.length, 1);
    if (nota < 0.5) continue;
    const autor = limpar(ii.extmetadata.Artist?.value) || 'Autor desconhecido';
    candidatos.push({ nota: nota - p.index * 0.01, titulo: p.title, url: ii.thumburl ?? ii.url, pagina: ii.descriptionurl, autor: autor.slice(0, 80), licenca });
  }
  return candidatos.sort((a, b) => b.nota - a.nota)[0] ?? null;
}

// o Wikimedia limita pedidos seguidos: espera e tenta de novo
async function pegar(url) {
  for (let t = 1; t <= 5; t++) {
    const r = await fetch(url, { headers: UA });
    if (r.ok) { await new Promise((res) => setTimeout(res, 700)); return r; }
    if (r.status !== 429 && r.status < 500) throw new Error(`Wikimedia respondeu ${r.status}`);
    console.log(`  Wikimedia pediu calma (${r.status}), esperando ${10 * t}s...`);
    await new Promise((res) => setTimeout(res, 10000 * t));
  }
  throw new Error('Wikimedia indisponível agora, tente de novo em alguns minutos');
}

const usados = new Set(Object.values(midia).map((m) => m.titulo).filter(Boolean));
let mudou = false;
for (const c of roteiro.cenas) {
  if (c.img && fs.existsSync(path.join(dirImg, c.img)) && !trocar.has(c.id)) continue;
  if (!c.busca) { console.log(`${c.id}: sem "busca" e sem imagem (vai usar fundo escuro)`); continue; }
  const termos = Array.isArray(c.busca) ? c.busca : [c.busca];
  let achou = null;
  for (const t of termos) { achou = await buscar(t, usados); if (achou) break; }
  if (!achou) { console.log(`${c.id}: nada com licença livre para ${JSON.stringify(termos)}. Tente outros termos (em inglês costuma dar mais resultado).`); continue; }
  let img;
  try { img = await pegar(achou.url); } catch (e) { console.log(`${c.id}: falha ao baixar (${e.message})`); continue; }
  const tipo = img.headers.get('content-type') ?? '';
  const nome = `${c.id}.${tipo.includes('png') ? 'png' : tipo.includes('webp') ? 'webp' : 'jpg'}`;
  for (const f of fs.readdirSync(dirImg)) if (f.startsWith(`${c.id}.`)) fs.unlinkSync(path.join(dirImg, f));
  fs.writeFileSync(path.join(dirImg, nome), Buffer.from(await img.arrayBuffer()));
  usados.add(achou.titulo);
  midia[nome] = { titulo: achou.titulo, credito: `${achou.autor} · ${achou.licenca}`, pagina: achou.pagina };
  c.img = nome;
  mudou = true;
  console.log(`${c.id}: ${achou.titulo.replace(/^File:/, '')}  (${achou.licenca})`);
}
gravarJson(arqMidia, midia);
if (mudou) gravarJson(path.join(dir, 'roteiro.json'), roteiro);
atualizarMidia(slug);

// créditos prontos para colar na descrição do vídeo
const linhas = roteiro.cenas.filter((c) => c.img && midia[c.img]?.pagina).map((c) => `- ${midia[c.img].titulo.replace(/^File:/, '')}: ${midia[c.img].credito} (${midia[c.img].pagina})`);
fs.writeFileSync(path.join(dir, 'creditos.txt'), `Imagens: Wikimedia Commons\n${linhas.join('\n')}\n`);
console.log(`\nCréditos salvos em public/projetos/${slug}/creditos.txt (cole na descrição do vídeo).`);
