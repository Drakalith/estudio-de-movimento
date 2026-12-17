# Estúdio de Movimento

Um editor 3D local em português para dirigir um personagem sem redesenhá-lo a cada pedido. **Versão 1.7 experimental**: inclui as correções da 1.1, o equilíbrio da 1.2, o áudio da 1.3 e a [ponte entre personagens](PERSONAGENS.md).

[Comece aqui](../COMECE-AQUI.html) · [Oficina 3D](OFICINA.md) · [Metrô e forja](TRAVESSIA.md) · [Masmorra](MASMORRA.md)

## Abrir em menos de um minuto

1. Baixe o repositório (Code → Download ZIP), descompacte e abra **Estudio-Direcao-IA-v1.7.html** em um navegador com WebGL. Não precisa de servidor, conta, Python ou modelo para usar o editor.
2. Clique em **Direção IA** e veja o Nimbo na prévia. Examine as quatro vistas, rode os planos e aplique ao projeto. Comece em um projeto vazio. Se estiver usando outra versão, salve antes por **Projeto → Baixar projeto** e reabra o JSON pela seção Projeto.
3. Na **Cena**, clique em **Jogar**. Ande com WASD ou as setas e pule com espaço. A opção de conferir como na Cena permite ver o ator sem a pose de caminhada. O teste usa uma cópia.
4. No **Treinamento**, execute um ensaio. Alcançar o alvo não basta para salvar: ensaios instáveis são bloqueados. A aparência do personagem não é reconstruída por um modelo de linguagem.

## Teste de equilíbrio

Com o Nimbo da Direção IA aplicado, abra **Cena → Jogar → Equilíbrio** (atalho B). Clique em **Piso plano**, depois **Pé esquerdo** e **Pé direito**. A cada ensaio o impulso inicial é o mesmo; a peça entra sob o pé somente após a saída do chão. Use a câmera lenta e clique em **Retirar apoio** durante o voo. Mude a altura e tente **Degrau baixo**. Desative o retorno automático para manter o corpo caído, reative para permitir que se erga.

A fase e o HTML baixado usam o mesmo sistema. O controlador roda a 120 subpassos/s, usa apoios independentes derivados das solas, altura do terreno, massa aproximada e impulso angular. No plano as duas pernas apoiam; um desnível pequeno pode ser compensado. Com impacto alto e apoio suficiente de um lado só, o torque pode derrubar o corpo. Só começa a levantar com apoio e velocidade estáveis. O movimento de voltar usa controle proporcional-derivativo, não um clipe pré-gravado.

É um modelo dinâmico de **um corpo com rotação lateral e membros articulados por controle de pose**, não um ragdoll 3D com corpos independentes, fraturas, torções arbitrárias ou aprendizado neural. Colisores de cenário são prismas alinhados, em unidades do editor; peso, gravidade e amortecimento foram ajustados para o jogo, não medidos em uma pessoa. Precisa de personagem 3D não flutuante com raiz, dois pés e rig compatível. Outros objetos usam o fluxo anterior. O treino genético continua separado: a recuperação não é treinada. As caixas de teste são temporárias, não alteram a cena original.

### Referências de implementação

