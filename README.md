<div align="center">

# Estúdio de Movimento

**Crie um personagem, filme uma cena e jogue com ele.**

Versão 1.7 · Oficina 3D, metrô jogável e laboratório de física · Em português · Funciona no navegador

[Comece aqui](COMECE-AQUI.html) · [Editor 1.7](Estudio-Direcao-IA-v1.7.html) · [Baixar ZIP](https://github.com/Drakalith/estudio-de-movimento/archive/refs/heads/evolucao-fisica.zip) · [Guia técnico](docs/GUIA.md)

</div>

Extraia o ZIP inteiro e abra **[COMECE-AQUI.html](COMECE-AQUI.html)** no Chrome ou Edge com WebGL. Se o GitHub mostrar o código da página, use **Baixar ZIP** e abra o arquivo local. Não é preciso instalar um modelo de linguagem ou iniciar um servidor.

## O Viajante na estação

[![Viajante em primeiro plano na plataforma da linha 4, no próprio motor](docs/telas/look-rosto-metro.png)](docs/telas/look-rosto-metro.png)

**Entrar na estação → Ver personagem → Ver rosto**. A câmera muda sem reiniciar o percurso. Ande de novo para seguir o Viajante. A malha é a mesma do molde padrão da Oficina, com cabelo em mechas, cílios, barba curta, tecido e cordões com movimento. A prévia da estação não usa automaticamente as suas edições locais.

[Antes e depois, na mesma câmera](docs/ACABAMENTO.md) · [Projeto do Viajante revisado](exemplos/viajante-17.movimento.json) · [GLB articulado](exemplos/viajante-17.glb)

**Para guardar seu trabalho:** use **Projeto → Baixar projeto**. O JSON permite continuar editando. **Baixar filme HTML** cria uma sessão para assistir; **Baixar fase** cria outra para jogar.

## Modele o viajante e um espírito

Aperte **Oficina 3D**. Compare **Frente**, **Costas**, **Retrato** e **Corrida**. Ajuste a folga do moletom; depois escolha uma cor ou pinte uma face. A prévia não altera seu projeto até você aplicar.

| Viajante adulto | Espírito de bruma |
|---|---|
| [![Moletom com mangas, bolso e capuz em pose de corrida](docs/telas/look-corrida.png)](docs/telas/look-corrida.png) | [![Espírito com rosto, cauda e pontos luminosos no espaço 3D](docs/telas/oficina-espirito.png)](docs/telas/oficina-espirito.png) |
| [Projeto editável](exemplos/viajante-17.movimento.json) · [GLB com movimento](exemplos/viajante-17.glb) | [Projeto editável](exemplos/espirito.movimento.json) · [Perfil por anéis](docs/OFICINA.md#do-desenho-ao-volume-e-aos-efeitos) |

O formato nativo mantém o molde, as cores e as juntas. A Oficina também transforma os contornos da **Lousa e nós** em uma superfície com espessura. [Faça o primeiro modelo passo a passo](docs/OFICINA.md).

## Jogue o prólogo por um instante: Último vagão

[![A plataforma vazia do Estúdio com a abóbada revestida e trilhos em perspectiva](docs/telas/look-plataforma.png)](docs/telas/look-plataforma.png)

**Abra [Reflexo-Entre-Paginas-v1.7.html](Reflexo-Entre-Paginas-v1.7.html) → Entrar na estação.** Ande com **W A S D**. Use **E** para ler o que está escrito perto do túnel, entrar no trem e olhar pela janela. Espere a pena riscar o papel: o jogo devolve o controle dentro da forja.

A plataforma alterna câmeras. O vagão e a forja continuam em primeira pessoa. É um trecho, não o jogo todo. Plataforma, trem e forja foram montados em 3D; os sons são gerados no navegador e a arte ainda é provisória. Dentro do editor existe o botão **Último vagão**, que roda uma cópia separada da cena que você já estava editando.

[Mais capturas e como editar o tempo da transição](docs/TRAVESSIA.md) · [O que ainda falta trazer da Bancada](docs/PONTE-BANCADA.md)

## A única tocha · cena independente

[![Masmorra com a tocha na mão e dois vigias entre a câmera e a luz azul](docs/telas/look-masmorra.png)](docs/telas/look-masmorra.png)

Abra **[A-Unica-Tocha.html](A-Unica-Tocha.html)**. Compare o impacto em um degrau com o piso plano. Pegue a tocha e tente alcançar a saída antes dos vigias. O controle só volta após o corpo recuperar o apoio. [Percurso, teste de contato e limites](docs/MASMORRA.md).

## Experimente o editor em um minuto

[![Prévia do guardião Nimbo na Direção IA com a câmera e três planos](docs/telas/direcao.png)](docs/telas/direcao.png)

1. No alto desta página, clique em **Baixar ZIP**. No Windows, clique com o botão direito no arquivo baixado e escolha **Extrair tudo**. Entre na pasta extraída e dê dois cliques em **Estudio-Direcao-IA-v1.7.html**. Se o GitHub mostrar um monte de texto quando você clica no HTML, volte e baixe o ZIP.
2. Em **Direção IA**, abra **Exemplo: Nimbo e o portão**. Aperte ▶ para assistir. A câmera gira ao redor do Nimbo, chega perto e depois mostra o robô de lado. Clique em **Aplicar ao projeto** para usar esse exemplo.
3. Em **Cena → Jogar**, segure **D** ou **→**. Pegue a moeda amarela, pise no botão vermelho, passe pelo portão e chegue à saída. **Espaço** pula, **R** reinicia e **Esc** volta à cena.

| Desenhe o percurso | Teste a mesma cena |
|:---:|:---:|
| [![Cena com o personagem, a moeda, a porta e a saída na grade 3D](docs/telas/cena.png)](docs/telas/cena.png) | [![O guardião no teste jogável com os controles e o objetivo da fase](docs/telas/jogo.png)](docs/telas/jogo.png) |
| A moeda fica entre o Nimbo e o botão vermelho. | Ao pisar no botão, você vê o portão se abrir. |

## Experimente com outro personagem

Salve o seu projeto antes de trocar. Clique em **Projeto → Novo** e abra **Direção IA → Personagem do Brumaforte**. Você tem dois caminhos:

| Com cinco números | Com o arquivo da Bancada |
|:---:|:---:|
| [![O viajante de cabelo castanho, blusa verde e bolsa no segundo plano](docs/telas/viajante.png)](docs/telas/viajante.png) | [![Noa no teste de equilíbrio em pé com as duas botas no chão](docs/telas/noa.png)](docs/telas/noa.png) |
| Digite **1,1,1,2,0**. Clique em **Ver viajante em 3D**. | Escolha **[personagem.json](exemplos/personagem.json)** na pasta exemplos do ZIP. |
| Você vê o viajante de blusa verde. | Você vê Noa, de cabelo ruivo e capa. |

Depois clique em **Aplicar ao projeto → Cena → Jogar**. O desenho original não é copiado. O Estúdio lê as escolhas de aparência e monta outro personagem em 3D, com peças que você pode editar. [O que passa de um formato para o outro](docs/PERSONAGENS.md).

## Mesma animação. Outra aterrissagem.

**Cena → Jogar → Equilíbrio** ou tecla **B**. O robô sempre pula com a mesma força. O bloco só entra em cena **depois** que o personagem sai do chão.

| Um pé acima do outro | Após estabilizar |
|:---:|:---:|
| [![Nimbo inclinado em 85 graus com um dos pés sobre o bloco](docs/telas/queda.png)](docs/telas/queda.png) | [![Nimbo recuperado ao lado do bloco em ambos os pés](docs/telas/retorno.png)](docs/telas/retorno.png) |
| O pé bate no bloco alto e o Nimbo tomba. | Depois de apoiar o corpo, ele se levanta ao lado do bloco. |

1. Selecione **Piso plano**, depois **Degrau baixo**. Compare a inclinação e o apoio.
2. Use **Pé esquerdo** e **Pé direito**. Marque **Não levantar sozinho** para inspecionar a queda; desmarque para recuperar.
3. Com **Câmera lenta**, retire o apoio durante o voo. Sem a colisão lateral, a trajetória final muda.

O jogo confere o que existe debaixo de cada pé antes de decidir o que acontece. O Nimbo não aprendeu sozinho: voltar a ficar em pé é uma regra do programa. A simulação considera o corpo como uma peça que pode tombar de lado, não cada osso individualmente. [Ensaios de apoio e recuperação](relatorios/equilibrio.json) · [Controlador](src/equilibrio.js)

## Direção sonora

[![Volume geral, ambiente, efeitos e música sobre o exemplo Espelho Vivo](docs/telas/mesa.png)](docs/telas/mesa.png)

Clique em **Ligar som** no filme ou no jogo. **Mixar** controla ambiente, efeitos e música, permite testar 15 fontes e substituir uma fonte por uma gravação local durante a sessão. Assista ao primeiro plano: as folhas caem e o vento muda devagar. Quando o portão responde, o som vem do lado direito. Cada cena tem seu próprio relógio. O jogo responde ao salto, ao piso, à queda e ao portão. As fontes padrão são procedurais; não são gravações de estúdio.

[Veja o plano de som e luz](docs/SONORIZACAO.md) · [Verificação digital](relatorios/som.json)

## O que mais dá para fazer sem programar?

| Modo | Faça este teste |
|---|---|
| **Criar** | Abra Direção IA, escolha outro acabamento e clique em Pré-visualizar direção. Se não gostar, use Descartar prévia. |
| **Animar** | No movimento de acenar, arraste o marcador da linha do tempo para ver o braço subir e a mão acompanhá-lo. |
| **Direção IA** | Abra Identidade e proteção → Baixar referência em 4 vistas. Você recebe uma imagem do personagem por vários ângulos. |
| **Cena** | Exporte em Baixar fase, abra o HTML baixado e repita o percurso sem o editor. |
| **Treinar** | Dê um nome ao movimento. Em Parar, escolha No limite de gerações, digite 3 e clique em Iniciar treino. Veja as tentativas. O programa não deixa salvar um resultado instável. |

## Para quem quer dirigir por instruções

Com o Nimbo aplicado, abra **Direção IA → JSON**. Cole o comando abaixo e clique em **Validar e pré-visualizar**. Só a luva direita deve mudar de cor. Se decidir aplicar, pode desfazer. Para testar a proteção, acione **Proteger conjunto** e tente editar novamente: o programa deve recusar a mudança.

```json
{"op":"editar","alvo":"nimbo-mao-d","cor":"#abcdef"}
```

<details>
<summary><b>Como a aparência é verificada?</b> · ver captura de treino e comparação</summary>

[![Prévia do treinamento de Nimbo com os encaixes preservados](docs/telas/treino.png)](docs/telas/treino.png)

Para as 31 peças do Nimbo, o teste reproduz a mesma câmera e pose em **Cena**, **Jogar** e **HTML exportado**. Compara as matrizes e o hash dos recortes de 420 × 420 px. No treinamento, mede separadamente o desvio dos pivôs locais.

[Comparação numérica](relatorios/comparacao.json) · [Fluxos no Chromium](relatorios/navegador.json) · [Teste visual reproduzível](testes/visual.cjs)

</details>

## O que já passou pelos testes?

Na última rodada, os **38 testes automáticos de código** passaram. Também foram testados no Chromium o treinamento, o salto, as duas formas de trazer personagens, a trilha sonora e os arquivos exportados. A conclusão é específica desses exemplos.

Num teste com dez frases curtas, uma IA local de 0,6 bilhão de parâmetros acertou as cinco escolhas de apenas duas frases sem ajuda. Com o catálogo e a conferência das palavras explícitas pelo motor, acertou as dez. Isso não quer dizer que vá entender qualquer pedido. [Como repetimos os testes e onde o modelo errou](docs/VERIFICACAO.md).

## Por dentro do motor

| Caminho | Para que serve |
|---|---|
| [original.html](original.html) + [montar.py](montar.py) | Base preservada e montagem do editor offline. |
| [src/](src/) | Validação, rig, câmera, interface, jogo, equilíbrio e som. |
| [api/](api/) | Linha de comando, MCP local, exportação GLB e revisão de alterações. |
| [testes/](testes/) | Testes do núcleo, navegador, exportação e integração opcional com modelo local. |
| [docs/GUIA.md](docs/GUIA.md) | Instalação para desenvolvimento, comandos, limites e referências. |

**Limites:** frases simples usam um catálogo, não geração 3D irrestrita. A conexão com um modelo de linguagem (LLM) instalado no próprio computador é opcional. O editor não prioriza a resposta da IA acima de suas travas. Os resultados acima descrevem o Nimbo e os cenários testados, não todos os personagens possíveis.

> Para migrar, primeiro use **Projeto → Baixar projeto** na versão antiga. Abra o JSON na nova. Mantenha uma cópia do arquivo original.

