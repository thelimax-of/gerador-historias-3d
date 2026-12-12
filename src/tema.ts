// Identidade visual do documentário: troque cores e fontes aqui.
import { loadFont as inter } from '@remotion/google-fonts/Inter';
import { loadFont as playfair } from '@remotion/google-fonts/PlayfairDisplay';
import { loadFont as specialElite } from '@remotion/google-fonts/SpecialElite';
import { loadFont as courier } from '@remotion/google-fonts/CourierPrime';

const sub = { subsets: ['latin', 'latin-ext'] as ('latin' | 'latin-ext')[] };
export const FONTE = {
  texto: inter('normal', { weights: ['500', '700', '800'], ...sub }).fontFamily,
  serifa: playfair('normal', { weights: ['700'], ...sub }).fontFamily,
  serifaItalica: playfair('italic', { weights: ['400', '700'], ...sub }).fontFamily,
  carimbo: specialElite('normal', { weights: ['400'], ...sub }).fontFamily,
  maquina: courier('normal', { weights: ['700'], ...sub }).fontFamily,
};

export const COR = {
  texto: '#FFFFFF',
  creme: '#EDE6D6',
  destaque: '#F2D28B', // palavras destacadas, números, detalhes
  carimbo: '#C0281F',
  fundo: '#070605',
};

// filtro "foto de arquivo" aplicado às imagens
export const FILTRO_FOTO = 'saturate(0.72) contrast(1.1) brightness(0.86) sepia(0.14)';

export const FPS = 30;
export const TRANSICAO = 12; // frames de fusão entre cenas
