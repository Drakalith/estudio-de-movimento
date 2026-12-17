# A única tocha

[Cena jogável em primeira pessoa](../A-Unica-Tocha.html) · [Resultado da prova com dois pisos](../relatorios/masmorra.json)

[![O jogador segura a tocha e vê os dois vigias no corredor](telas/look-masmorra.png)](telas/look-masmorra.png)

É uma cena independente. O metrô e a forja não levam automaticamente à masmorra. Os vigias respondem à distância do jogador por regras; não há aprendizado ou combate implementado nesse trecho.

1. Abra **A-Unica-Tocha.html**. Escolha **Degrau sob um pé** e inicie a queda. Aguarde o corpo apoiar os pés. A câmera inclina com a resposta do controlador; o modo de movimento reduzido do sistema diminui o efeito.
2. Ande com **WASD** ou as setas. À direita, aproxime-se da parede da tocha e aperte **E**. A chama e a luz passam para a mão. Arraste para olhar ou use Q e F.
3. Volte ao centro, passe pelos arcos e corra em direção à luz azul. Se os vigias cercarem você, escolha **Recomeçar**.
4. Repita com **Piso plano**. A altura de queda é a mesma, mas a reação é outra.

| Tocha na mão | Saída |
|---|---|
| [![Chama, dedos e manga](telas/look-tocha.png)](telas/look-tocha.png) | [![Luz azul e soleira de saída](telas/look-saida.png)](telas/look-saida.png) |

## O que foi testado

A queda começa 172 cm acima do piso. No ensaio com um degrau de 33 cm sob o pé esquerdo, o controlador registrou uma queda por perda de apoio e uma recuperação. No plano, não houve nenhuma das duas. O teste no Chromium também atravessou o corredor, acionou a perseguição e chegou à saída após recolher a tocha. Não houve exceções nem requisições externas.

O teste usa um controlador simplificado de apoio, não um modelo clínico ou um corpo completo articulado por múltiplas massas. A mão e a tocha são geometria 3D em uma camada de primeiro plano; a luz ilumina o mundo. As caixas navegáveis são aproximações do cenário, não colisões exatas com cada pedra.

- [Dinâmica e passagem](../src/subterraneo.js)
- [Pedras, arcos e esqueletos articulados](../src/subterraneo-arte.js)
- [Interação e luz](../src/subterraneo-web.js)
- [Teste de contato](../testes/subterraneo.cjs) · [Percurso com teclado](../testes/subterraneo-web.cjs)
