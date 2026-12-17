# Ponte da Bancada para o Estúdio

A Bancada de Personagens é um aplicativo diferente. Inspecionei o seu HTML como texto, sem rodar os scripts nem copiar dados incorporados. O retrato/poses imaginados nas referências não são uma malha reutilizável. O objetivo é separar comportamento do projeto e fazer cada ferramenta funcionar no Estúdio, verificando a versão e a licença das fontes antes de qualquer cópia.

| Na Bancada | Dados de entrada → resultado | No Estúdio 1.5 | Próxima verificação |
|---|---|---|---|
| Aparência e configurações | JSON de cores/proporções/roupa → personagem | Importação de escolhas em 1.4; constrói um novo modelo, não copia a malha | Preservar ID da peça e aparência após reabrir |
| Esqueleto e limites | Hierarquia, matrizes, restrições → pose | Juntas e um controlador de apoio, independentes dos meshes da Bancada | Uma malha contínua acompanha cotovelo e joelho entre poses |
| Camadas anatômicas | Malhas em coordenadas de repouso → pele, músculos, peças ósseas, vasos e órgãos | Camadas e nós existem no Estúdio; o atlas não foi portado | Renderizar várias camadas no mesmo rig e verificar encaixes |
| Roupa e elementos flexíveis | Contornos/âncoras/contato → forma da roupa, do cabelo e de adereços | Visual de roupa simples, sem implantar o solucionador da Bancada | Deformar um molde em vários ângulos e medir separação/contato |
| Plano de corte e segmentos | Plano e geometria atual → partes fechadas / recorte visual | Não portado; apagamento simples não é corte de malha | Cruzar três orientações em uma peça neutra e preservar a malha desligando o efeito |
| Partículas e manchas ficcionais | Emissor, continuidade e colisões → rastro visual de cena | Brasas e pistas de luz; sem efeito anatômico da Bancada | Efeitos artísticos desligáveis, sem confundir feedback de colisor com simulação clínica |
| Queda e recuperação | Apoio, centro de massa e comandos de juntas → reação sem trocar clipe inteiro | Teste de dois apoios e tombamento reduzido em 1.2, não ragdoll completo | Queda no piso da masmorra, mesmo controle antes/depois, tocha legível e sem recortes anormais |

A transição **estação → vagão → forja** usa a lente do Estúdio, mas não usa corpo/tecido de terceiros. O próximo recorte de masmorra deve provar primeiro a queda, o protagonismo da tocha e a ameaça dos esqueletos com boa leitura. Camadas, dano e recuperação devem ser compatíveis e configuráveis, não pré-requisito para a primeira interação.



**Marco 1.6:** o Viajante tem uma malha contínua autoral com costuras, pesos, perfil editável e pintura por região/face. As juntas do motor preservam o controle em Cena; os cordões usam âncoras, gravidade e um colisor reduzido. A [Oficina 3D](OFICINA.md) não substitui o atlas e não transfere fluidos, órgãos ou dano da Bancada.
