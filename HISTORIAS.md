# Como escrever uma historinha que prende (modelo "historia")

Guia para quem escreve os roteiros (você, o Muse ou o Claude). O objetivo é um vídeo de 50 a 75 segundos
que a pessoa assiste até o fim e manda para alguém. O que prende não é a tristeza: é a **curiosidade** e a **virada**.

## A fórmula em 7 batidas

| # | Batida | Duração | O que acontece | Exemplo ("Parceiro de jogo") |
|---|--------|---------|----------------|------------------------------|
| 1 | **Regra da cidade** | 1 frase | Começa **sempre** com "Nessa cidade," e uma regra mágica simples, fácil de entender. A regra já faz a pessoa imaginar o que pode dar errado. | "Nessa cidade, quando você liga um videogame pela primeira vez, a tela mostra o nome do seu parceiro de jogo pra vida toda." |
| 2 | **Protagonista e desejo** | 1–2 frases | Alguém que quer muito alguma coisa ligada à regra. | Léo ganha o videogame e liga, ansioso. |
| 3 | **A regra acontece** | 1 frase | A regra age, de forma **visível na cena** (tela, carta, objeto). | Na tela: "ANTÔNIO". |
| 4 | **Problema / busca** | 2 frases | O resultado não faz sentido, ou é o oposto do esperado. O personagem tenta resolver e falha (mostrar 2–3 tentativas rápidas). | Ele não conhece nenhum Antônio. Procura em todo lugar. |
| 5 | **Virada 1 (surpresa)** | 1–2 frases | A resposta aparece de onde ninguém esperava. Logo depois, um **plano de reação** do protagonista. | O vizinho novo, um senhor de 70 anos, se chama Antônio. Léo fica decepcionado. |
| 6 | **Virada 2 (muda o sentido)** | 1–2 frases | Uma informação nova que faz a pessoa reinterpretar tudo o que viu. É o momento de "ahh". | O senhor esperou 50 anos: na tela dele estava escrito "Léo". |
| 7 | **Fecho com graça** | 1 frase | A última frase é engraçada ou quente e aparece **sobre a cena final**, nunca numa cartela. Deixa um sorriso. | "Até hoje, o Léo não ganhou nenhuma partida." |

## Regras de ouro

1. **Toda história começa com "Nessa cidade,".** É a marca do canal: quem vê já reconhece o formato.
2. **A primeira frase é o vídeo.** Se a regra da cidade não dá vontade de saber o resto, nada salva. Teste: dá para imaginar 3 histórias diferentes com essa regra? Então é boa.
3. **Duas viradas, não uma.** A primeira surpreende; a segunda dá sentido. Uma história só triste ou só fofa sem virada não prende.
4. **Misture tons.** Curiosidade → frustração leve → surpresa → humor → ternura → risada no final. Tristeza pode aparecer, mas como tempero, não como prato principal.
5. **Mostre, não conte.** Toda informação importante aparece na cena: texto na tela da TV (`tela`), objeto, expressão. Use `cartela` só em último caso.
6. **Toda revelação tem um plano de reação** logo depois (close no rosto, `expressao` mudando no momento certo com `acoes`).
7. **Algo muda a cada 3–5 segundos:** câmera nova, alguém entra, alguém reage, o texto aparece. Nada de cena parada.
8. **Frases curtas, faladas.** Máximo 2 frases por cena, linguagem de conversa ("O problema é que…", "Até que…", "E aí veio a maior surpresa:").
9. **Personagens com contraste:** criança × idoso, tímido × exagerado, pequeno × grande. O contraste gera humor sozinho.
10. **Nada de explicar a moral.** O final mostra, não discursa.

## Banco de regras da cidade (ideias originais para começar)

- Nessa cidade, todo videogame mostra na tela o nome do seu parceiro de jogo pra vida toda.
- Nessa cidade, sempre que alguém mente, a lâmpada mais próxima pisca.
- Nessa cidade, todo mundo nasce com um número no pulso: quantas vezes vai poder dizer "eu te amo".
- Nessa cidade, cada casa tem uma porta que só abre uma vez na vida.
- Nessa cidade, quando você perde algo, ele aparece na casa da pessoa que mais precisa dele.
- Nessa cidade, toda criança recebe, aos dez anos, uma carta escrita por ela mesma no futuro.
- Nessa cidade, os cachorros ganham um superpoder no dia em que o dono mais precisa.
- Nessa cidade, o seu reflexo no espelho mostra quem você vai ser daqui a 20 anos.

## Como transformar em roteiro.json

- Cada batida vira 1 ou 2 cenas (`cenas[]`), cada cena com uma `fala` curta.
- **Texto na tela** (mensagem, nome, aviso): cena com `"cenario": "sala"`, `"tv": "<cor>"` e
  `"tela": { "texto": "SEU PARCEIRO:\nANTÔNIO", "em": "mostrou", "cor": "#ffffff", "fundo": "#1b2a6b" }`,
  com a câmera perto da TV. O texto é digitado na tela a partir do trecho `em` da narração.
- **Reações no tempo certo:** `"acoes": [{ "em": "era Antônio", "expressao": "surpreso" }]`.
- **Fala de personagem:** `"falando": "trecho"` faz a boca mexer a partir desse trecho.
- **Movimento:** atores com `"acao": "andar"` e `para`; objetos com `para` (ex.: o caminhão chegando).
- **Cena final:** sempre uma cena 3D (os dois personagens, a reação final), com a última frase nas legendas.
