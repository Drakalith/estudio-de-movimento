# Último vagão: como dirigir este trecho

**Este é um recorte jogável, não o prólogo completo.** Tem a plataforma vazia, a inscrição junto do túnel, o trem, o corte da pena e um trecho livre na forja. O Viajante aparece na plataforma, com cabeça e pálpebras animadas; não há dublagem. Formas das três áreas são originais e provisórias. Não há mapas, material fotográfico ou geometria das referências.

## Jogar

Dê dois cliques em **Reflexo-Entre-Paginas-v1.7.html**. Na tela inicial, deixe **Ligar áudio** marcado e pressione **Entrar na estação**. Em um navegador sem OpenGL/WebGL ativo, abra os ajustes de gráficos antes de tentar novamente.

**Ver personagem** muda para a câmera de acompanhamento. **Ver rosto** faz o contracampo do adulto no metrô. A posição do jogador não muda. Ao andar, a câmera retoma o acompanhamento. O vagão e a forja continuam em primeira pessoa.

1. Ande de **W A S D** (ou setas) até o ponto amarelo junto do túnel, e aperte **E** para ler.
2. Quando o trem parar, chegue perto da borda. O botão muda para **Entrar no vagão**. Aperte **E**.
3. Ande pelo corredor do vagão até o ponto amarelo e interaja para olhar a janela.
4. O motor assume a câmera brevemente. Escute o trem sumir. A pena começa no escuro antes de o diário aparecer.
5. Quando ler **Controle devolvido**, ande na forja, contorne o fogo e aperte **E** perto do diário.

**Arrastar** olha em volta sem mover o personagem. **Q/F** também viram o olhar. O touch tem setas próprias. A mesa **Mixar** é a mesma do Estúdio. **Recomeçar** reinicia só o recorte. Em **Último vagão**, no editor 1.7, você abre a mesma fase dentro de uma janela sem alterar o projeto que já estava trabalhando.

| Plataforma | Janela e trilhos | Pena e luz da forja |
|---|---|---|
| ![Relógio suspenso, faixa tátil e iluminação fria da plataforma vazia](telas/look-plataforma.png) | ![Lâmpadas do túnel em perspectiva antes de as luzes se apagarem](telas/look-tunel.png) | ![Diário aberto com haste e plumas da pena modeladas em 3D](telas/look-pena.png) |
| [Trem chegando](telas/look-trem.png) | [Dentro do vagão](telas/look-vagao.png) | [Controle devolvido na forja](telas/look-forja.png) |

## Como foi feito

- **Três espaços 3D.** São centenas de objetos 3D posicionados em centímetros, sem imagem de fundo. O trem desliza nos trilhos, as portas deslizam nas laterais e a luz de névoa muda por plano. Bancos terracota, barras, luminárias, trilhos, janela e pilares foram feitos no código do Estúdio.
- **Câmera óptica.** O mesmo visor WebGL existente passa a aceitar perspectiva, névoa e duas fontes com queda de intensidade. A câmera ortográfica e a iluminação anterior continuam padrão em projetos antigos. A luz aqui não produz sombra projetada de ray tracing; realces e contraste são controlados visualmente.
- **Controle da plataforma ao papel.** Ações só funcionam dentro das zonas. O trem chega antes de liberar a entrada. Na transição, não é possível andar, e a câmera/áudio têm seu próprio relógio. A forja devolve explicitamente o controle. Colisões de navegação são por áreas retangulares simples, não simulação ferroviária.
- **Áudio.** Mesa existente com fontes procedurais: grave de trem, porta, passos, risco no papel e fogo. O listener começa após um gesto. No teste, a janela sem trem/pena variou pelo relógio de renderização e áudio; veja o valor medido no relatório.
- **Acabamento.** É uma maquete estilizada, com chão e paredes modulares. A abóbada, as nervuras, o arco do túnel, o toque de luz no piso e a aproximação dos trilhos curvos são procedurais. A masmorra é um [outro trecho](MASMORRA.md), sem ligação automática com a forja.

[A mesma malha em terceira pessoa](telas/look-viajante-metro.png) · [Retrato na plataforma](telas/look-rosto-metro.png) · [Registro da interação](../relatorios/travessia-look.json)

## Para quem usa LLM

O arquivo **[travessia.json](../exemplos/travessia.json)** descreve os limites das zonas, onde se interage, os tempos do trem, a pausa e os sons. Peça uma alteração pontual no JSON; o motor valida limites, nome e sons. As geometrias vivem em **[cenario-travessia.js](../src/cenario-travessia.js)**. Editar o arquivo de zonas não reforma a geometria nem move automaticamente os bancos. Para gerar um HTML novo e preservar o anterior:

    node api/estudio.cjs travessia Demo-Curta.html exemplos/travessia.json

Sem o último argumento, usa o exemplo padrão. O CLI não sobrescreve um HTML existente. O espelho é o mesmo código, não uma renderização prévia. O vídeo pode ser produzido pela captura do próprio motor em outro passo.

## Verificação

O teste usa teclado no Chromium, bloqueia ação fora da zona, entra no vagão, confere a câmera sem mover o corpo e aguarda o som antes da imagem. Confirma que a forja devolve os controles e que o diário abre. O teste roda tanto o HTML como a abertura isolada dentro do editor e verifica zero requests de rede e zero exceções do navegador. O áudio foi verificado pelo relógio Web Audio e tipos de fontes, não por uma sessão de audição no equipamento do usuário.

    node --test testes/travessia.cjs
    node testes/travessia-web.cjs

O teste de browser usa Playwright como dependência de teste (não de execução). Gere o HTML antes do teste se estiver trabalhando só com o código-fonte. [Eventos observados](../relatorios/travessia.json).


**Versão 1.7:** [percurso com câmera opcional no viajante, interior/forja refinados](ACABAMENTO.md). O HTML inicial da 1.5 continua disponível.
