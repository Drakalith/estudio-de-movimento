# Oficina 3D: comece sem programar

Você pode mexer na **mesma malha** que aparece em Animar e Cena. Não é um vídeo e não são blocos coloridos empilhados. O viajante do exemplo é um jovem adulto estilizado. A imagem de referência não está no projeto.

1. Abra **Estudio-Direcao-IA-v1.7.html** no Chrome ou Edge e clique em **Oficina 3D**.
2. Selecione **Viajante adulto**. Compare Frente, Costas, Retrato e Corrida. Arraste a prévia para girar.
3. Mova **Folga do moletom** e solte o controle. Abra **Pintar**, escolha **Moletom**, selecione uma cor e clique em **Pintar região**. Para pintar só uma face, marque a opção e clique direto sobre a malha.
4. Clique **Baixar projeto** para guardar uma cópia editável sem mexer na cena aberta. **Aplicar ao Estúdio** coloca o modelo no projeto. Se você reabrir a Oficina com o mesmo modelo, ela edita o mesmo ID em vez de criar outro.
5. Volte à **Cena → Jogar** para andar com ele. **Baixar OBJ** é uma malha fixa de repouso. O formato JSON mantém a oficina, as poses e a edição. O GLB do exemplo leva esqueleto e movimentos.

| Frente e roupa | Costas | Corrida |
|---|---|---|
| [![Viajante de moletom, calça e tênis na oficina](telas/look-frente.png)](telas/look-frente.png) | [![Face traseira do mesmo moletom com o capuz abaixado](telas/look-costas.png)](telas/look-costas.png) | [![A mesma malha na pose de corrida](telas/look-corrida.png)](telas/look-corrida.png) |

**Projetos antigos:** a 1.7 preserva o molde anterior quando o campo de versão do retrato não existe. Assim uma pincelada não muda de lugar. Para ver o novo rosto, abra o [novo exemplo](../exemplos/viajante-17.movimento.json) ou crie uma pessoa. [Comparação na mesma câmera](ACABAMENTO.md).

## Do desenho ao volume e aos efeitos

Em **Criar → Lousa e nós**, desenhe a silhueta de frente e de lado. Na **Oficina 3D**, clique **Criar volume a partir da Lousa**. O Estúdio lê o contorno preenchido comum das duas vistas, calcula a posição e a espessura por faixa e reconstrói anéis fechados com profundidade. O desenho não vira uma imagem colada na tela. Comece pelo exemplo **Espírito** para comparar Frente e Perfil e ajustar os anéis sem ter que desenhar primeiro.

[![Espírito luminoso de malha 3D com a cauda e partículas ao redor](telas/oficina-espirito.png)](telas/oficina-espirito.png) · [Vista de lado](telas/oficina-espirito-lado.png)

Cada linha do perfil é **[altura, X, Z, raio X, raio Z]**; os valores são em centímetros. O efeito combina brilho da superfície, uma auréola aditiva que acompanha a câmera e partículas em posições 3D. Não há bloom pós-processado nem luz emitida no cenário pelo espírito. O GLB leva a malha e uma emissão simples, não as partículas nem a auréola.

## O que é físico, e o que não é

A forma do moletom é uma superfície com cavas costuradas por índices compartilhados com as mangas. Tecido e calça deformam pelos pesos da malha ligados às articulações. Folgas e dobras maiores são modeladas, não calculadas por um simulador de tecido inteiro.

Os cordões têm nós com inércia, gravidade, comprimento conservado, ponto preso à gola e contato com uma aproximação elipsoidal do peito no visor nativo. Isso foi testado numericamente. O GLB preserva o modelo e os clipes, mas não a dinâmica dos fios específica do visor. O cabelo tem volumes modelados; não é fotorealista. Físicas anatômicas e cortes da Bancada ainda não foram integrados.

## Para quem usa LLM

Peça um plano de mudanças com somente estas operações: **cor** (região), **pintar** (face), **puxar** (vértice), **pessoa** (parâmetros), **perfil** (outros anéis) e **efeito**. Há validação e as operações são atômicas na prévia. Use a revisão e o ID exibidos na leitura, e grave em outro arquivo. Exemplo:

    node api/estudio.cjs oficina-nova viajante.movimento.json pessoa
    node api/estudio.cjs oficina-ver viajante.movimento.json viajante-adulto
    node api/estudio.cjs oficina-editar viajante.movimento.json viajante-adulto exemplos/pintura-oficina.json viajante-verde.movimento.json
    node api/estudio.cjs glb viajante-verde.movimento.json viajante-verde.glb

O plano do exemplo é **[pintura-oficina.json](../exemplos/pintura-oficina.json)**. É simples de validar e desfazer porque não tem JavaScript. Para pré-visualizar os mesmos comandos no console local do Estúdio, use **Oficina3D.prever([...])** e depois revise a imagem. Aplicar projeto continua sendo um botão no editor.

## Onde reproduzir

Os testes verificam a continuidade das mangas dos dois lados, poses com a mesma topologia, a rejeição de geometria impossível, ida e volta do projeto, identidade estável após edição, controle dentro de Cena e a independência do efeito do espírito. O teste do fio compara o mesmo impulso com e sem o colisor.

    node --test testes/oficina-3d.cjs
    node testes/oficina-3d-web.cjs
    node testes/validar-glb.cjs exemplos/viajante-17.glb

[Registro do teste de navegador](../relatorios/oficina-look.json) · [Validação GLB adulto](../relatorios/look-glb.json) · [Validação GLB espírito](../relatorios/oficina-glb-espirito.json). Exemplo verificado no Chromium em software, não na máquina do usuário.


**Versão 1.7:** [acabamento de pele, tecido e fios + mesmo Viajante no metrô](ACABAMENTO.md).
