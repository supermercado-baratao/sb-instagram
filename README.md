# SB Instagram

Ferramenta open source e sem fins lucrativos para supermercados criarem as artes de ofertas que publicam no Instagram. Você bipa ou digita o código do produto, informa o preço e o app monta o pôster pronto para postar, com a identidade visual do seu mercado.

O projeto nasceu no Supermercado Baratão e foi pensado para qualquer supermercado usar.

## Como funciona

- **Auto-hospedado:** cada mercado roda a própria instância a partir de uma imagem Docker. Não existe serviço central: os dados do seu mercado ficam só na sua instância.
- **Dados locais:** produtos, ofertas e configurações ficam num banco SQLite, e as fotos enviadas pelo mercado e as ofertas geradas ficam no mesmo volume de dados do container.
- **Marca configurável:** logo, cores, slogan e @ do Instagram são definidos no próprio app.
- **Produtos por código:** cada produto é encontrado pelo código de barras (EAN) ou, quando não tem um (carnes, hortifrúti, padaria), pelo código interno do mercado. Um produto pode ter vários códigos, como as fragrâncias de um sabonete anunciadas com uma só foto, e um código pode estar em mais de um produto (a fragrância sozinha e o grupo), contanto que dois produtos não tenham os mesmos códigos. Bipar um produto já usado preenche descrição, marca, unidade e foto automaticamente. A marca é um campo à parte e opcional: o pôster mostra a descrição e a marca juntas ("Café Pilão"), e um produto vendido sem marca (presunto, farinha) fica só com a descrição. O código é lido por leitor USB ou digitado, e o botão **Cadastrar produto** fica em **Produtos** e em cada espaço de produto da oferta.
- **Preço pelo sistema da loja (opcional):** com o endereço da API de produtos do sistema de gestão em **Configurações** → **Sistema da loja**, o preço do dia entra sozinho ao colocar o produto na arte, **Atualizar preços** busca de novo todos os preços da oferta e **Conferir oferta** aponta preço diferente do caixa, produto inativo e código não encontrado antes de publicar. O resto do cadastro continua à mão.
- **Temas de Black Friday e Natal:** a oferta pode sair com cores e enfeites de Black Friday ou de Natal em todas as artes, sem perder o modelo de cores de cada arte.
- **Avisos de funcionamento:** a tela **Avisos** monta uma arte com os horários da loja em feriados e datas especiais, no feed ou nos Stories, com as cores da loja ou um tema de data (Feriado, Ano Novo, Carnaval, Páscoa, São João e Natal), que já traz o título e as próximas datas. O mesmo aviso também faz uma **mensagem** para os clientes, sem horários (um Feliz Natal, por exemplo), com um texto pronto por tema. O último aviso fica salvo e volta na próxima vez que a tela é aberta.
- **Placas de preço:** a tela **Placas** monta a lista de placas para a gôndola, bipando os produtos: o preço vem da oferta atual, do sistema da loja ou é digitado. Cada placa tem o estilo comum ou de promoção, um dos tamanhos da loja (de início, paisagem com 1 ou 4 por folha, faixa de 28 x 5 cm e retrato com 1 ou 2 por folha, que a loja muda em **Configurações** → **Placas**, dividindo a folha ou dando as medidas da placa, junto com as cores de cada modelo) e o número de cópias, e **Imprimir placas** abre um PDF com as folhas A4 prontas para imprimir e recortar. Cada pessoa pode ter um perfil, em **Configurações** → **Perfil**, com as fontes da loja que prefere (enviadas em **Configurações** → **Fontes**), e cada placa sai com as fontes de quem a fez.
- **Catálogo comunitário:** o repositório mantém um catálogo aberto a contribuições, com fotos e dados de produtos por EAN (`catalog/ean/`) e uma pasta de fotos de produtos sem EAN, nomeadas pela descrição (`catalog/no-ean/`, ex.: `picanha-bovina.png`). Como o código interno muda de mercado para mercado, cada mercado associa uma dessas fotos ao próprio código. Para contribuir com produtos, veja o [`CONTRIBUTING.md`](./CONTRIBUTING.md).

Ainda não fazem parte da primeira versão: login, leitura do código pela câmera, publicação direta no Instagram, agendamento de posts, legendas geradas por IA e editor visual de artes.

## Começando

### Instalando no mercado

Os guias passo a passo, para quem não é desenvolvedor, ficam na pasta [`guias/`](./guias/):

- [Instalação](./guias/instalacao.md): instalar o Docker, subir o app e abri-lo nas outras máquinas da rede.
- [Como usar o app](./guias/uso.md): o trabalho da semana, dos produtos à oferta gerada e à locução, com capturas de tela.
- [Atualização](./guias/atualizacao.md): instalar uma versão nova sem perder os dados.
- [Backup e restauração](./guias/backup.md): guardar e recuperar uma cópia dos dados do mercado.

### Rodando com Docker

