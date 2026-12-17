# Um personagem, dois pontos de partida

[Voltar](../README.md)

Não abra os HTMLs antigos dentro do Estúdio. A ponte usa **dados**, não o código antigo. O resultado é um novo personagem 3D estilizado, sempre vestido, que aceita os gestos da Direção IA e o mesmo teste jogável.

## Criar personagem → cinco números

1. No criador original, localize o código de aparência. É a lista que fica dentro de `av`, não o número de bytes ao lado.
2. No Estúdio, salve sua cena, use **Projeto → Novo**, depois **Direção IA → Personagem do Brumaforte**.
3. Cole os números separados por vírgula ou o objeto JSON. Clique em **Ver viajante em 3D** e compare as câmeras. Se gostar, clique em **Aplicar ao projeto**.

Exemplo: `1,1,1,2,0` → cabelo preso, pele média, cabelo castanho, blusa verde e calça marinho. Troque apenas o quarto número por 4 e verifique a blusa vermelha. [Código do exemplo](../exemplos/avatar-av.json).

| Posição | Controle | Valores aceitos |
|---|---|---|
| 1 | Penteado | 0 curto, 1 preso |
| 2 | Tom de pele | 0 escuro, 1 médio, 2 claro |
| 3 | Cabelo | 0 a 8: preto, castanho, ruivo escuro, loiro, platinado, ruivo, laranja, azul, verde |
| 4 | Blusa | 0 a 6: azul, branca, verde, verde clara, vermelha, roxa, amarela |
| 5 | Calça | 0 a 4: marinho, vinho, marrom, cinza, azul claro |

As 1.890 combinações de índices foram verificadas como **descrições diferentes**, não renderizadas uma a uma. A paleta 3D é própria; os valores RGB não são cópias do desenho em pixels.

## Bancada → personagem.json

Use **Baixar pacote** na Bancada. Extraia o ZIP e selecione apenas **personagem.json** no campo da seção Personagem do Brumaforte. Para testar sem o projeto antigo, use [Noa](../exemplos/personagem.json).

A conversão usa nome, altura, largura de tronco, tamanho da cabeça, comprimento das pernas, cabelo, cores da pele, olhos e cabelo, indicação de capa e ausência do braço direito. A roupa base é própria e simplificada. Não há transferência de tecidos, órgãos, lesões, malha GLB original, silhueta livre, equipamento, controladores ou aprendizado anterior. É necessário um humanoide `brumaforte.personagem` versão 1. O limite do arquivo de entrada é de 300.000 bytes.

## Para quem usa uma IA

Numa cena vazia, esta ação cria apenas o personagem. Use a opção de prévia visual se também quiser três planos e uma fase.

```json
{"op":"avatar","id":"viajante","origem":{"av":[1,1,1,2,0]}}
```

O campo `origem` também aceita o objeto de [Noa](../exemplos/personagem.json). A fonte declarativa fica no registro da montagem para rastrear sua origem. A pose e a roupa atuais continuam nas peças do projeto: editar uma peça não reescreve o código original de cinco números. Para transportar edições, salve o projeto inteiro, não apenas o código.

[Conversor](../src/avatar.js) · [Teste de encaixes](../testes/avatar.cjs) · [Comparação após reabertura](../relatorios/avatar.json)

