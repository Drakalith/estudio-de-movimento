<div align="center">

# Estúdio de Movimento

**Crie um personagem, filme uma cena e jogue com ele.**

Versão 1.1 · Base estável · Em português · Funciona no navegador

[Abrir o arquivo do editor](Estudio-Direcao-IA-v1.1.html) · [Baixar ZIP](https://github.com/Drakalith/estudio-de-movimento/archive/refs/heads/main.zip) · [Guia técnico](docs/GUIA.md)

</div>

[![Prévia do guardião Nimbo na Direção IA, com os três planos, a câmera e o botão para aplicar](docs/telas/direcao.png)](docs/telas/direcao.png)

Imagine que você está dirigindo um pequeno filme. O robô acima se chama **Nimbo**. Você escolhe como ele se mexe e de onde a câmera olha. Se gostar da cena, pode entrar nela e controlar o mesmo personagem.

**Preciso programar?** Não. Para experimentar, bastam um computador e um navegador com gráficos 3D ativados, como Chrome ou Edge. Não precisa conectar uma inteligência artificial.

**Onde fica o que eu fiz?** Use **Projeto → Baixar projeto** para guardar uma cópia que pode editar depois. **Baixar filme HTML** cria uma sessão para assistir e **Baixar fase** cria outra para jogar.

## Experimente em um minuto

1. No alto desta página, clique em **Baixar ZIP**. No Windows, clique com o botão direito no arquivo baixado e escolha **Extrair tudo**. Entre na pasta extraída e dê dois cliques em **Estudio-Direcao-IA-v1.1.html**. Se o GitHub mostrar um monte de texto quando você clica no HTML, volte e baixe o ZIP.
2. Em **Direção IA**, abra **Exemplo: Nimbo e o portão**. Aperte ▶ para assistir. A câmera gira ao redor do Nimbo, chega perto e depois mostra o robô de lado. Clique em **Aplicar ao projeto** para usar esse exemplo.
3. Em **Cena → Jogar**, segure **D** ou **→**. Pegue a moeda amarela, pise no botão vermelho, passe pelo portão e chegue à saída. **Espaço** pula, **R** reinicia e **Esc** volta à cena.

| Desenhe o percurso | Teste a mesma cena |
|:---:|:---:|
| [![Cena com o personagem, a moeda, a porta e a saída na grade 3D](docs/telas/cena.png)](docs/telas/cena.png) | [![O guardião no teste jogável com os controles e o objetivo da fase](docs/telas/jogo.png)](docs/telas/jogo.png) |
| A moeda fica entre o Nimbo e o botão vermelho. | Ao pisar no botão, você vê o portão se abrir. |

## E se ele cair com um pé num bloco?

Esse teste está em uma **versão de experiências**, separada da versão estável. [Veja a demonstração de equilíbrio](https://github.com/Drakalith/estudio-de-movimento/tree/evolucao-fisica). Com o mesmo salto, o robô aterrissa em pé no chão plano, mas pode tombar se um pé bater primeiro no bloco alto.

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
| [src/](src/) | Validação, rig, câmera, interface, jogo. |
| [api/](api/) | Linha de comando, MCP local, exportação GLB e revisão de alterações. |
| [testes/](testes/) | Testes do núcleo, navegador, exportação e integração opcional com modelo local. |
| [docs/GUIA.md](docs/GUIA.md) | Instalação para desenvolvimento, comandos, limites e referências. |

**Limites:** frases simples usam um catálogo, não geração 3D irrestrita. A conexão com um modelo de linguagem (LLM) instalado no próprio computador é opcional. O editor não prioriza a resposta da IA acima de suas travas. Os resultados acima descrevem o Nimbo e os cenários testados, não todos os personagens possíveis.

> Para migrar, primeiro use **Projeto → Baixar projeto** na versão antiga. Abra o JSON na nova. Mantenha uma cópia do arquivo original.