Com o [Docker](https://docs.docker.com/get-docker/) instalado, na pasta do `compose.yaml`:

```bash
docker compose up -d
```

Abra [http://localhost:3000](http://localhost:3000) no navegador. Para parar, use `docker compose down`.

O `compose.yaml` usa a imagem publicada em `ghcr.io/supermercado-baratao/sb-instagram`, para `linux/amd64` e `linux/arm64`. Para montar a imagem a partir do código, na raiz do repositório, use o compose de desenvolvimento:

```bash
docker compose -f compose.dev.yaml up -d --build
```

Os dados da instância (banco, fotos e fontes enviadas) ficam no volume nomeado `data`, montado em `/data` dentro do container. Eles continuam lá depois de `docker compose down` ou de atualizar a imagem; só são apagados com `docker compose down --volumes`. O diretório de dados é definido pela variável de ambiente `DATA_DIR`.

### Desenvolvimento

Instale as dependências, o Chromium (usado para gerar o PNG do pôster e pelos testes E2E) e inicie o servidor de desenvolvimento (versão do Node no `.nvmrc`, gerenciador de pacotes: pnpm):

```bash
pnpm install
pnpm exec playwright install chromium
pnpm dev
```

Abra [http://localhost:3000](http://localhost:3000) no navegador. Fora do Docker, os dados ficam em `data/` na raiz do projeto (ignorada pelo git), a menos que `DATA_DIR` aponte para outro lugar.

No primeiro acesso, o app pede a marca do mercado (nome, logo, slogan, @ do Instagram e as cores dos modelos) antes de liberar as ofertas e os produtos. Quem já tem um backup (de outro computador ou o [de exemplo](#dados-de-exemplo)) pode restaurá-lo ali mesmo, em **Já tem um backup?** (versão `1.1.1` ou mais nova), e a marca vem dele. Para mudar depois, use **Configurações** → **Marca** (`/configuracoes`).

### Dados de exemplo

Para ver o app em uso sem cadastrar tudo do zero, restaure o backup de exemplo, com a marca, os produtos com fotos, a oferta, a locução e uma oferta gerada do Supermercado Baratão:

1. Baixe o [`backup-exemplo.zip`](https://github.com/supermercado-baratao/sb-instagram/releases/download/v1.1.0/backup-exemplo.zip) (cerca de 64 MB), anexado à release `v1.1.0`.
2. Numa instalação nova, restaure o arquivo em **Já tem um backup?**, abaixo do formulário da marca no primeiro acesso, sem configurar a marca (versão `1.1.1` ou mais nova; na `1.1.0`, configure qualquer marca e restaure em Configurações). Numa instalação já configurada, use **Configurações** → **Backup** (`/configuracoes/backup`). A restauração substitui todos os dados da instância.

O exemplo precisa da versão `1.1.0` ou mais nova do app: uma versão mais antiga recusa o backup.

### Usando uma imagem sem EAN

Os produtos sem código de barras (carnes, hortifrúti, padaria) são identificados pelo código interno do seu mercado, o mesmo usado no caixa ou na balança. O catálogo não conhece esse código, então a foto é associada a ele no seu mercado:

1. Escolha a imagem em [`catalog/no-ean/`](./catalog/no-ean/), pelo nome da descrição do produto (ex.: `picanha-bovina.png`).
2. Em **Produtos** (`/produtos`), clique em **Cadastrar produto** (ou bipe o código interno no campo **Buscar produto** e clique em **Cadastrar produto com o código**) e escolha essa imagem em "Ou escolha uma imagem do catálogo". O app copia a imagem para o diretório de dados da instância.

## Scripts

| Script                                      | O que faz                                                   |
| ------------------------------------------- | ----------------------------------------------------------- |
| `pnpm dev`                                  | Inicia o servidor de desenvolvimento                        |
| `pnpm build`                                | Gera o build de produção                                    |
| `pnpm start`                                | Serve o build de produção                                   |
| `pnpm type-check`                           | Gera os tipos das rotas e checa os tipos com `tsc --noEmit` |
| `pnpm eslint:check` / `pnpm eslint:fix`     | Analisa (e corrige) o código com o ESLint                   |
| `pnpm prettier:check` / `pnpm prettier:fix` | Confere (e reescreve) a formatação                          |
| `pnpm test` / `pnpm test:watch`             | Roda os testes unitários (Vitest)                           |
| `pnpm test:e2e` / `pnpm test:e2e:ui`        | Roda os testes end-to-end (Playwright)                      |
| `pnpm catalog:check`                        | Valida os arquivos do catálogo comunitário                  |
| `pnpm catalog:optimize`                     | Redimensiona e comprime as imagens do catálogo              |
| `pnpm db:generate`                          | Gera uma migration a partir do schema do banco              |
| `pnpm db:studio`                            | Abre o Drizzle Studio no banco local                        |
| `pnpm shadcn:add <name>`                    | Adiciona um componente do shadcn/ui                         |

## Como contribuir

O planejamento e as tarefas ficam nas [issues](https://github.com/supermercado-baratao/sb-instagram/issues), organizadas por milestone. O fluxo completo, do planejamento ao merge, está em [`docs/development-workflow.md`](./docs/development-workflow.md), e as convenções detalhadas estão no [`AGENTS.md`](./AGENTS.md).

## Convenções do projeto

Abaixo estão os destaques das convenções.

### Idioma

- **Português:** este README, o `CONTRIBUTING.md`, os guias para os mercados em `guias/`, as issues (título e corpo), o template de issue e todos os textos exibidos no app.
- O [guia de uso](./guias/uso.md) cita os botões e campos do app e mostra capturas de tela e GIFs (`guias/imagens/uso/`): uma mudança numa tela ou num texto que ele mostra atualiza o guia e a imagem.
- **Inglês:** código (nomes e comentários), mensagens de commit, nomes de branch, pull requests (título e corpo), `AGENTS.md`, `docs/` e o workflow de IA em `.claude/`.

### Ferramentas

- **Gerenciador de pacotes:** apenas pnpm. As versões em `dependencies` e `devDependencies` são fixadas exatas (instale com `pnpm add -E <pkg>`).
- **Node:** versão fixada no `.nvmrc` (`lts/krypton`) e, para ambientes que ignoram o `.nvmrc`, no `engines.node` (`24.x`) do `package.json`.
- **React Compiler:** ativado com `reactCompiler: true` no `next.config.ts`.
- **Alias de caminho:** `@/*` aponta para `src/*`.

### Banco de dados

- SQLite com **Drizzle ORM** 1.0 (linha `1.0.0-rc`, a mesma da documentação atual do Drizzle) e o driver `better-sqlite3`. O banco é o arquivo `database.sqlite` no diretório de dados.
- O cliente, o schema e as migrations ficam em `src/infra/database`. As migrations pendentes são aplicadas automaticamente quando a aplicação inicia, no `pnpm dev` e no container.
- Os produtos da instância ficam na tabela `products`, identificados por um id (UUID), e os códigos deles (EAN ou código interno) na tabela `product_codes`, sem código principal. A busca por código procura primeiro na instância e, para um EAN, no catálogo comunitário, que encontra o produto pelo EAN do nome do arquivo ou por um dos EANs do campo `codes`; ao ser usado, o produto do catálogo é salvo na instância com todos os EANs e uma cópia da foto em `photos/`, no diretório de dados.
- Um produto pode ter vários códigos, na seção "Códigos" do formulário, para as variações vendidas com a mesma foto (as fragrâncias de um sabonete, por exemplo). Um código pode estar em vários produtos, para anunciar uma fragrância sozinha sem mexer no grupo (e na oferta, se já o usar), mas dois produtos não podem ter o mesmo conjunto de códigos: o app recusa e diz qual produto já tem esses códigos. Quando o código bipado está em mais de um produto, em `/produtos` ou no editor da oferta, o app pergunta qual usar, com o produto sozinho antes dos grupos.
- Em `/produtos`, um só campo, **Buscar produto**, serve para bipar e para pesquisar. Ao apertar Enter (o que o leitor faz depois do código), um código cadastrado abre o produto numa janela, e um EAN novo abre o cadastro, já preenchido quando está no catálogo comunitário. Ao salvar, o cursor volta para **Buscar produto**, pronto para o próximo código. Uma descrição (qualquer texto com espaço ou letra), ou um código interno que nenhum produto tem, filtra a lista; com a lista vazia, aparece **Cadastrar produto com o código**.
- Abaixo do campo fica uma lista só, com os produtos da loja e os do catálogo comunitário que a loja ainda não cadastrou, em ordem de descrição e com uma etiqueta da origem ("Da loja" ou "Catálogo"). A pesquisa vale para os dois e procura cada palavra na descrição, na unidade ou nos códigos ("sabonete albany", "papel 12/30m"), e o filtro **Todos / Da loja / Catálogo / Enviar ao catálogo** mostra uma origem só, ou só os produtos da loja que ainda precisam ir para o catálogo, os que têm pendência e os prontos que ainda não foram exportados (`?q=`, `?origem=` e `?pagina=` na URL, com 50 produtos por página). Cada produto da loja mostra a situação dele no catálogo: "No catálogo", "Pronto para o catálogo", "Exportado para o catálogo" ou o que falta para entrar. Clicar num produto da loja abre uma janela para alterar; clicar num produto do catálogo abre o cadastro já preenchido. Ao fechar a janela, o cursor volta ao produto clicado. A lixeira de cada produto da loja exclui o produto e a foto dele, depois de confirmar; um produto que está na oferta atual não pode ser excluído, e o app avisa.
- Para juntar produtos cadastrados separados por engano (duas fragrâncias, por exemplo), marque-os na lista de `/produtos` (a seleção continua ao pesquisar ou mudar de página) e clique em **Mesclar**. Você escolhe o produto que fica, com descrição, marca, unidade e foto dele, e o app mostra os códigos que passam para ele e se a oferta muda antes de confirmar. Os outros produtos são excluídos com as fotos, e a oferta que os usava passa a usar o produto que fica (se ele aparecer duas vezes na mesma página, fica só a primeira posição). Para anunciar só algumas fragrâncias, cadastre um produto individual ou um grupo menor em vez de separar o grupo.
- Em **Cadastrar produto**, o app procura o código assim que o campo é deixado (ou com o Enter do leitor). Se o código já está cadastrado, um aviso logo abaixo dele oferece **Abrir produto cadastrado** (em `/produtos`) ou **Usar produto cadastrado** (no espaço da oferta), em vez de cadastrar outro produto.
- Ao cadastrar um código novo, **Adicionar a um produto existente** procura o produto pela descrição ou pela marca e acrescenta o código a ele, para uma variação nova de um produto que já está cadastrado.
- A marca fica na tabela `brand` (uma única linha) e os modelos na tabela `templates`, editados em **Configurações** → **Marca** (`/configuracoes`). Enquanto a marca não foi salva, as páginas que a usam levam ao primeiro acesso em `/`. O logo é salvo como `logo.png` no diretório de dados (no máximo 600 px, mantendo a proporção e a transparência) e servido em `/marca/logo`. Uma página de oferta cujo modelo foi removido passa a usar o primeiro modelo da lista. O primeiro acesso começa com um único modelo, **Padrão**, em cores genéricas: cada mercado coloca as cores da própria marca, escolhendo no seletor, digitando o código hex (ex.: `#1c398e`) ou com **Usar cores do logo**, que lê as cores do logo no navegador. O resto da arte deriva das duas cores, e em **Cores de cada parte** cada parte da oferta e do aviso (fundo, destaque, logo, cartão, faixa do nome, etiqueta de preço e os textos deles) pode ter a sua cor, guardada só quando muda (coluna `partColors` de `templates`), com um aviso para texto com pouco contraste.
- Cada produto tem um **Texto da locução** opcional, que diz como ele é falado na locução, com números e medidas por extenso ("biscoito kreme cráquer vitarella, novecentos eme éli"). O botão **Sugerir** monta o texto a partir da descrição, da marca e da unidade, separadas por vírgulas para a voz fazer uma pausa, em minúsculas, porque a voz pode ler maiúsculas como ênfase ou soletrar como sigla (uma descrição sem letras nem números, como `-`, fica de fora), e a locução usa essa sugestão quando o campo fica vazio. A sugestão passa pelo **Dicionário de pronúncia** (**Locução**, `/comercial`, tabela `pronunciations`), que troca termos que a voz lê errado pela grafia falada ("Veludo" → "Velude"), sem diferenciar maiúsculas e só em palavras inteiras. O dicionário é aplicado depois dos números por extenso, então também muda como uma unidade soa ("mililitros" → "eme éli"). O texto do dicionário mantém as maiúsculas, então uma sigla que deve ser soletrada vai para lá ("uht" → "u agá tê"). Os blocos de texto do roteiro e o texto da locução escrito pela loja ficam como foram escritos; os textos da locução salvos antes dessa mudança passaram para minúsculas. Um app novo começa com três termos de exemplo ("Cream cracker" → "kreme cráquer", "mililitros" → "eme éli" e "kg" → "o quilo", para a unidade sem número, como nas carnes; "1kg" continua "um quilo"), que podem ser alterados ou apagados; depois de salvar a Locução, vale só o que a loja deixou.
- A **Marca** do produto é um campo à parte, opcional. As artes, as listas e a locução juntam a descrição e a marca, sem repetir uma marca que a descrição já tenha; nesse caso, o formulário oferece **Tirar da descrição**. A placa mostra a marca separada.
- Cada produto tem também um **Texto da placa**, para a placa de preço: **Descrição na placa** e **Unidade na placa**. A descrição e a unidade da placa começam iguais às do produto e as acompanham até serem mudadas, já que a placa costuma pedir outro texto (a oferta usa "4/30m", a placa "4 rolos de 30m"). A placa comum mostra a marca na linha de baixo, e a de promoção ao lado da descrição.
- A instância tem uma única oferta atual, nas tabelas `offers` (uma única linha), `offer_pages` e `offer_page_items`: a oferta guarda a validade e o destaque; cada arte guarda o modelo e o layout; e cada produto da arte guarda a posição, o id do produto e o preço.
- O menu do topo segue o trabalho da semana: **Ofertas**, com as abas **Atual** (`/`) e **Geradas** (`/historico`), **Placas** (`/placas`), **Locução** (`/comercial`, o comercial em áudio), **Avisos** (`/avisos`) e **Produtos** (`/produtos`). À direita, **Configurações** reúne a **Marca** (`/configuracoes`), o **Perfil** (`/configuracoes/perfil`), as **Fontes** (`/configuracoes/fontes`), as **Placas** (`/configuracoes/placas`), a **Locução** (`/configuracoes/locucao`), o **Sistema da loja** (`/configuracoes/sistema-da-loja`) e o **Backup** (`/configuracoes/backup`), usados com menos frequência. Sair de uma página ou trocar de aba com alterações não salvas pede confirmação. Os endereços antigos (`/ofertas`, `/geracoes`, `/configuracoes/comercial` e as abas `/?aba=marca`, `/?aba=comercial` e `/?aba=backup`) levam à página certa.
- O editor da oferta fica em **Ofertas** → **Atual** (`/`): os textos valem para todas as artes, e cada arte tem modelo, quantidade de produtos (12, 9, 6, 4 ou 3) e os produtos, colocados pelo código (com o leitor ou digitando e apertando Enter) com o preço. Ao digitar no espaço do produto, o app sugere produtos já cadastrados no mercado por descrição, unidade ou código, sem diferenciar maiúsculas e acentos; escolher uma sugestão coloca o produto na arte. Um código que ainda não foi cadastrado pode ser cadastrado ali mesmo, em **Cadastrar produto**, e o produto entra direto na arte. Um produto já colocado muda de lugar na arte pela alça dele, arrastando até outro bloco ou com as setas do teclado, e os dois trocam de lugar; **Antes** e **Depois**, no menu **Mover**, fazem o mesmo com o vizinho. Ao escolher menos produtos, os produtos que sobram continuam na tela, em **Fora da arte**, com aparência apagada: eles não aparecem no pôster, mas podem voltar para a arte, arrastando. Os espaços vazios além da quantidade escolhida não aparecem, então uma arte em branco mostra só os espaços dela. O menu **Mover** também leva o produto, com o preço, para o primeiro espaço vazio de outra arte, sem sair da arte atual; se a arte estiver cheia, o app pergunta se quer criar uma arte nova ou trocar por um produto dela. No mesmo menu, **Copiar para** coloca o produto também em outra arte ou numa arte nova, sem tirar ele daqui; uma arte cheia não recebe cópia. O preço é do produto na oferta inteira: um produto que aparece em mais de uma arte tem o mesmo preço em todas, então alterar o preço em uma arte muda nas outras, e colocar em outra arte um produto que já está na oferta traz o preço dele (o campo de preço avisa em quais outras artes o produto está). O mesmo produto não entra duas vezes na arte, e um produto que só tem um código em comum com outro da arte (uma fragrância e o grupo que a inclui) entra com um aviso. O lápis de um produto já colocado abre os dados dele para corrigir (descrição, unidade, códigos e foto); a alteração é salva na hora e vale para toda a oferta, mas não muda as ofertas geradas. A pré-visualização do pôster fica ao lado, do tamanho da altura da tela, e **Ver em tela cheia** mostra o pôster no maior tamanho que cabe na tela, com botões para passar pelas artes. Nas duas, o seletor **Feed (4:5)** / **Stories (9:16)** mostra a arte em cada formato; ele não fica salvo, porque **Gerar oferta** cria os dois. As alterações só valem depois de clicar em "Salvar".
- **Configurações** → **Sistema da loja** (`/configuracoes/sistema-da-loja`, tabela `store_system`, uma única linha) guarda o endereço e a chave, opcional, de uma API de produtos do sistema de gestão da loja, com **Testar conexão**, que chama `GET <url>/health`. Salvar o endereço em branco desliga a consulta: **Atualizar preços** e **Conferir oferta** continuam na oferta e, ao clicar, dizem o que falta configurar. Quem marca **Não uso um sistema com API de produtos** deixa de ver os dois. A chave fica só no servidor: a tela mostra apenas que existe uma, e deixar o campo em branco a mantém. Do sistema, o app usa só o preço do dia (`priceInCents`). Ao colocar na arte um produto sem preço na oferta, o preço chega logo depois, sem atrasar o bipe, e nunca troca um preço já digitado; **Atualizar preços**, no topo do editor, troca o preço de todos os produtos da oferta que o sistema encontrar, mesmo os digitados, e só vale depois de "Salvar". **Conferir oferta** envia os produtos com preço que as artes mostram, cada um uma vez, e mostra em cada espaço o resultado (preço confere, preço diferente no caixa, outro preço amanhã, abaixo do custo, inativo, sem cadastro na loja ou código não encontrado, com os códigos parecidos e **Trocar código**) e um resumo no topo. A conferência só informa: não fica salva, não bloqueia "Gerar oferta" e some de um espaço quando o produto ou o preço dele muda. Com o sistema fora do ar, os preços continuam digitados à mão. O contrato, genérico para qualquer sistema (a [vr-api](https://github.com/supermercado-baratao/vr-api) o implementa para o VR Software), usa `Authorization: Bearer <chave>` e dinheiro em centavos:

  - `GET <url>/products/codes/<código>` responde `404` ou `{ matchedBy, matchedCode, product: { id, description, shortDescription, unit, codes, store: { active, priceInCents, nextDayPriceInCents, costInCents } | null } }`, com `null` onde o sistema não tem o valor.
  - `POST <url>/offers/validate` recebe `{ items: [{ description, codes, priceInCents }] }` e responde, na mesma ordem, `{ items: [{ status, results: [{ code, status, match, suggestions: [{ code, product }] }] }] }`. `match` tem o formato da resposta acima, ou é `null`, e o status do item é o pior dos seus códigos: `not_found`, `not_in_store`, `inactive`, `price_mismatch`, `next_day_price_differs`, `below_cost` ou `ok`.

  O app só envia os códigos dos produtos, com a descrição e o preço da oferta na conferência, e só para o sistema da própria loja.

- Todo formulário avisa antes de perder alterações não salvas: ao sair por um link, ao fechar ou recarregar a aba e, numa janela (como a de produto ou a de locução), ao fechar com Esc, "X", "Cancelar" ou clicando fora. O aviso pergunta "Sair sem salvar?", com as opções de continuar editando ou sair sem salvar.
- Para começar a oferta da semana seguinte, edite a própria oferta atual. **Limpar preços de todas as artes** mantém os produtos nas artes e apaga os preços e a validade; **Limpar produtos de todas as artes** tira os produtos, os preços e a validade, e mantém as artes, os modelos e o destaque. Para esvaziar só uma arte, use **Limpar produtos da arte** nela: saem os produtos e os preços dessa arte, e as outras artes, a validade e o destaque continuam. Todos pedem confirmação, dizendo quais artes e quantos produtos são atingidos, só valem depois de "Salvar" e não mudam as ofertas geradas. Os dois primeiros ficam no menu **Mais ações**, no topo.
- Salvou uma alteração por engano, como uma limpeza? **Voltar à versão anterior**, em **Mais ações**, volta a oferta como estava antes do último "Salvar" que a mudou, com as artes, os produtos, os preços, a validade e o destaque. A confirmação diz quando essa versão foi substituída e quantas artes e produtos voltam. A oferta atual fica guardada no lugar dela (tabela `offer_backup`), então voltar de novo desfaz a volta. Só a última versão fica guardada, os produtos excluídos depois ficam de fora (o app avisa quantos) e a opção fica desabilitada enquanto houver alterações não salvas.
- **Gerar oferta** (**Salvar e gerar**, quando há alterações não salvas) guarda uma cópia da oferta salva: as artes, o PDF de impressão, o roteiro da locução, a lista de produtos e o JSON dos dados, exatamente como estavam naquele momento. Uma linha abaixo do botão lista o que ele cria. Mudar depois a oferta, um produto, uma foto ou a marca não altera as ofertas geradas, então o que foi publicado continua disponível para baixar. Elas ficam em **Ofertas** → **Geradas** (`/historico`), da oferta mais recente para a mais antiga, cada uma com o número ("Oferta 12"), a validade e a prévia das artes, e cada uma pode ser excluída. No código e nos dados, cada oferta gerada é uma geração (`generations`), e os arquivos ficam no diretório de dados, em `generations/<id>/`. Os endereços antigos em `/geracoes` levam a `/historico`.
- Em **Geradas**, as miniaturas de cada oferta abrem as artes, e as outras ações (baixar, imprimir, locução, copiar e excluir) ficam no menu **Ações** da oferta.
- "Baixar tudo (ZIP)" baixa a oferta inteira num `.zip` (`oferta-<n>-completa.zip`): as artes, o PDF, o JSON dos dados, o roteiro, a lista de produtos e o `geracao.json` com os dados da geração. "Importar oferta gerada", no topo de **Geradas**, recebe esse arquivo, mostra o número, a data, as artes e a validade e, depois da confirmação, acrescenta a oferta com o próximo número da instância e a data original, sem mudar as outras. Um arquivo de uma versão mais nova do app é recusado. Veja o [guia de backup](./guias/backup.md#levando-só-uma-oferta-gerada).
- Em cada oferta gerada, "Copiar para a oferta atual" traz de volta as artes escolhidas para o fim da oferta atual, já salva, sem apagar as artes que estão lá. Serve, por exemplo, para repetir a arte do açougue de uma semana anterior. A validade e o destaque continuam os da oferta atual, um produto que já está na oferta mantém o preço de lá e um produto que não existe mais deixa o espaço vazio. A oferta gerada não muda, e "Voltar à versão anterior", na Oferta, desfaz a cópia.
- Cada arte é gerada em dois formatos: para o feed do Instagram (4:5, 1080 x 1350) e para os Stories (9:16, 1080 x 1920). No Stories, a arte é a mesma, com o conteúdo fora do topo e do pé, que o Instagram cobre com o perfil e o campo de resposta. Em cada oferta gerada, "Baixar artes (feed)" baixa um arquivo ZIP (`oferta-<n>-artes.zip`) com uma imagem por arte (`pagina-1.png`, `pagina-2.png`...), na ordem da oferta, e "Baixar artes (Stories)" baixa as mesmas artes nos Stories (`oferta-<n>-artes-stories.zip`, com `pagina-1-stories.png`...). Uma oferta gerada antes das artes nos Stories tem só o feed. O PDF de impressão é só do feed.
- "Imprimir artes" abre em uma nova aba um PDF com cada arte da oferta em uma folha A4, pronto para imprimir pelo navegador.
- "Baixar dados (JSON)" baixa `oferta-<n>-dados.json` com a validade e o destaque da oferta e, para cada arte em ordem, os produtos que o pôster mostra (descrição, unidade, códigos e preço como texto, `"7,89"`), no formato `version: 3`.
- "Roteiro da locução" e "Lista de produtos" mostram o texto da locução da oferta gerada, com botões para copiar e baixar em `.md`. O roteiro é montado em **Locução** por rodadas: cada arte da oferta com produtos, na ordem das artes, vira uma rodada com a **Abertura**, os produtos da arte, uma linha por produto no formato `- Feijão carioca, por apenas: sete e oitenta e nove`, e um fechamento. Os textos entram como escritos, com as marcações de tom que a voz espera (`[animado]`). Os **Fechamentos** têm nome e texto, e a **Ordem dos fechamentos** diz qual entra em cada rodada: o **Fim** entra sempre (numa oferta de uma arte só, entra o último), o **Começo** entra nas rodadas que sobram e o **Meio** se repete no resto. Assim, com Começo "Longo", Meio "Curto" e Fim "Longo" e "Final", uma oferta de 4 artes fica Longo, Curto, Longo e Final, e uma de 1 arte só Final, sem mexer na locução. Uma tabela mostra como fica de 1 a 6 rodadas. As palavras antes de cada preço são usadas em ciclo, recomeçando em cada rodada. A lista numera todos os produtos em sequência, com o preço em número (`1. Feijão carioca: R$ 7,89`). A **Pré-visualização**, ao lado do formulário (abaixo dele no celular), mostra o roteiro e a lista de produtos enquanto a abertura, os fechamentos, os marcadores e o dicionário são editados, antes de salvar. Ela usa a oferta salva, então alterações não salvas na Oferta não aparecem. Cada produto do roteiro tem o botão **Editar locução**, que muda o **Texto da locução** do produto ali mesmo e o salva na hora no cadastro do produto, sem depender do **Salvar** da página. Um produto que aparece em mais de uma arte entra só na primeira, enquanto **Falar uma vez só os produtos repetidos** estiver marcado (o padrão). O botão de copiar acompanha a aba aberta (**Copiar roteiro** ou **Copiar lista**) e copia o texto como está na pré-visualização, com as alterações ainda não salvas da página. Um modelo salvo antes das rodadas, em blocos, é convertido ao abrir **Locução**. Ofertas geradas antes do roteiro não o têm.
- A locução pode ser gravada pela [ElevenLabs](https://elevenlabs.io), com a conta da loja. Em **Configurações** → **Locução** (`/configuracoes/locucao`, tabela `voice_service`, uma única linha) ficam a chave da API, que nunca volta ao navegador, e a voz e o modelo padrão (`eleven_v3`); cada pessoa pode escolher outros no próprio perfil. Com a chave salva, o **Roteiro da locução** de cada oferta gerada (menu **Ações**) gera, abaixo do texto de cada arte, um MP3 por arte (abertura, produtos e fechamento), toca cada um, gera de novo só o escolhido e baixa todos em ZIP (`oferta-<n>-locucao.zip`). O texto de cada arte pode ser corrigido antes de gerar o áudio, só naquela oferta gerada (coluna `scriptEdits` de `generations`), e **Restaurar original** traz de volta o texto gerado; o roteiro copiado, o `roteiro.md` e o "Baixar tudo (ZIP)" levam o texto corrigido. Antes de cada envio, o app mostra quantos caracteres vão ser cobrados e confere o limite do modelo. É a única função que envia dados para fora da instância: o texto do roteiro, e só quando alguém gera um áudio. Sem chave, nada é enviado, e a janela diz o que falta, com o link para a configuração. A página **Locução** tem um atalho para o áudio da última oferta gerada. Os arquivos ficam em `generations/<id>/` e entram no backup, mas não em "Baixar tudo (ZIP)". Uma oferta gerada antes dessa função tem o roteiro inteiro num áudio só. Com todos os áudios gerados, **Montar comercial** monta o comercial completo em MP3 (`oferta-<n>-comercial.mp3`), como era feito à mão no Audacity: a trilha de fundo toca inteira, a voz entra no **Início da voz** da trilha, as artes vêm com intervalos iguais e o fim fica com 20 segundos só de música; a música fica em -10 dB sob a voz e em +2 dB sozinha. As trilhas são enviadas em **Configurações** → **Locução** (MP3, WAV, OGG, M4A ou FLAC, em `tracks/` no diretório de dados e na tabela `background_tracks`), e com mais de uma o app usa a mais curta em que a locução cabe. A montagem usa o `ffmpeg`, que vem na imagem Docker; para rodar o app ou os testes fora dela, instale o `ffmpeg` no sistema. Como o app não tem login, crie uma chave com limite de créditos e só com as permissões de converter texto em fala e de ler vozes e modelos.
- Em **Placas** (`/placas`, tabela `price_signs`, uma única linha com a lista em JSON), bipar ou digitar um código acrescenta uma placa à lista, uma em cada tamanho marcado em **Próximas placas**, com o estilo e o modelo de cores escolhidos ali, então a mesma lista mistura tipos, tamanhos e modelos. O preço vem da oferta atual, se o produto estiver nela; senão do sistema da loja, se estiver ligado; senão é digitado. Um produto tem o mesmo preço em todas as placas dele. O texto vem do **Texto da placa** do produto, e as cores, do modelo da marca escolhido em cada placa, com as mudanças feitas para ele em **Configurações** → **Placas**. Cada placa guarda o produto pelo id, então corrigir o produto corrige a placa, e a placa de um produto excluído sai da lista. **Imprimir placas** (**Salvar e imprimir**, quando há alterações não salvas) leva à placa sem preço, se faltar algum, ou abre `/placas/placas.pdf` numa nova aba: as placas agrupadas por tamanho, cada uma repetida pelo número de cópias, em folhas A4 sem margem (as placas têm a margem do tamanho por dentro), com uma linha cinza para recortar. Os tamanhos e as cores das placas ficam na tabela `sign_settings` (uma única linha em JSON), editados em **Configurações** → **Placas** (`/configuracoes/placas`): cada tamanho divide a folha em colunas e linhas ou tem largura e altura em milímetros, com quantas couberem centralizadas na folha, e cada modelo da marca pode mudar as cores de cada parte da placa. Sem a linha, valem os cinco tamanhos de antes, e um tamanho usado na lista salva não pode ser excluído. As placas entram no backup, mas não nas ofertas geradas. `/preview/placas` mostra todos os tamanhos e estilos com dados de exemplo.
- **Configurações** → **Backup** (`/configuracoes/backup`) baixa num único `.zip` tudo o que a loja cadastrou (banco, fotos, logo, fontes, trilhas de fundo e ofertas geradas), com o app funcionando, e restaura um backup desses (também no primeiro acesso, antes de existir marca): o app lê o arquivo, mostra o que muda (marca, produtos, oferta atual, ofertas geradas e dicionário) e só substitui os dados depois da confirmação. Um backup de uma versão mais antiga do app passa pelas migrations; um de uma versão mais nova é recusado. O caminho pelo terminal continua no [guia de backup](./guias/backup.md).
- "Exportar para o catálogo", no menu **Catálogo da comunidade** de `/produtos`, gera `catalogo.zip` com as pastas `ean/` e `no-ean/` no formato do catálogo comunitário, para o mercado devolver ao catálogo os produtos que fotografou. Entram os produtos com EAN que têm unidade e foto com fundo transparente (um produto com vários EANs leva os outros no campo `codes`, sem os códigos internos), e os produtos só com código interno que têm foto com fundo transparente, nomeados pela descrição. A instância guarda o que já exportou (tabela `catalog_exports`), então cada exportação leva só os produtos novos ou alterados desde a anterior; "Exportar todos de novo" leva todos. As fotos já saem otimizadas, e o `relatorio.txt` do ZIP lista os produtos que ficaram de fora e o motivo. O envio é feito pela pessoa, pelo site do GitHub, sem git: veja o [`CONTRIBUTING.md`](./CONTRIBUTING.md#contribuindo-com-os-produtos-do-seu-mercado).
- As fotos enviadas no cadastro são reduzidas para no máximo 800 px e salvas em PNG no diretório de dados, como `photos/<código>.png` para um produto de um código e `photos/<id>.png` para um produto com vários; ao mudar os códigos, o app renomeia a foto. O código só aceita números, de 1 a 14 dígitos: o código de barras (até o GTIN-14 das caixas) ou o código interno do caixa ou da balança, que é também o que o sistema da loja aceita. Um código com letras salvo antes dessa regra continua abrindo o produto, e salvar pede para trocá-lo. A rota `/fotos/<id>` serve a foto do produto, e `/catalogo/ean/<ean>` a imagem do catálogo antes de o produto ser salvo.
- Para mudar o schema, edite `schema.ts`, rode `pnpm db:generate --name <mudança>` e versione a pasta da migration gerada. Uma migration que já foi para a `main` nunca é editada: crie outra. Quando a mudança precisa levar os dados existentes, edite o `migration.sql` gerado antes do merge e teste a migration com dados no formato antigo (como em `src/infra/database/migrations.test.ts`).

### Estrutura do projeto

- `src/app` guarda apenas código exclusivo do frontend. As rotas ficam no route group `src/app/(pages)` (que não altera a URL), os componentes compartilhados em `src/app/components`, os hooks do React em `src/app/hooks` e os demais helpers em `src/app/helpers`. Não há barrels `index.ts`: cada módulo é importado direto do seu arquivo.
- Os componentes são agrupados por papel: `ui/` para blocos visuais (os do shadcn em `ui/shadcn/`), `blocks/` para peças compostas reutilizadas entre páginas (agrupadas por domínio, ex.: `blocks/post/`), `providers/` para providers de contexto e `layouts/` para as estruturas de página, cujas partes privadas ficam numa pasta `_components/` ao lado.
- Os estilos globais ficam em `src/app/styles/globals.css`.
- O que não é exclusivo do frontend, como `src/tests`, fica direto em `src`, ao lado de `app`.
- O servidor é dividido em camadas, e os imports só descem: `app` → `entry` → `models` → `repositories` → `infra`, com `constants` como folha que todas podem importar. O ESLint cobra essa direção.
  - `src/entry/` adapta o Next.js aos models: o wrapper das Server Actions (`runAction`, que transforma um erro em resultado com a mensagem para a loja), a exigência da marca, as tarefas de inicialização e os scripts do catálogo.
  - `src/models/<domínio>/` guarda as regras de negócio de cada domínio (`model.ts`, que exporta `<domínio>Model`), os schemas Zod que validam a entrada das Server Actions e todo JSON lido (`schema.ts`) e as regras puras, sem IO, que o cliente também importa.
  - `src/repositories/<domínio>-repo.ts` guarda as consultas Drizzle de cada domínio, sem regra de negócio.
  - `src/infra/` guarda só as peças técnicas: banco, diretório de dados, fotos, logo, arquivos das ofertas geradas, do backup e das fontes, ZIP, renderizador do pôster, leitura do `catalog/` e o `AppError`, o erro cuja mensagem a loja vê.
- Imports da mesma pasta ou de uma subpasta direta são relativos (`./arquivo`); os demais usam o alias `@/`, nunca `../`.
- O catálogo comunitário fica em `catalog/`, na raiz: `catalog/ean/` com `<ean>.png` e `<ean>.json` e `catalog/no-ean/` com as imagens nomeadas pela descrição. As regras de nome, de JSON e de imagem estão no [`CONTRIBUTING.md`](./CONTRIBUTING.md) e são conferidas por `pnpm catalog:check`.

### Pôster em PNG

- O PNG é uma captura do componente do pôster feita pelo Chromium headless (`playwright-core`), então sai idêntico à pré-visualização. O `ImageResponse` (Satori) não é usado porque não suporta grid, variáveis CSS nem cores relativas.
- No card do produto, a descrição e a marca aparecem juntas, na mesma fonte e na mesma cor, em até duas linhas. A unidade fica na etiqueta de preço.
- As artes da oferta são capturadas nos dois formatos (feed 1080 x 1350 e Stories 1080 x 1920), e o aviso (`/avisos`, de funcionamento ou mensagem) do mesmo jeito, no formato escolhido. As fontes, a paleta, o ícone do Instagram e os enfeites de Natal, usados pelas duas artes, ficam em `src/app/components/blocks/art/`.
- As fontes do pôster são servidas pela própria instância (`next/font`), então a geração funciona sem internet.
- As placas de preço são desenhadas em SVG em milímetros, com as fontes livres Archivo Black e Arimo (a Arimo tem as medidas da Arial), e cada texto é esticado ou encolhido até ocupar o quadro dele, como nos modelos do LibreOffice em que foram baseadas. O PDF é impresso de `/placas/impressao`.
- A loja pode enviar as próprias fontes, das quais tem licença (TTF, OTF, WOFF ou WOFF2), em **Configurações** → **Fontes**. Elas ficam em `fonts/` no diretório de dados e na tabela `fonts`, com as medidas lidas do arquivo pelo `fontkit` (larguras e altura de cada letra, com acentos e descendentes), e entram no backup, mas nunca no git nem na imagem. Em **Configurações** → **Perfil**, cada pessoa cria um perfil (nome, fonte do texto e fonte dos números das placas, voz e modelo da locução), guardado no `localStorage` do navegador; cada placa guarda uma cópia do perfil de quem a adicionou e sai com essas fontes em qualquer computador. Sem perfil, ou com uma fonte excluída, a placa usa as fontes padrão.
- O Chromium e o `ffmpeg` vêm dentro da imagem Docker, que por isso tem cerca de 1,8 GB.

### Estilo e UI

- **Tailwind CSS v4** via `@tailwindcss/postcss`.
- **shadcn/ui** (estilo `base-nova`, cor base `neutral`, ícones `lucide`) sobre o [Base UI](https://base-ui.com), com `class-variance-authority` e o helper `cn()` do pacote `cn`. É a biblioteca de componentes do projeto: procure um componente do shadcn antes de escrever um do zero. Os componentes ficam em `src/app/components/ui/shadcn/`; adicione outros com `pnpm shadcn:add <name>`.
- **Retorno ao salvar:** o botão mostra um spinner e "Salvando…" enquanto salva, e o resultado aparece numa notificação (`sonner`). Erros de um campo específico continuam ao lado do campo.
- **Cores padrão como vêm:** os tokens do shadcn e a paleta do Tailwind não são alterados. Use os tokens (`bg-background`, `text-muted-foreground`, ...) para superfícies e textos, e escolha uma cor existente da paleta (ex.: `teal-500`) em vez de um tom personalizado.
- **Modo escuro** segue a preferência do sistema (`prefers-color-scheme`).
- Links com aparência de botão continuam sendo elementos `<a>`/`Link` estilizados com `buttonVariants(...)`, nunca renderizados pelo `Button`.

### Lint e formatação

- **ESLint** (flat config) estende o `eslint-config-next` e adiciona os plugins `unicorn`, `simple-import-sort`, `tailwindcss`, `promise` e `prefer-arrow-functions`, além do `@eslint/json` e do `@eslint/markdown`.
- **Prettier** com aspas simples, sem ponto e vírgula e sem vírgula final. Indentação e espaços em branco são definidos pelo `.editorconfig`.
- Scripts: `pnpm eslint:check`, `pnpm eslint:fix`, `pnpm prettier:check`, `pnpm prettier:fix` e `pnpm type-check`.

### Comentários no código

- Comentários registram apenas o porquê de uma decisão, de preferência com uma referência (documentação, issue ou bug upstream), nunca o que o código faz. São escritos em inglês.

### Testes

- **Testes unitários:** Vitest com `jsdom` e Testing Library. Rode `pnpm test` (uma vez) ou `pnpm test:watch`. Só arquivos `src/**/*.test.{ts,tsx}` são considerados.
- **Testes E2E:** Playwright (Chromium) em `src/tests/e2e`. Rode `pnpm test:e2e` ou `pnpm test:e2e:ui`. Os testes sobem um servidor de desenvolvimento próprio na porta 3100, com os dados em `.next/e2e/data`, então nunca alteram os dados de `data/` e podem rodar com o `pnpm dev` aberto. O projeto `setup` (`*.setup.ts`) configura a marca antes dos demais testes.
- Testamos apenas a lógica que escrevemos, não o comportamento de bibliotecas ou do framework.

### Git hooks e CI

- **Hooks do Husky:**
  - `pre-commit` roda o `lint-staged` (Prettier, ESLint e `vitest related` nos arquivos em stage, e a otimização das imagens do catálogo).
  - `commit-msg` adiciona o emoji do prefixo e roda o `commitlint`.
  - `pre-push` roda `pnpm type-check`. Os testes E2E rodam na CI.
- **Mensagens de commit** são escritas em inglês, no imperativo e em minúsculas, com um prefixo semântico, por exemplo `✨ feat: add product page`. Basta digitar `feat: ...`, pois o hook adiciona o emoji.
- **Branches:** o trabalho de cada issue vai numa branch nova chamada `<scope>/<title>#<issue>`, em que `<scope>` é o prefixo do commit sem o emoji, por exemplo `feat/home-page#3`. Para um trabalho bem específico, acrescente um alvo opcional entre parênteses (uma página, componente ou outra área), por exemplo `fix(card)/focus-ring#7`. Nada de uma issue é commitado direto na `main`.
- **Issues** são criadas a partir do template **Tarefa** (`.github/ISSUE_TEMPLATE/task.md`). Marque todos os itens concluídos da lista no corpo da issue antes de fechá-la.
- **GitHub Actions** (`.github/workflows/ci.yml`) roda em todo pull request: commitlint, type-check, ESLint, Prettier, testes unitários, validação do catálogo e testes E2E.
- **Versões:** a imagem Docker é publicada pelo workflow `.github/workflows/release.yml` quando uma tag `vX.Y.Z` é criada, com as tags `X.Y.Z`, `X.Y` e `latest`. Antes de publicar, o workflow sobe o container de cada arquitetura e gera um PNG do pôster. Depois de publicar a imagem, ele cria o release da versão no GitHub, com o comando para baixar a imagem, os links para os guias e a lista dos pull requests da versão. Em pull requests que mudam o `Dockerfile`, o `.dockerignore`, o `pnpm-lock.yaml` ou o próprio workflow, ele roda só o build e esse teste, sem publicar.

### Criando uma versão

1. Numa branch, atualize a versão do `package.json` com `pnpm version --no-git-tag-version X.Y.Z` e abra o pull request. A tag precisa ter a mesma versão do `package.json`, senão o workflow falha.
2. Depois do merge, crie a tag na `main` e envie:

   ```bash
   git switch main && git pull
   git tag vX.Y.Z
   git push origin vX.Y.Z
   ```

3. Acompanhe o workflow `release` no GitHub Actions. No fim, o release da versão aparece em [Releases](https://github.com/supermercado-baratao/sb-instagram/releases), sem passo manual. A versão segue o [Semantic Versioning](https://semver.org/lang/pt-BR/): `X` para mudanças incompatíveis, `Y` para funcionalidades novas e `Z` para correções.
4. Quando o backup de exemplo mudar, anexe o novo `backup-exemplo.zip` à release (`gh release upload vX.Y.Z backup-exemplo.zip`) e atualize o link em [Dados de exemplo](#dados-de-exemplo).

### Configuração do assistente de IA

- O `AGENTS.md` (importado pelo `CLAUDE.md`) documenta as convenções do projeto para agentes de código.
- O `.mcp.json` configura os servidores MCP `context7` (documentação de bibliotecas) e `playwright`.
- A pasta `.claude/` contém a skill `new-component`, para adicionar componentes do shadcn ou compartilhados, o subagente `ui-reviewer`, que revisa semântica e acessibilidade da UI, e um `settings.json` que pede confirmação antes de cada `git commit`.

#### Chave de API do Context7

O `.mcp.json` lê a chave da variável de ambiente `CONTEXT7_API_KEY` (`"Authorization": "Bearer ${CONTEXT7_API_KEY}"`), para que ela nunca vá parar no repositório. O Claude Code expande a variável ao iniciar.

1. Gere uma chave de API no painel do [Context7](https://context7.com).
2. Defina a variável de uma destas formas:
   - **Shell (todos os projetos):** exporte-a no perfil do seu shell. No fish, rode `set -Ux CONTEXT7_API_KEY <sua-chave>`. No bash ou zsh, adicione `export CONTEXT7_API_KEY=<sua-chave>` ao `~/.bashrc` ou `~/.zshrc`.
   - **Só este projeto:** adicione-a ao `.claude/settings.local.json`, que é ignorado pelo git:

     ```json
     {
       "env": {
         "CONTEXT7_API_KEY": "<sua-chave>"
       }
     }
     ```

3. Reinicie o Claude Code e rode `/mcp` para conferir se o `context7` está conectado.

Nunca coloque a chave no `.mcp.json` nem no `.claude/settings.json`, pois os dois são commitados.

## Licença

[MIT](./LICENSE)
