<div align="center">

# Estúdio de Movimento

**Crie um personagem, filme uma cena e jogue com ele.**

Versão 1.3 · Laboratório de física · Em português · Funciona no navegador

[Abrir o arquivo do editor](Estudio-Direcao-IA-v1.3.html) · [Baixar ZIP](https://github.com/Drakalith/estudio-de-movimento/archive/refs/heads/evolucao-fisica.zip) · [Guia técnico](docs/GUIA.md)

</div>

[![Prévia do guardião Nimbo na Direção IA, com os três planos, a câmera e o botão para aplicar](docs/telas/direcao.png)](docs/telas/direcao.png)

Imagine que você está dirigindo um pequeno filme. O robô acima se chama **Nimbo**. Você escolhe como ele se mexe e de onde a câmera olha. Se gostar da cena, pode entrar nela e controlar o mesmo personagem.

**Preciso programar?** Não. Para experimentar, bastam um computador e um navegador com gráficos 3D ativados, como Chrome ou Edge. Não precisa conectar uma inteligência artificial.

**Onde fica o que eu fiz?** Use **Projeto → Baixar projeto** para guardar uma cópia que pode editar depois. **Baixar filme HTML** cria uma sessão para assistir e **Baixar fase** cria outra para jogar.

## Experimente em um minuto

1. No alto desta página, clique em **Baixar ZIP**. No Windows, clique com o botão direito no arquivo baixado e escolha **Extrair tudo**. Entre na pasta extraída e dê dois cliques em **Estudio-Direcao-IA-v1.3.html**. Se o GitHub mostrar um monte de texto quando você clica no HTML, volte e baixe o ZIP.
2. Em **Direção IA**, abra **Exemplo: Nimbo e o portão**. Aperte ▶ para assistir. A câmera gira ao redor do Nimbo, chega perto e depois mostra o robô de lado. Clique em **Aplicar ao projeto** para usar esse exemplo.
3. Em **Cena → Jogar**, segure **D** ou **→**. Pegue a moeda amarela, pise no botão vermelho, passe pelo portão e chegue à saída. **Espaço** pula, **R** reinicia e **Esc** volta à cena.

| Desenhe o percurso | Teste a mesma cena |
|:---:|:---:|
| [![Cena com o personagem, a moeda, a porta e a saída na grade 3D](docs/telas/cena.png)](docs/telas/cena.png) | [![O guardião no teste jogável com os controles e o objetivo da fase](docs/telas/jogo.png)](docs/telas/jogo.png) |
| A moeda fica entre o Nimbo e o botão vermelho. | Ao pisar no botão, você vê o portão se abrir. |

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

