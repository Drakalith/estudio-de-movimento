# Como conferimos a versão 1.4

[Voltar à página inicial](../README.md) · [Montagem e ferramentas](GUIA.md)

## O que passou

- **38 testes de código**: referências, atualização por ID, travas, operação atômica, desfazer, CLI e MCP, exportação, articulações, física de equilíbrio, tempo dos sons e dois formatos de personagem.
- **Editor no Chromium**: [onze verificações](../relatorios/navegador.json). Incluem teste jogável no editor, HTML independente, filme, prévia em tela estreita e um servidor local de IA. As verificações offline não aceitaram chamadas externas.
- **Aparência**: [as 31 peças do Nimbo](../relatorios/comparacao.json) têm as mesmas matrizes e o mesmo recorte de 420 × 420 em repouso e câmera equivalente na Cena, no teste e no HTML de jogo. Na arena medimos o erro de encaixe das peças em um quadro de treinamento. O treino pode terminar sem atingir um resultado válido.
- **Equilíbrio**: [registro do navegador](../relatorios/equilibrio.json). Mesmo impulso com apoio sob um pé; queda para lados opostos e retorno após liberar o controle. No plano não houve queda. O [teste matemático](../testes/equilibrio.cjs) cobre retirada de apoio, degrau pequeno, orientações e 30/60/120 quadros por segundo.
- **Áudio**: o [registro](../relatorios/som.json) inclui eventos, níveis de sinal de um trecho estéreo e intervalo silencioso. É medição, não avaliação por ouvido.
- **Personagens**: [dois exemplos](../relatorios/avatar.json), um por formato. Foram abertos, salvos e reabertos, testados no plano e no apoio assimétrico. Para o formato da Bancada, usamos um arquivo de exemplo criado com a mesma estrutura; não executamos os aplicativos de origem.
- **GLB**: [os quatro relatórios](../relatorios/glb.json) para Nimbo, Viajante, Noa e Espelho Vivo usaram o [validador Khronos](https://github.com/KhronosGroup/glTF-Validator). Cada um retornou zero erros e zero avisos. Validar o formato não prova que a aparência será idêntica em todos os leitores.

## Quanto a IA local precisou de ajuda?

[Teste com dez pedidos em português](../relatorios/qwen.json) · [script](../testes/qwen.cjs).

O teste usa o [Qwen3-0.6B em GGUF](https://huggingface.co/Qwen/Qwen3-0.6B-GGUF) Q8 e [llama.cpp b6580](https://github.com/ggml-org/llama.cpp/releases/tag/b6580). O modelo responde a cinco campos restritos por esquema: objeto, ação, câmera, cor e presença de fase jogável. A avaliação só considera a frase inteira correta se os cinco coincidirem.

| Interpretação | Frases inteiras corretas |
|---|---:|
| Receita enviada pelo modelo | 2 / 10 |
| Receita após conferir termos explícitos no pedido | 10 / 10 |

Por exemplo, para “robô azul” a primeira receita escolheu turquesa. O catálogo detectou a cor pedida e priorizou azul. Essa conferência usa regras, não treina o modelo e não prova que pedidos livres funcionam. A amostra é pequena, cinco frases foram usadas no desenvolvimento e cinco foram adicionais; não é uma avaliação independente nem uma comparação com outros produtos.

### Reprodução

1. Execute os comandos no [guia](GUIA.md). O editor não exige essas dependências para abrir.
2. Para o ensaio de IA, prepare localmente os executáveis e pesos que tem autorização para usar. Aponte `LLAMA_SERVER` para o executável, `LLAMA_MODEL` para o GGUF e opcionalmente `RELATORIO` para o arquivo de saída. Execute `node testes/qwen.cjs` sem outros servidores na porta de teste 28788 ou defina `PORT`.
3. Para exportar Nimbo, use `node api/estudio.cjs demo nimbo.json` e `node api/estudio.cjs glb nimbo.json nimbo.glb`. Para outro ator, baixe o projeto no editor e substitua o nome de entrada. O script `node testes/espelho.cjs pasta-nova` cria o estudo de tomada.
4. O validador usado foi gltf-validator 2.0.0-dev.3.10. Os recortes e o som foram conferidos no Chromium 131.0.6778.204 com WebGL por software; isso não mede desempenho no hardware do usuário.

