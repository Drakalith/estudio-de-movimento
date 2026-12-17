# Viajante adulto · estudo de forma e movimento

Os dois lados da imagem abaixo são renderizações diretas dos visores do Estúdio. O teste usou a mesma câmera, as mesmas duas fontes de luz e o mesmo quadro da corrida. Não há personagem de outro programa, pintura posterior, textura fotográfica ou imagem gerada sobre o resultado.

[![Rosto e corrida do Viajante nas versões 1.6 e 1.7 do Estúdio](telas/look-antes-depois.png)](telas/look-antes-depois.png)

## Onde olhar

- **Editor:** abra [Estudio-Direcao-IA-v1.7.html](../Estudio-Direcao-IA-v1.7.html) e escolha **Oficina 3D → Retrato**. Gire a imagem, compare Corrida e Costas. Rosto, mãos, roupa e cabelo pertencem ao [projeto editável](../exemplos/viajante-17.movimento.json).
- **Cena:** em [O último vagão](../Reflexo-Entre-Paginas-v1.7.html), entre na estação e use **Ver personagem → Ver rosto**. O adulto da Oficina é instanciado ali pelo mesmo molde, sem usar o JSON pessoal aberto no editor. Andar retoma a visão de costas.
- **Física:** na [masmorra](MASMORRA.md), o mesmo tipo de rig alimenta o controlador de contato. Não é um clipe de tropeço. O percurso é separado da forja.

| Na estação | No contracampo |
|---|---|
| [![Viajante na plataforma](telas/look-viajante-metro.png)](telas/look-viajante-metro.png) | [![Rosto em três quartos na estação](telas/look-rosto-metro.png)](telas/look-rosto-metro.png) |

## O que o motor faz

**Retrato.** O crânio tem perfis por altura, com volumes da testa, órbitas, maçãs, nariz, lábios e queixo. As íris são recortadas pelas pálpebras. A piscada altera pontos da fenda palpebral sem trocar o rosto ou modificar o projeto salvo. O cabelo combina uma base contínua com mechas afiladas e fios de contorno. A barba curta usa pequenos fios e variação de cor. As coordenadas da pele e do tecido vêm da posição de repouso da malha, para o detalhe acompanhar a pose.

**Roupa e corpo.** As mangas compartilham vértices com a cava. Punhos, capuz, ilhós, bolso curvo, cadarços, sola e dedos aparecem de qualquer ângulo. Há inércia nos cordões, limitada ao redor do peito. O moletom segue os pesos das juntas; não há simulação integral de cada fibra. A malha padrão tem **13.783 vértices, 22.830 triângulos** e 16 juntas na exportação.

**Corrida.** O clipe tem 28 quadros, a 36 quadros/s. As curvas locais definem apoio, flexão, passagem pela ponta e balanço. A altura da raiz acompanha a extensão das pernas, e os braços avançam em oposição. No molde padrão foram medidos 20 quadros com uma das solas a menos de 1 cm do piso e 8 com ambas no ar, em dois passos. É uma animação por articulações, não uma corrida aprendida. Não é uma medida de realismo anatômico nem de desempenho em FPS.

**Ambiente.** Abóbada, nervuras, azulejos, trilhos em curva, portas, sinalização e ponteiros são geometria ou materiais procedurais. A câmera de acompanhamento usa uma sombra de contato aproximada. Luz e profundidade são calculadas no visor WebGL. O GLB contém a geometria, os materiais básicos, o esqueleto e dois clipes; piscada em tempo real, iluminação e cordões dinâmicos ficam no motor.

**Compatibilidade.** O molde novo usa o campo `retrato: 2`. O [exemplo antigo](../exemplos/viajante-adulto.movimento.json) continua com 4.829 vértices e 9.392 triângulos; a assinatura das posições, cores e índices das faces é a da 1.6. Isso evita mover as pinceladas antigas para outra região. Em caso de edição, preserve sempre a cópia anterior.

## Como verificar

Para jogar, basta extrair o pacote e abrir **COMECE-AQUI.html**. Para repetir as provas de navegador, instale Playwright e seu Chromium. O validador do GLB usa gltf-validator. Execute na raiz do repositório:

    node --test testes/retrato.cjs testes/oficina-3d.cjs testes/travessia.cjs testes/subterraneo.cjs
    node testes/comparar-retratos.cjs
    node testes/oficina-3d-web.cjs
    node testes/travessia-web.cjs
    node testes/subterraneo-web.cjs
    node testes/visual.cjs
    node testes/validar-glb.cjs exemplos/viajante-17.glb
    python montar-pacote.py Estudio-1.7-novo.zip

Para reconstruir a partir das fontes, rode **python montar.py**, depois **python montar-subterraneo.py**. O comando **node api/estudio.cjs travessia Minha-copia.html exemplos/travessia.json** gera a mesma experiência em arquivo novo, sem substituir seu trabalho. Depois de extrair o ZIP, **node testes/entrada-web.cjs caminho/da/pasta** verifica os oito links, três miniaturas, os três pontos de entrada e a largura de 390 px da página inicial.

Foram executados 56 testes de unidade. Em Chromium 131 por software, a Oficina salvou, reabriu e repintou o modelo sem alterar o ID. O percurso chegou ao diário. A comparação do Nimbo preservou 31 peças, as matrizes e a imagem de 420 × 420 em Cena, Jogar e HTML exportado. O ensaio de treinamento do Nimbo não demonstrou chegada estável ao alvo. A arte continua estilizada. Não foram medidos desempenho ou áudio no computador do jogador.

[Oficina](../relatorios/oficina-look.json) · [GLB sem erros ou avisos](../relatorios/look-glb.json) · [Metrô e áudio](../relatorios/travessia-look.json) · [Nimbo](../relatorios/encaixes-look.json) · [Masmorra](../relatorios/masmorra.json)