Código JS próprio, sem importar os motores. Foram estudados o alvo de postura e o apoio em [Jolt Ragdoll](https://github.com/jrouwe/JoltPhysics/blob/master/Jolt/Physics/Ragdoll/Ragdoll.cpp#L647-L720) e [CharacterVirtual](https://github.com/jrouwe/JoltPhysics/blob/master/Jolt/Physics/Character/CharacterVirtual.cpp#L1168-L1181) (MIT), a seleção de ossos no [Godot](https://github.com/godotengine/godot/blob/master/scene/3d/physics/physical_bone_simulator_3d.cpp#L302-L336) (MIT) e a adesão ao piso quando se está descendo no [Rapier](https://github.com/dimforge/rapier/blob/master/src/control/character_controller.rs#L457-L489) (Apache-2.0). São referências técnicas, não equivalência de recursos.

## O que o modelo controla

- O modo de frase é um vocabulário local com receitas para guardião, vaga-lume e farol; ele não é uma IA generativa. A conexão opcional usa o servidor local em 127.0.0.1, no formato /v1/chat/completions. Não cole senhas.
- O modo JSON atende modelos sem conexão direta: o modelo propõe a edição, o editor valida referências, juntas, tipos, travas e revisão, mostra a prévia e só então grava. Um lote é uma única operação de desfazer. O catálogo está disponível no painel e pela CLI.
- Outros objetos podem ser feitos com peças distintas, hierarquia, poses e planos. Há um exemplo em testes/espelho.cjs. O editor não cria qualquer malha a partir de uma descrição irrestrita.
- A exportação HTML é local. GLB é um caminho de saída por script para malhas rígidas e animações. Não inclui lógica de jogo, treino ou cortes de câmera da prévia.

## Desenvolvimento

O HTML de origem é preservado em original.html. O script montar.py aplica as mudanças de integração e inclui os módulos de src no editor. Ele também gera api/motor.cjs e api/geometria.cjs com o mesmo motor e triangulação do visor. Altere as fontes, não os gerados.

```sh
python3 montar.py
node --test testes/motor.cjs testes/api.cjs testes/encaixes.cjs testes/equilibrio.cjs testes/som.cjs testes/avatar.cjs
node api/estudio.cjs demo exemplo.json
node api/estudio.cjs contexto exemplo.json
node api/estudio.cjs catalogo
node api/estudio.cjs glb exemplo.json exemplo.glb
node api/estudio.cjs jogo exemplo.json exemplo.html
```

Use Python 3.10+ e Node 22+. No Windows pode usar `py -3` no lugar de python3. Os comandos de criação não sobrescrevem um arquivo existente. Para editar, execute `prever exemplo.json plano.json`, confira o resultado e use `aplicar exemplo.json plano.json TICKET` com o ticket emitido sobre a mesma revisão. Para reverter, use `desfazer exemplo.json BASE` com a revisão atual. Mantenha backup próprio.

**MCP local**: configure um cliente stdio com comando `node` e argumentos `/caminho/api/estudio.cjs`, `mcp`, `/caminho/exemplo.json`. Use caminhos absolutos. O padrão é só leitura. Acrescente `--gravar` somente se pretende autorizar a edição desse arquivo. Um ticket verifica a base, não substitui aprovação humana.

## O que foi verificado

Os relatórios em relatorios documentam o teste em Chromium e as comparações de um modelo de 31 peças em câmera equivalente. Na Cena, Jogar e HTML de jogo, o recorte do ator teve o mesmo hash em repouso. Também são comparados os pivôs durante o ensaio. É um teste do Nimbo, não prova para todo rig. O treino testa controladores simples em arena e não garante uma marcha natural. A integração da curva de aprendizagem, corpo mole, captura de movimento e paridade com grandes engines não são resultados deste protótipo.

Para repetir os testes visuais, instale Playwright e seu Chromium separadamente (`npm install --no-save playwright`, `npx playwright install chromium`). Execute `node testes/navegador.cjs` e `node testes/visual.cjs`. Rode `node testes/equilibrio-web.cjs` para os dois lados no editor e no jogo exportado. Para o áudio, rode `node testes/som-web.cjs` e veja [a mesa de som](SONORIZACAO.md). A variável CHROME aceita o caminho de um navegador compatível. LLAMA_SERVER e LLAMA_MODEL habilitam o teste opcional de llama.cpp com um modelo local. A validação GLB opcional requer o pacote gltf-validator e `node testes/validar-glb.cjs exemplo.glb`. Não são distribuídos aqui binários de terceiros nem pesos. Para os dois formatos de personagem, execute `node testes/avatar-web.cjs`. [Método e resultados](VERIFICACAO.md).

