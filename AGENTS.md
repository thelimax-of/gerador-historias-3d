# Instruções para agentes (Muse, Claude ou outro)

Este projeto transforma um roteiro em uma **historinha animada 3D** narrada (vertical, 50–75 s).
Comandos e formato completo do roteiro: README.md. Como escrever a história: **HISTORIAS.md** (obrigatório ler).

## Quando pedirem uma historinha
1. Escolha uma regra da cidade original (HISTORIAS.md tem um banco de ideias). **Toda história começa com "Nessa cidade,".**
   Não copie histórias, personagens ou falas de outros criadores.
2. Escreva as 7 batidas (regra, desejo, regra acontecendo, busca, virada 1, virada 2, fecho com graça).
   Duas viradas, tom de surpresa e humor; final engraçado ou quente mostrado na cena final (nunca em cartela).
3. `npm run novo -- <slug>` (slug curto, minúsculo, com hífens) e edite `public/projetos/<slug>/roteiro.json`:
   - 10 a 13 cenas, 1–2 frases faladas por cena, linguagem de conversa em português do Brasil.
   - Números escritos como serão falados ("mil novecentos e setenta e oito").
   - Mensagens e nomes aparecem na TV com `tela` (câmera perto da TV), não em cartela.
   - Toda revelação tem um plano de reação logo depois; use `acoes` com `em` = trecho que existe literalmente na `fala` da mesma cena.
   - Personagem que fala uma frase: `"falando": "trecho"`.
   - Posições e câmeras: use o "Mapa dos cenários" do README. O quadro vertical é estreito: confira os enquadramentos.
4. **Narração**: o áudio precisa ter o texto exato de todas as `fala`, na ordem. Salve como `public/projetos/<slug>/narracao.mp3`.
   Sem voz própria: `npm run narrar -- <slug>` (Gemini, precisa de GEMINI_API_KEY no .env).
5. `npm run sincronizar -- <slug>`. Se menos de 90% das palavras baterem, a narração não segue o roteiro: corrija antes de renderizar.
6. **Confira quadros** de cada cena antes do render completo:
   `npx remotion still Historia out/c05.jpg --frame=<segundo×30> --props=out/p.json --scale=0.4` (com `out/p.json` = `{"slug":"<slug>"}`).
   Os tempos de cada cena aparecem no fim do `sincronizar`. Ajuste `cam`/`pos` se alguém estiver cortado, tampado ou fora do quadro.
7. `npm run render -- <slug>` e entregue `out/<slug>.mp4`.

## Código da historinha
- `src/historia/Historia.tsx`: linha do tempo, câmera, atores (sincronia da boca, ações no tempo da fala), cartela, legenda karaokê, áudio.
- `src/historia/Boneco.tsx`: o personagem e todas as animações (piscar, olhar, boca, lágrimas, gestos, andar, sentar).
- `src/historia/Cenarios.tsx`: rua, sala/quarto, TV com texto e joguinho, caminhão, presente, mesa, caixa, árvores, nuvens.
- `src/historia/toon.tsx`: material cartoon com contorno. `scripts/`: narrar, sincronizar (Whisper local), sons, render.

## Documentário (só quando pedirem documentário)
1. **Pesquise** o tema em fontes confiáveis. Anote datas, números e nomes com a fonte. Nada de fato inventado,
   nada de citação inventada (o elemento `citacao` é só para frases reais e verificáveis).
2. `npm run novo -- <slug>` (slug curto, minúsculo, com hífens). Use `horizontal` para YouTube longo.
3. **Escreva o roteiro** em `public/projetos/<slug>/roteiro.json`:
   - Gancho forte na primeira cena (data + mistério, ou pergunta). Shorts: 45 a 75 s (8 a 12 cenas). Longo: 8 a 15 min.
   - Uma cena = uma imagem = 1 ou 2 frases faladas. Escreva como se fala, em português do Brasil.
   - Números que a voz fala devem estar escritos como serão lidos (ex.: "97%", "1983").
   - Use os elementos com moderação: no máximo um por cena, e varie (data, número, carimbo, pino, título).
   - `em` deve ser um trecho que existe literalmente na `fala` da mesma cena.
   - `busca`: 2 ou 3 termos em inglês, do mais específico ao mais genérico.
4. `npm run imagens -- <slug>` e **olhe cada imagem** em `img/`. Se uma não combinar com a fala,
   troque a `busca` e rode `TROCAR=<ids> npm run imagens -- <slug>`.
5. **Pino em mapa**: use um mapa de localização ("<Estado/País> location map") e calcule `x`/`y` em % da imagem.
   Abra a imagem, ache as bordas conhecidas (latitude e longitude) e interpole. Confira olhando a imagem.
6. **Narração**: o áudio precisa ter o texto exato das falas, na ordem. Salve como `public/projetos/<slug>/narracao.mp3`.
   Para testar sem voz definitiva: `npm run narrar -- <slug> --windows`.
7. `npm run sincronizar -- <slug>`. Se menos de 90% das palavras baterem, a narração não segue o roteiro: corrija antes de renderizar.
8. `npm run render -- <slug>`. Confira alguns quadros (ex.: `npx remotion still Documentario out/teste.png --frame=150 --props='{"slug":"<slug>"}'`).
9. Entregue `out/<slug>.mp4` e o texto de `out/<slug>-creditos.txt` para a descrição.

### Código do documentário
- `src/Documentario.tsx`: linha do tempo (cenas cortadas no início da fala de cada uma, transições, sons).
- `src/Foto.tsx`: câmera nas fotos e pinos. `src/Elementos.tsx`: data, carimbo, número, citação, título.
- `src/Legendas.tsx`: legendas. `src/tema.ts`: cores e fontes.
- `scripts/`: imagens (Wikimedia), narrar (Gemini ou voz do Windows), sincronizar (Whisper local), sons, render.
