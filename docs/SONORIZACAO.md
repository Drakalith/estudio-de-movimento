# O que você vai ouvir

[Abrir a apresentação do motor](../README.md)

## Uma cena em três momentos

No editor, entre em **Direção IA** e deixe o exemplo do Nimbo aberto. Clique em **Ligar som**. O navegador espera por esse clique para tocar áudio.

1. **O guardião**: a câmera gira, as folhas caem e uma nota grave acompanha o vento.
2. **O portão**: o sino e a porta entram em momentos diferentes, um pouco à direita.
3. **A passagem**: o personagem caminha. Os passos se deslocam de um lado para o outro.

Use **Mixar**. Diminua **Música** e deixe o vento, ou baixe **Ambiente** para destacar o passo. **Silenciar** interrompe o som. As escolhas de volume e as gravações são locais, só nesta sessão.

[![A mesa de som aberta sobre o filme de exemplo](telas/mesa.png)](telas/mesa.png)

## Tirar um efeito do papel

Com o exemplo já aplicado e sem substituir o seu projeto de trabalho, abra **Direção IA → JSON**, cole a proposta abaixo e clique em **Validar e pré-visualizar**. O primeiro plano vira uma noite com o barulho do trem. Na aproximação, entra a pena riscando papel. Nenhuma peça é recriada.

```json
[
  {"op":"plano","id":"plano","atmosfera":"sombra","sons":[
    {"tipo":"trem","em":0,"duracao":1.8,"entrada":0.35,"saida":0.12}
  ]},
  {"op":"plano","id":"plano-2","atmosfera":"brasa","sons":[
    {"tipo":"pena","em":0.25,"pan":0.32},
    {"tipo":"fogo","em":0.8,"duracao":2,"volume":0.58}
  ]}
]
```

O trem termina em 1,8 s e a pena começa em 2,25 s. Entre eles ficam 450 milissegundos sem nova fonte de som. As deixas pertencem ao plano: se ele mudar de ordem, os sons vão junto.

## Ouvir no jogo

Clique em **Cena → Jogar → Ligar som**. Caminhe com **D**; ao avançar, a fase toca os passos, a moeda e o portão. Em **Equilíbrio → Pé esquerdo**, a aterrissagem usa o material de contato, o lado e a força da batida. O impacto do corpo depende da queda real, não de um horário do filme.

Para ouvir sua própria gravação, escolha uma fonte na mesa e use **Trocar por gravação**. O arquivo deve ser decodificável pelo navegador, ter até 2 MiB, 15 s e dois canais. Para ouvir o resultado, clique em **Testar som**. **Voltar à síntese** remove essa substituição. O áudio do arquivo não é enviado, salvo no projeto nem incluído no HTML exportado.

## Informações para quem programa

- `sons` é uma lista de até 16 deixas por plano. Cada item é um objeto de dados. `em` e `duracao` usam segundos relativos à tomada. `volume` vai de 0 a 1, `pan` de −1 a 1. `entrada` e `saida` dão as rampas de volume. Para modificar só os efeitos, use `{"op":"som","plano":"plano","sons":[]}` e substitua a lista vazia pelas deixas. A lista vazia silencia o plano. Se o corte deixar sons de fora, reduza-os no mesmo comando.
- Fontes: vento, folhas, trilha, passo, salto, pouso, batida, moeda, porta, trem, pena, sino, despertador, fogo e rugido. São **timbres sintetizados**, não uma biblioteca de gravações. Materiais de passo: pedra, madeira, metal e ferro. Atmosferas: limpo, brisa, outono, noite, sombra e brasa. As folhas são elementos de tela calculados pelo tempo, não colisores 3D.
- [Implementação](../src/som.js) com a [Web Audio API](https://www.w3.org/TR/webaudio-1.0/). O [teste no navegador](../testes/som-web.cjs) mede também um trecho estéreo no OfflineAudioContext: trem, intervalo e pena. [Medições e eventos](../relatorios/som.json). O teste verifica se há sinal e silêncio; não substitui avaliação de ouvido.
- [Espelho Vivo](../testes/espelho.cjs) gera outro exemplo com três tomadas de três segundos; nele o trem termina em 5,80 s e a pena começa em 6,25 s. É um estudo de som e transição, não o prólogo inteiro.

