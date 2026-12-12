// Formato do roteiro (projetos/<slug>/roteiro.json) e dos arquivos que os scripts geram.

export type Camera = 'zoom-in' | 'zoom-out' | 'pan-esq' | 'pan-dir' | 'sobe' | 'desce' | 'foco' | 'parada';

// Elementos que surgem por cima da imagem. "em" é um trecho da fala da cena:
// o elemento aparece no instante em que a voz diz esse trecho (sem "em", logo no começo da cena).
export type Elemento =
  | { tipo: 'carimbo'; texto: string; em?: string; cor?: string; x?: number; y?: number; rot?: number }
  | { tipo: 'data'; texto: string; em?: string }
  | { tipo: 'numero'; valor: number; prefixo?: string; sufixo?: string; rotulo?: string; casas?: number; em?: string }
  | { tipo: 'pino'; x: number; y: number; rotulo?: string; em?: string }
  | { tipo: 'citacao'; texto: string; autor?: string; em?: string }
  | { tipo: 'titulo'; texto: string; sobre?: string; em?: string };

export type Cena = {
  id: string;
  fala: string;
  // termos de busca no Wikimedia Commons (o script de imagens usa o primeiro que der resultado)
  busca?: string | string[];
  // arquivo dentro de projetos/<slug>/img/ (preenchido pelo script, ou coloque o seu)
  img?: string;
  camera?: Camera;
  // ponto da imagem (0-100, 0-100) onde a câmera mira; com "pino" a câmera mira o pino sozinha
  foco?: [number, number];
  // palavras da fala que aparecem na legenda em serifa itálica, com cor de destaque
  destaques?: string[];
  elementos?: Elemento[];
};

export type Roteiro = {
  titulo: string;
  modelo?: 'documentario' | 'historia';
  elenco?: Record<string, import('./historia/Boneco').Visual>;
  formato?: 'vertical' | 'horizontal';
  // só para narração pelo Gemini
  voz?: string;
  estilo?: string;
  // arquivo em public/musica/ ("padrao.wav" é gerada pelo npm run sons); null = sem música
  musica?: string | null;
  volumeMusica?: number;
  legendas?: boolean;
  cenas: (Cena & Partial<CenaHistoria>)[];
};

// gerado por scripts/sincronizar.mjs
export type Palavra = { t: string; de: number; ate: number; cena: string };
export type Tempos = {
  audio: string;
  duracao: number;
  palavras: Palavra[];
  cenas: Record<string, { de: number; ate: number }>;
};

// gerado por scripts/imagens.mjs (dimensões e créditos de cada imagem)
export type Midia = Record<string, { w: number; h: number; credito?: string }>;

export type Dados = { slug: string; roteiro: Roteiro; tempos: Tempos; midia: Midia };

// ---------- modelo "historia" (animação 3D cartoon) ----------
export type V3 = [number, number, number];
export type Gestos = {
  rot?: number; // graus (0 = de frente para a câmera)
  falando?: boolean | string; // true = mexe a boca com toda a narração da cena; texto = a partir desse trecho
  expressao?: 'neutro' | 'feliz' | 'triste' | 'surpreso';
  chorando?: boolean;
  segurando?: boolean; // segura algo nas mãos
  objeto?: 'console' | 'caixa' | 'presente'; // o que está segurando (padrão: console)
  jogando?: boolean; // mexe no controle
  acenando?: boolean;
  pulando?: boolean;
  olhar?: number; // graus: gira a cabeça
  olharBaixo?: number; // graus: inclina a cabeça para baixo
};
export type Ator = Gestos & {
  quem: string; // chave do "elenco"
  pos: V3;
  para?: V3; // anda de pos até para
  ate?: number; // fração da cena em que termina de andar (padrão 0.8)
  acao?: 'parado' | 'andar' | 'sentado';
  // mudanças no meio da cena, no momento em que a narração diz o trecho "em"
  acoes?: (Gestos & { em: string })[];
};
export type Objeto = { tipo: 'mesa' | 'console' | 'caixa' | 'arvore' | 'presente' | 'caminhao'; pos: V3; para?: V3; ate?: number; rot?: number; cor?: string };
export type Plano = { pos: V3; alvo: V3 };
export type CenaHistoria = {
  id: string;
  fala: string;
  cenario?: 'rua' | 'quarto' | 'sala';
  noite?: boolean;
  atores?: Ator[];
  objetos?: Objeto[];
  cam?: { de: Plano; para?: Plano };
  tv?: string; // cor da tela da TV ligada
  cartela?: { texto: string; fundo?: string };
  // texto digitado na tela da TV (\n quebra linha); começa quando a narração diz o trecho 'em'
  tela?: { texto: string; em?: string; cor?: string; fundo?: string };
};
