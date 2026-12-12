# Gerador de historinhas 3D

Transforma um roteiro em uma **historinha animada em 3D estilo cartoon**, narrada, para Reels, Shorts e TikTok (1080x1920).
Tudo é feito por código (Remotion + Three.js), sem IA de imagem: personagens com contorno preto, olhos grandes,
boca sincronizada com a narração, lágrimas, gestos, câmera em movimento, legenda karaokê e texto aparecendo na tela da TV.

Exemplos prontos (roteiros em `public/projetos/`):
- `parceiro-de-jogo`: "Nessa cidade, quando você liga um videogame pela primeira vez, a tela mostra o nome do seu parceiro de jogo pra vida toda."
- `videogame-usado`: "Nessa cidade, todo videogame usado guarda uma última mensagem do antigo dono."

**Antes de escrever uma história, leia o [HISTORIAS.md](HISTORIAS.md)**: a fórmula, as regras e o banco de ideias.
Toda história começa com **"Nessa cidade,"**.

## Instalar (uma vez)
1. Instale o [Node.js](https://nodejs.org) 20 ou mais novo.
2. Na pasta do projeto: `npm install`
3. (Opcional) Para narrar pelo Gemini: copie `.env.exemplo` para `.env` e coloque sua `GEMINI_API_KEY`.

Na primeira sincronização o projeto baixa o Whisper (transcrição local e grátis), uns 500 MB.
O render usa a placa de vídeo (WebGL). Em máquina sem GPU, troque `angle` por `swangle` em `remotion.config.ts`.

## Fazer uma historinha (passo a passo)
1. **Criar:** `npm run novo -- nome-da-historia` (cria `public/projetos/nome-da-historia/roteiro.json` a partir do exemplo).
2. **Escrever o roteiro** seguindo o [HISTORIAS.md](HISTORIAS.md) e o formato abaixo.
3. **Narração:** gere a narração com o texto **exato** de todas as `fala`, na ordem das cenas, com qualquer voz
   (Muse, ElevenLabs, gravação). Salve como `public/projetos/nome-da-historia/narracao.mp3` (ou .wav/.m4a).
   - Sem voz própria: `npm run narrar -- nome-da-historia` usa o Gemini (precisa do `.env`),
     ou `npm run narrar -- nome-da-historia --windows` para uma voz de teste do Windows.
4. **Sincronizar:** `npm run sincronizar -- nome-da-historia`. Acha o instante de cada palavra na narração
   (é isso que corta as cenas, mexe as bocas e dispara as reações). Precisa dar 90% ou mais de palavras reconhecidas.
5. **Conferir quadros** (recomendado): `npx remotion still Historia out/teste.jpg --frame=300 --props=out/p.json --scale=0.5`
   com `out/p.json` contendo `{"slug":"nome-da-historia"}`. Olhe se os personagens estão no quadro.
   Ou abra `npm run studio`, escolha "Historia" e troque o `slug`.
6. **Renderizar:** `npm run render -- nome-da-historia`. O vídeo sai em `out/nome-da-historia.mp4`.

Atalho: `npm run tudo -- nome-da-historia` faz narração (se faltar e houver chave), sincronização e render.

## Formato do roteiro
```json
{
  "titulo": "Parceiro de jogo",
  "modelo": "historia",
  "formato": "vertical",
  "voz": "Puck",
  "estilo": "Conte como quem conta um causo para um amigo...",
  "musica": "piano.wav",
  "elenco": {
    "leo": { "pele": "#c68b59", "camisa": "#f2c14e", "calca": "#3d5a99", "cabelo": { "cor": "#2b1a10", "estilo": "cacheado" }, "altura": 0.78 }
  },
  "cenas": [
    {
      "id": "c01",
      "fala": "Nessa cidade, ...",
      "cenario": "rua",
      "atores": [{ "quem": "leo", "pos": [-5, 0, 3], "para": [0, 0, 3], "acao": "andar", "rot": 0, "expressao": "feliz",
                   "acoes": [{ "em": "trecho da fala", "expressao": "surpreso" }] }],
      "cam": { "de": { "pos": [-5, 1.5, 9], "alvo": [-4.5, 1.0, 3] }, "para": { "pos": [0, 1.4, 6.5], "alvo": [0, 1.0, 3] } }
    }
  ]
}
```

### Geral
- `modelo`: `"historia"` (obrigatório para este modo).
- `voz` / `estilo`: só para a narração pelo Gemini.
- `musica`: arquivo em `public/musica/` (padrão `piano.wav`, gerada pelo projeto) ou `null`. `volumeMusica` (padrão 0.16).
- `legendas`: `false` desliga a legenda.
- `elenco`: cada personagem com `pele`, `camisa`, `listras` (opcional), `calca`, `sapato`, `cabelo` (`cor` + `estilo`:
  `curto`, `cacheado`, `lados`, `coque`, `careca`), `oculos`, `bigode` (cor), `altura` (1 = adulto, ~0.78 = criança).

### Cena
- `fala`: o que o narrador diz nessa cena. Ideal: 1 ou 2 frases curtas (3 a 7 segundos).
- `cenario`: `rua` (subúrbio com casas, cercas, árvores, nuvens, passarinhos), `sala` (sofá e TV) ou `quarto` (cama e TV). `noite: true` vira noite.
- `tv`: cor da tela ligada (passa um joguinho na TV).
- `tela`: `{ "texto": "SEU PARCEIRO:\nANTÔNIO", "em": "mostrou", "cor": "#ffffff", "fundo": "#1b3a8c" }`.
  O texto é digitado na tela da TV a partir do trecho `em` da fala. Use para mensagens, nomes, avisos. Ponha a câmera perto da TV.
- `objetos`: `{ "tipo": "mesa|console|caixa|presente|arvore|caminhao", "pos": [x,y,z], "para": [x,y,z], "ate": 0.6, "rot": graus, "cor": "#hex" }`.
  Com `para`, o objeto se move e freia (ex.: o caminhão de mudança chegando).
- `cam`: plano de câmera `de` → `para` (cada um com `pos` e `alvo`). A câmera desliza suave entre os dois durante a cena.
- `cartela`: `{ "texto", "fundo" }` troca a cena 3D por um cartão de texto. Evite: prefira mostrar na `tela` ou na cena.

### Ator
- `quem` (chave do elenco), `pos` `[x, y, z]` (y = 0 no chão).
- `acao`: `parado` (padrão), `andar` (de `pos` até `para`, termina em `ate` × duração da cena, padrão 0.8) ou `sentado`.
- `rot`: para onde olha, em graus (0 = para +z, 180 = para -z, 90 = para +x, -90 = para -x). Ao terminar de andar, vira para `rot`.
- `expressao`: `neutro`, `feliz`, `triste`, `surpreso`. `chorando: true` faz lágrimas escorrerem.
- `falando: true` (boca acompanha toda a narração da cena) ou `falando: "trecho"` (a partir desse trecho: fala de personagem).
- `segurando: true` + `objeto`: `console` (padrão), `caixa` ou `presente`. `jogando: true` mexe no controle.
- `acenando`, `pulando`, `olhar` (gira a cabeça, graus), `olharBaixo` (inclina a cabeça, graus; negativo olha para cima).
- `acoes`: lista de mudanças no meio da cena, no instante em que a narração diz `em`. Ex.:
  `[{ "em": "era Antônio", "expressao": "surpreso" }, { "em": "parou", "olhar": 55 }]`. Aceita qualquer campo acima.

Personagens já fazem sozinhos: respirar, piscar, mexer os olhos, balançar, gesticular quando falam, reagir (esticar) quando mudam de emoção.

### Mapa dos cenários (unidades em metros)
- **Rua:** casas em x = -18, -9, 0, 9, 18 (fachada em z ≈ -3, varanda até z ≈ -0.5), cercas em z 1.6,
  calçada em z ≈ 3, asfalto de z 4.3 a 11.7 (faixa em z 8). Câmera típica: y 1.4–1.7, z 7–10, mirando y ≈ 1.
- **Sala/quarto:** TV em x 0.5, z -3.9 (centro da tela em y 1.35). Sofá da sala em x 0.5, z 1.9:
  sentados em z 1.55, x 0.0 e 1.05 (sozinho: 0.3), `rot` 180 (olhando a TV). Cama do quarto em x -3.6, z 1.2.
  - Close na TV: `pos [0.5,1.45,1.4] → [0.5,1.38,0.5]`, `alvo [0.5,1.35,-3.9]`.
  - De frente para o sofá: `pos [0.5,1.5,-2.6]`, `alvo [0.5,1.0,1.55]`. Close num rosto sentado: câmera a ~1.7 m, y ≈ 1.3.
- Altura da cabeça: adulto ≈ 1.5, criança ≈ 1.17 (em pé).
- **O quadro vertical é estreito** (~24° na horizontal): para caber dois personagens a 1,5 m um do outro, a câmera fica a 4–5 m.
  Close: 1,5–2,5 m. Nunca ponha a câmera dentro de um objeto (o caminhão tem ~6 m × 2 m).

## Música
A trilha padrão (`piano.wav`) é gerada pelo próprio projeto (livre de direitos). Para usar outra, coloque o arquivo
(com licença) em `public/musica/` e ponha `"musica": "nome-do-arquivo.mp3"` no roteiro.

## Modo documentário (imagens de arquivo)
O projeto também monta documentários com fotos reais do Wikimedia Commons (`npm run novo -- nome documentario`).

Monta documentários narrados com imagens reais de arquivo, tudo por código (Remotion):
câmera lenta nas fotos, datas datilografadas, carimbos, números que contam, pinos em mapas,
cartelas de capítulo, legendas palavra por palavra, trilha e efeitos sonoros.
Nenhum quadro é gerado por IA: as imagens vêm do Wikimedia Commons, só com licença livre, e os créditos ficam salvos.

Formatos: **vertical** 1080x1920 (Reels, Shorts, TikTok) e **horizontal** 1920x1080 (YouTube).

### Instalar (uma vez)
1. Instale o [Node.js](https://nodejs.org) 20 ou mais novo.
2. Na pasta do projeto: `npm install`
3. `npm run sons` (gera os efeitos sonoros e a trilha padrão)

Na primeira sincronização o projeto baixa o Whisper (transcrição local, grátis), uns 500 MB.

### Fazer um vídeo
```
npm run novo -- nome-do-video            (ou: npm run novo -- nome-do-video horizontal)
```
1. **Roteiro**: edite `public/projetos/nome-do-video/roteiro.json` (formato abaixo).
2. **Imagens**: `npm run imagens -- nome-do-video`. Confira as imagens em `img/`.
   Não gostou de alguma? Mude a `busca` da cena e rode de novo com `TROCAR=c03 npm run imagens -- nome-do-video`,
   ou coloque sua própria imagem na pasta `img/` e aponte em `"img"`.
3. **Narração**: grave ou gere a narração com o texto **exato** das falas, na ordem das cenas,
   e salve como `public/projetos/nome-do-video/narracao.mp3` (ou .wav/.m4a). Serve qualquer voz (Muse, ElevenLabs, gravação).
   - Sem narração ainda? `npm run narrar -- nome-do-video --windows` cria uma voz de teste do Windows para pré-visualizar.
   - Com chave do Gemini no `.env`: `npm run narrar -- nome-do-video` gera a narração pelo Gemini TTS.
4. **Sincronizar**: `npm run sincronizar -- nome-do-video`. Acha o instante de cada palavra na narração.
5. **Pré-visualizar** (opcional): `npm run studio`, escolha "Documentario" e troque o `slug` nas props.
6. **Renderizar**: `npm run render -- nome-do-video`. O vídeo sai em `out/nome-do-video.mp4`,
   e os créditos das imagens em `out/nome-do-video-creditos.txt` (cole na descrição).

Atalho: `npm run tudo -- nome-do-video` faz imagens, sincronização e render em sequência.

### Formato do roteiro
```json
{
  "titulo": "O cemitério de cartuchos da Atari",
  "formato": "vertical",
  "musica": "padrao.wav",
  "volumeMusica": 0.14,
  "cenas": [
    {
      "id": "c01",
      "fala": "Setembro de 1983. Caminhões da Atari entram num aterro no deserto do Novo México.",
      "busca": ["Alamogordo New Mexico desert", "Chihuahuan Desert"],
      "camera": "zoom-in",
      "destaques": ["deserto"],
      "elementos": [{ "tipo": "data", "texto": "Novo México · 1983", "em": "Setembro" }]
    }
  ]
}
```
Por cena:
- `fala`: o que o narrador diz. Uma cena = uma imagem. Ideal: 1 ou 2 frases (4 a 8 segundos).
- `busca`: termos para o Wikimedia Commons, de preferência em inglês. Tenta um por um até achar.
- `img`: arquivo em `img/` (o script preenche sozinho).
- `camera`: `zoom-in`, `zoom-out`, `pan-esq`, `pan-dir`, `sobe`, `desce`, `foco` (aproxima do ponto `foco`), `parada`. Sem isso, alterna sozinho.
- `foco`: `[x, y]` em % da imagem, para onde a câmera mira.
- `destaques`: palavras da fala que aparecem na legenda em serifa itálica dourada.
- `elementos`: surgem no instante em que a voz diz o trecho `em`:

| tipo | campos | o que faz |
|---|---|---|
| `data` | `texto` | local/data datilografados no canto, com som de máquina de escrever |
| `carimbo` | `texto`, `cor`, `x`, `y`, `rot` | carimbo vermelho que bate na tela, com tremida |
| `numero` | `valor`, `prefixo`, `sufixo`, `rotulo`, `casas` | número grande contando até o valor |
| `pino` | `x`, `y` (em % da imagem), `rotulo` | pino de mapa com nome; a câmera aproxima dele |
| `titulo` | `texto`, `sobre` | cartela de capítulo |
| `citacao` | `texto`, `autor` | citação em destaque (só use citações reais) |

Geral: `formato` (`vertical`/`horizontal`), `musica` (arquivo em `public/musica/`, ou `null`), `volumeMusica`, `legendas` (`false` desliga).

### Visual
Cores, fontes e o filtro "foto de arquivo" ficam em `src/tema.ts`.

### Direitos e monetização
- O script só baixa imagens em domínio público, CC0, CC BY e CC BY-SA. As CC BY pedem crédito:
  ele já aparece no canto da imagem e vai para o arquivo de créditos. Cole na descrição.
- Música: a trilha padrão é sintetizada pelo projeto (livre). Se usar outra, confira a licença.
- YouTube: canais com vídeos em massa todos iguais podem ser desmonetizados ("conteúdo inautêntico").
  Cada vídeo precisa de pesquisa, roteiro e ângulo próprios. O gerador cuida só da montagem.