# Como usar o app

Este guia mostra o trabalho de uma semana no SB Instagram: cadastrar os produtos, montar a oferta, gerar as artes para o Instagram e o texto da locução, e começar a oferta da semana seguinte. Ele parte do app já instalado e aberto no navegador; se ainda não estiver, siga antes a [instalação](./instalacao.md).

As telas abaixo usam os [dados de exemplo](../README.md#dados-de-exemplo) do Supermercado Baratão. Para testar o app com eles, restaure o backup de exemplo como explicado em [Configurações](#configurações).

No fim, cada arte sai assim, pronta para postar:

![Arte da oferta com nove produtos, preços e o logo do mercado](./imagens/uso/exemplo-arte.png)

## Sumário

1. [Primeira configuração](#1-primeira-configuração)
2. [Produtos](#2-produtos)
3. [Oferta](#3-oferta)
4. [Gerar oferta](#4-gerar-oferta)
5. [Ofertas geradas](#5-ofertas-geradas)
6. [Locução](#6-locução)
7. [A oferta da semana seguinte](#7-a-oferta-da-semana-seguinte)
8. [Avisos de funcionamento](#8-avisos-de-funcionamento)
9. [Placas de preço](#9-placas-de-preço)
10. [Configurações](#configurações)
11. [Dicas](#dicas)

## O menu

O menu no topo segue a ordem do trabalho da semana:

- **Ofertas:** a aba **Atual** monta as artes da oferta da semana, e a aba **Geradas** guarda as ofertas já geradas, com as artes, o PDF e os textos.
- **Placas:** as placas de preço da gôndola, para imprimir em folhas A4.
- **Locução:** o roteiro do comercial em áudio e como a voz fala cada produto.
- **Avisos:** uma arte com os horários da loja ou uma mensagem para os clientes, em feriados e datas especiais.
- **Produtos:** o cadastro dos produtos do mercado.
- **Configurações**, no canto direito: a marca do mercado, o seu perfil, as fontes das placas, a voz da locução, o sistema da loja e o backup.

## 1. Primeira configuração

Na primeira vez que o app é aberto, ele pede a marca do mercado, que aparece em todas as artes:

![Tela de boas-vindas com os campos da marca e a pré-visualização da arte](./imagens/uso/primeira-configuracao.png)

1. Preencha o **Nome do mercado**, o **Slogan** e o **@ do Instagram** (opcional).
2. Em **Enviar logo**, escolha a imagem do logo. Um PNG com fundo transparente fica melhor. Sem logo, a arte mostra o nome do mercado.
3. Em **Modelos**, escolha as cores: a **Cor principal**, escura, vai no fundo da arte, e a **Cor de destaque**, viva, vai no rodapé e no preço. Dá para digitar o código da cor (por exemplo `#1c398e`) do manual da marca. **Usar cores do logo** preenche as duas com as cores mais usadas no logo enviado: a mais escura como principal e a outra como destaque. Com **Adicionar modelo**, você cria outras combinações de cores, como uma para o açougue e outra para a mercearia.
4. A **Pré-visualização**, à direita, mostra como a arte fica, na **Oferta** ou no **Aviso**. Clique em **Salvar e continuar**.

Tudo isso pode ser mudado depois em **Configurações** → **Marca**.

## 2. Produtos

Cada produto é encontrado pelo **código de barras** (EAN) ou, quando não tem um, pelo **código interno** do mercado (o do caixa ou da balança). Você pode usar um leitor de código de barras USB ou digitar o código.

![Tela de produtos com o campo de busca e a lista de produtos](./imagens/uso/produtos.png)

### Bipar um produto

Em **Produtos**, clique no campo **Buscar produto** e bipe o código. O leitor já aperta Enter sozinho; se digitar, aperte Enter no fim.

- **Produto já cadastrado:** abre a janela **Editar produto**, para mudar o que precisar.
- **Produto do catálogo da comunidade:** muitos produtos com código de barras já vêm com foto, descrição e unidade, prontos para usar. A janela **Cadastrar produto** abre preenchida: confira e clique em **Salvar produto**.
- **Código novo:** abre **Cadastrar produto** com o código preenchido, para você completar o resto.

![Animação: o código é bipado e o produto do catálogo abre preenchido](./imagens/uso/produtos-bipar-catalogo.gif)

Depois de salvar, o cursor volta para o campo de busca com o aviso "Bipe o próximo código". Assim, dá para cadastrar uma pilha de produtos só bipando e salvando.

### Cadastrar um produto

Clique em **Cadastrar produto**, ou bipe um código novo, e preencha:

- **Código de barras ou código interno:** só números, até 14 dígitos.
- **Descrição:** o nome do produto, sem a marca (por exemplo, "CAFÉ A VÁCUO").
- **Marca**, opcional: por exemplo, "PILÃO". A arte mostra a descrição e a marca juntas ("CAFÉ A VÁCUO PILÃO"); a placa comum, em linhas separadas. Se a descrição já tiver a marca, o app não a repete e oferece **Tirar da descrição**.
- **Unidade:** como o produto é vendido, por exemplo "1kg", "395g" ou "2L". Ela aparece junto do preço.
- **Foto:** em **Enviar foto**, escolha uma foto do produto (JPG, PNG ou WebP de até 10 MB). Para produtos sem código de barras, como carnes e frios, a janela também oferece **Ou escolha uma imagem do catálogo**.
- **Outros códigos:** quando uma foto vale para várias variações, como as fragrâncias de um sabonete, bipe aqui o código de cada uma. Bipar qualquer um deles encontra o mesmo produto.

Esses campos bastam para a maioria dos produtos. Abaixo deles, **Textos opcionais** tem duas abas, para quando a locução ou a placa precisam de outro texto. A aba mostra "· personalizada" quando o produto tem um texto próprio ali:

- **Locução:** o **Texto da locução**, como a voz fala o produto. Clique em **Sugerir** para o app escrever por você, com números e medidas por extenso. Deixe vazio para usar sempre a sugestão (veja [Locução](#6-locução)).
- **Placa:** como o produto aparece na placa de preço. **Descrição na placa** e **Unidade na placa** começam iguais à **Descrição** e à **Unidade** e acompanham as duas até você mudá-las, para quando a placa pede outro texto (por exemplo, "Papel higiênico folha dupla" e "4 rolos de 30m", quando a oferta usa "4/30m"). A marca vem do campo **Marca**: na placa comum ela vai na linha de baixo; na de promoção, ao lado da descrição.

![Animação: cadastro de um produto com código interno, descrição, marca, unidade, texto sugerido e foto](./imagens/uso/produto-cadastrar.gif)

Se o código for de um produto que você já cadastrou, a janela avisa e oferece **Abrir produto cadastrado**. Para um código novo de um produto que já existe, use **Adicionar a um produto existente**, que procura o produto pela descrição ou pela marca e junta o código a ele.

### Editar um produto

Bipe o código, ou clique no produto na lista, para abrir **Editar produto**. Mude o que precisar e clique em **Salvar produto**. A oferta atual já mostra a mudança.

![Janela Editar produto com os códigos, a descrição, a marca, a unidade, a foto e as abas Locução e Placa](./imagens/uso/produto-editar.png)

### A lista de produtos

Abaixo da busca ficam todos os produtos, em ordem alfabética: os do mercado (**Da loja**) e os do catálogo da comunidade (**Catálogo**). Digite parte da descrição no campo de busca e aperte Enter para filtrar a lista; não precisa de acento nem de maiúsculas. Os botões **Todos**, **Da loja**, **Catálogo** e **Enviar ao catálogo** filtram por origem.

Clicar num produto do catálogo abre o cadastro já preenchido, como se você tivesse bipado o código.

### Juntar produtos repetidos

Se o mesmo produto foi cadastrado duas vezes (por exemplo, uma pelo código de barras e outra pelo código interno), marque os dois na lista e clique em **Mesclar**:

![Dois produtos marcados na lista e o botão Mesclar](./imagens/uso/produtos-selecionados.png)

Escolha o **Produto que fica**: ele mantém a descrição, a marca, a unidade e a foto e recebe os códigos do outro, que é excluído. A janela mostra quais códigos passam para ele e se a oferta atual muda.

![Janela Mesclar 2 produtos com a escolha do produto que fica](./imagens/uso/produtos-mesclar.png)

### Excluir um produto

Clique na lixeira ao lado do produto e confirme. Um produto que está na oferta atual não pode ser excluído: tire-o da oferta antes.

![Janela de confirmação para excluir um produto](./imagens/uso/produtos-excluir.png)

### Enviar fotos ao catálogo da comunidade

Cada produto da loja mostra se já está no catálogo da comunidade (**No catálogo**), se pode ir para ele (**Pronto para o catálogo**) ou o que falta, como **Sem foto** ou **Falta a unidade**. No menu **Catálogo da comunidade**, **Exportar para o catálogo** baixa um `.zip` com os produtos novos ou alterados, no formato do catálogo. **Como enviar ao catálogo** explica como mandar esse arquivo pelo site do GitHub. Assim, outros mercados passam a encontrar esses produtos já com foto.

## 3. Oferta

A tela **Oferta** é a oferta atual do mercado. Ela tem uma ou mais **artes** (cada arte é uma imagem do Instagram) e, à direita, a **pré-visualização** da arte aberta.

![Tela da oferta com os textos, as artes e a pré-visualização](./imagens/uso/oferta.png)

### Tema e textos da oferta

Valem para todas as artes:

- **Tema:** **Cores da loja** usa o **Modelo** de cada arte (veja [Artes](#artes)). **Black Friday** troca as cores de todas as artes por preto e vermelho, com raios e estrelas, e nos Stories põe uma faixa "Black Friday" no topo e no pé. **Natal** usa vermelho e verde, com flocos de neve, uma guirlanda com luzinhas e bolas no alto e o Papai Noel espiando atrás do quadro de destaque, e nos Stories põe uma faixa "Feliz Natal!" no pé. Com o Papai Noel, o título e a mensagem do destaque diminuem quando são longos, para caber inteiros. Cada arte guarda o seu modelo: ao voltar para **Cores da loja**, as cores de antes voltam. A oferta gerada sai com o tema escolhido, no feed, nos Stories e no PDF.
- **Válida até:** a data que aparece no rodapé.
- **Título do destaque** e **Mensagem do destaque:** o texto grande no topo da arte, ao lado do logo.

![Oferta com o tema Black Friday: o seletor Tema no topo e a arte preta e vermelha na pré-visualização](./imagens/uso/oferta-black-friday.png)

![Oferta com o tema Natal: a arte vermelha e verde na pré-visualização, com a guirlanda no alto e o Papai Noel no quadro de destaque](./imagens/uso/oferta-natal.png)

### Artes

- **Adicionar arte** cria uma arte nova, vazia. As abas **Arte 1**, **Arte 2**… trocam a arte aberta.
- **Modelo** escolhe as cores da arte (veja [Primeira configuração](#1-primeira-configuração)). Com o tema **Black Friday** ou **Natal**, a arte usa as cores do tema, e o modelo escolhido vale de novo ao voltar para **Cores da loja**.
- **Produtos na arte** escolhe quantos produtos a arte mostra: 12, 9, 6, 4 ou 3. Os formulários dos produtos seguem a mesma disposição da arte, com menos colunas em telas pequenas.
- **Tamanho do preço** escolhe o tamanho da etiqueta de preço em todos os produtos da arte: **Pequeno**, **Médio**, **Grande** ou **Extra grande**. Quanto maior, mais ela cobre a foto.
- **Mover para antes** e **Mover para depois** mudam a ordem das artes. Essa ordem é a da locução e a dos arquivos gerados.
- **Remover arte** apaga a arte aberta, depois de confirmar.

![Espaços de produto da arte, com o modelo, a quantidade de produtos e os botões de cada produto](./imagens/uso/oferta-espacos.png)

### Colocar produtos

Cada espaço da arte tem um campo **Código ou descrição**. Bipe o código, ou digite e aperte Enter, e o produto entra na arte. Depois, digite o **Preço**. A pré-visualização muda na hora.

![Animação: o código é bipado num espaço vazio, o produto aparece e o preço é digitado](./imagens/uso/oferta-colocar-produto.gif)

Também dá para digitar parte da descrição: o campo sugere os produtos cadastrados. Use as setas e Enter, ou clique, para escolher.

![Animação: ao digitar "leite pira", o campo sugere os produtos e um deles é escolhido](./imagens/uso/oferta-sugestoes.gif)

Se o produto ainda não estiver cadastrado, clique em **Cadastrar produto** no espaço: ao salvar, ele já entra na arte.

Com o [sistema da loja](#sistema-da-loja) configurado, o preço do dia entra sozinho logo depois do produto, e o campo avisa "Preço do dia no sistema da loja". Confira e, se quiser outro preço, é só digitar por cima. Um preço que você já digitou nunca é trocado.

> [!TIP]
> Um produto tem o mesmo preço em toda a oferta. Se ele aparece em mais de uma arte, mudar o preço numa delas muda em todas, e o campo avisa em quais outras artes ele está ("Produto repetido na arte 2").

### Organizar os produtos

Cada produto da arte tem:

- O código, acima da descrição. Se o produto tem vários, aparece só o primeiro.
- O lápis, que abre **Editar produto** para corrigir a descrição, a unidade ou a foto.
- O **X**, que tira o produto da arte.
- A alça (seis pontinhos), que muda o produto de lugar: arraste até outro bloco, e os dois trocam de lugar. No teclado, selecione a alça com Tab e use as setas. No celular, segure a alça um instante antes de arrastar.
- **Mover**, que abre um menu. **Antes** e **Depois** trocam o produto de lugar com o vizinho, sem arrastar. O menu também move o produto para outra arte (**Mover para**) ou coloca uma cópia dele lá (**Copiar para**), com o mesmo preço. **Arte nova** cria uma arte só para ele. Se a arte de destino estiver cheia, o app pergunta se você quer criar uma arte nova ou trocar o produto por um de lá.

![Menu Outra arte com as opções Mover para e Copiar para](./imagens/uso/oferta-outra-arte.png)

### Fora da arte

Se você diminuir a quantidade de **Produtos na arte**, os produtos que não cabem não somem: eles ficam em **Fora da arte**, abaixo dos outros, e não aparecem na arte. Arraste um deles para a arte para trazer de volta, ou escolha uma quantidade maior.

![Seção Fora da arte com três produtos que não aparecem na arte de seis produtos](./imagens/uso/oferta-fora-da-arte.png)

### Ver em tela cheia

**Ver em tela cheia**, acima da pré-visualização, mostra a arte grande, com botões para passar pelas artes, inclusive com o que ainda não foi salvo.

### Feed e Stories

Acima da pré-visualização, e também na tela cheia, escolha **Feed (4:5)** ou **Stories (9:16)** para ver como a arte fica em cada formato. Nos Stories, a arte é a mesma, mais alta, e deixa livres o topo e o pé, onde o Instagram mostra o perfil e o campo de resposta. A escolha serve só para ver: **Gerar oferta** sempre cria os dois formatos.

![Arte em tela cheia no formato Stories, com o seletor Feed e Stories no topo](./imagens/uso/oferta-stories.png)

![Arte em tela cheia](./imagens/uso/oferta-tela-cheia.png)

### Salvar

Clique em **Salvar**, no topo, quando terminar. Abaixo do título, a tela diz se está tudo salvo. Se você tentar sair da página, ou fechar o navegador, com alterações não salvas, o app pergunta antes.

Com o [sistema da loja](#sistema-da-loja) configurado, **Atualizar preços**, no topo, busca o preço do dia de todos os produtos da oferta e troca os que mudaram, mesmo os digitados à mão. Um aviso diz quantos preços foram conferidos e quantos mudaram. Os produtos que o sistema não encontra mantêm o preço. A troca só vale depois de **Salvar**: se não era o que você queria, recarregue a página sem salvar.

Salvou por engano, ou limpou o que não devia? No menu **Mais ações**, no topo, **Voltar à versão anterior** desfaz o último salvamento. A janela mostra quando aquela versão foi substituída e quantas artes e produtos voltam. Voltar de novo desfaz a volta.

![Janela Voltar à versão anterior com o resumo do que volta](./imagens/uso/oferta-voltar-versao.png)

### Conferir no sistema da loja

Com o [sistema da loja](#sistema-da-loja) configurado, clique em **Conferir oferta**, no topo, antes de publicar. O app envia ao sistema os produtos com preço que as artes mostram, e um resumo no topo conta quantos estão certos e quantos têm algum problema, dizendo em quais artes eles estão.

![Resumo da conferência no topo do editor](./imagens/uso/oferta-conferir.png)

Cada produto mostra o resultado com um ícone:

- **Verde:** o preço confere com o do caixa.
- **Laranja:** o preço está certo hoje, mas o sistema já tem outro preço agendado para amanhã, ou o preço está abaixo do custo.
- **Vermelho:** o preço no caixa é outro, o produto está inativo ou sem cadastro na loja, ou o código não foi encontrado no sistema.

![Produtos da arte com o resultado da conferência](./imagens/uso/oferta-conferir-produtos.png)

Quando um código de barras não é encontrado e o sistema tem um código quase igual (um dígito diferente, um erro comum ao digitar), ele aparece embaixo, com a descrição. **Trocar código** abre o produto com o código já trocado: confira e clique em **Salvar produto**.

A conferência só avisa: ela não muda a oferta, não fica salva e não impede **Gerar oferta**. Corrigir um preço no caixa é feito no próprio sistema da loja. Quando você muda o preço ou o produto de um espaço, o resultado dele some; clique em **Conferir oferta** de novo para conferir outra vez. Se o sistema estiver fora do ar, ou recusar a chave, uma mensagem aparece no lugar do resumo, e a oferta continua como estava.

## 4. Gerar oferta

Clique em **Gerar oferta**, ou em **Salvar e gerar** quando há alterações não salvas. O app cria as artes em PNG, para o feed e para os Stories, o PDF para imprimir, o roteiro da locução e a lista de produtos, e guarda tudo em **Ofertas** → **Geradas**. Isso pode levar alguns segundos.

![Aviso Oferta 2 gerada com o link Ver ofertas geradas](./imagens/uso/gerar-oferta-aviso.png)

O que é gerado é sempre a oferta salva. Se faltar o preço de um produto, o app leva a ele. Se a validade já passou, o campo **Válida até** avisa, e o app pergunta antes de gerar.

## 5. Ofertas geradas

Cada oferta gerada fica guardada em **Ofertas**, na aba **Geradas**, numerada e com a validade, exatamente como estava ao gerar. Mudar a oferta, um produto ou a marca depois não altera o que já foi gerado.

Clique nas miniaturas para abrir cada arte. As outras ações de uma oferta ficam no botão **Ações**, no canto de cima à direita da oferta:

![Ofertas geradas com o menu Ações de uma oferta aberto](./imagens/uso/historico.png)

- **Baixar artes (feed):** um `.zip` com as artes em PNG, prontas para postar no feed do Instagram.
- **Baixar artes (Stories):** as mesmas artes no formato dos Stories. Uma oferta gerada antes desta versão do app tem só as do feed.
- **Imprimir artes:** abre o PDF, com uma arte por folha A4, para imprimir pelo navegador.
- **Roteiro da locução:** abre o roteiro, uma parte por arte, para **Copiar**, baixar ou corrigir antes de gerar o áudio (veja [abaixo](#corrigir-o-roteiro)). Abaixo do texto de cada arte ficam os áudios da locução pela ElevenLabs e, no fim, o comercial completo (veja [abaixo](#gerar-os-áudios-da-locução)).
- **Lista de produtos:** numera os produtos com os preços, para quem lê ou grava a locução, para **Copiar** ou baixar.
- **Baixar comercial (MP3):** o comercial completo, depois de montado.
- **Baixar dados (JSON):** os dados da oferta, para quem monta o anúncio fora do app.
- **Baixar tudo (ZIP):** tudo isso num arquivo só, que pode ser levado para outra instalação com **Importar oferta gerada**, no topo da página.
- **Copiar para a oferta atual:** traz artes desta oferta de volta para a oferta atual (veja [abaixo](#7-a-oferta-da-semana-seguinte)).
- **Excluir:** apaga a oferta gerada, depois de confirmar.

![Janela Roteiro da locução com o texto pronto para copiar](./imagens/uso/historico-roteiro.png)

### Corrigir o roteiro

O roteiro sai do modelo salvo em **Locução**, mas uma oferta gerada pode ter o texto de uma arte ajustado antes de gerar o áudio: uma palavra que a voz lê errado, uma pausa, uma marca de tom como `[animado]`.

1. Em **Roteiro da locução**, clique em **Editar** na arte.
2. Mude o texto e clique em **Salvar**. A arte fica marcada como **Texto editado**, e **Copiar roteiro**, o arquivo baixado e os áudios passam a usar o texto novo.
3. Para voltar ao texto gerado com a oferta, clique em **Restaurar original** e confirme.

A correção vale só para essa oferta gerada. Para mudar todas as próximas, ajuste o modelo ou a locução do produto na página **Locução**. Se a arte já tinha um áudio, a janela avisa que o texto mudou depois dele: clique em **Gerar de novo** para o áudio falar o texto novo.

### Gerar os áudios da locução

Se a loja tem uma conta na ElevenLabs e salvou a chave em [Configurações → Locução](#voz-da-locução), o app gera os áudios sem precisar colar o roteiro no site. Em **Ações**, clique em **Roteiro da locução**: os áudios ficam abaixo do texto de cada arte. O botão **Áudio da oferta**, no topo da página **Locução**, abre a mesma janela para a última oferta gerada. Sem a chave salva, a janela diz o que falta e leva à configuração:

![Janela Roteiro da locução com o texto e o áudio de cada arte](./imagens/uso/historico-audio.png)

1. Clique em **Gerar áudios**. O app mostra quantos caracteres serão enviados, que é o que a ElevenLabs cobra, e a voz e o modelo do seu perfil, que podem ser trocados só desta vez.
2. Clique em **Gerar**. Cada arte vira um áudio, um de cada vez, e pode levar alguns minutos. Dá para fechar a janela, mas continue em **Ofertas geradas**: ao sair da página, o app para antes do próximo áudio.
3. Ouça cada um. Se um trecho não ficou bom, clique em **Gerar de novo** nele: só esse áudio é trocado, e ele é cobrado outra vez.
4. **Baixar áudios** baixa todos em MP3, num arquivo ZIP.

Uma oferta gerada antes dessa função tem um áudio só, com o roteiro inteiro. Os áudios entram no backup, mas não em **Baixar tudo (ZIP)**.

### Montar o comercial completo

Com todos os áudios gerados, **Montar comercial**, no fim da janela **Roteiro da locução**, monta o comercial para a rádio sobre uma [trilha de fundo](#trilhas-de-fundo), do jeito que era feito à mão no Audacity:

- a música toca inteira, sozinha até o **Início da voz** da trilha;
- as artes vêm uma depois da outra, com o mesmo intervalo de música entre elas;
- o fim fica com 20 segundos só de música;
- a música fica mais baixa sob a voz (-10 dB) e mais alta sozinha (+2 dB).

Com mais de uma trilha, o app usa a mais curta em que a locução cabe. Em alguns segundos, o comercial aparece na janela para ouvir, com **Baixar comercial (MP3)**, que também fica no menu **Ações**. Se um áudio for gerado de novo depois, a janela avisa, e **Montar de novo** refaz o comercial. Os áudios de cada arte continuam disponíveis para quem preferir montar no Audacity.

## 6. Locução

A tela **Locução** define o texto do comercial em áudio, gerado junto com a oferta. À direita, a **Pré-visualização** mostra o roteiro e a lista da oferta salva enquanto você edita.

![Tela da locução com o roteiro à esquerda e a pré-visualização à direita](./imagens/uso/locucao.png)

### Como o roteiro é montado

Cada arte com produtos vira uma **rodada** da locução, na ordem das artes: a **Abertura**, os produtos da arte com o preço por extenso e um **fechamento**. Os textos entram exatamente como você escreve, inclusive as marcações de tom para o serviço de voz, como `[animado]`.

- **Falar uma vez só os produtos repetidos:** um produto que aparece em mais de uma arte entra só na primeira.
- **Abertura:** o texto do começo de cada rodada.
- **Fechamentos:** os textos que encerram as rodadas. Dê um nome a cada um.
- **Ordem dos fechamentos:** o **Fim** entra sempre, o **Começo** entra nas primeiras rodadas e o **Meio** se repete no resto. A tabela abaixo mostra quais fechamentos entram conforme o número de artes, então o mesmo roteiro serve para uma oferta de qualquer tamanho.
- **Antes de cada preço:** as expressões que vão antes do preço, uma por linha, usadas em sequência ("por apenas", "somente"…).

![Ordem dos fechamentos com Começo, Meio e Fim e a tabela por número de rodadas](./imagens/uso/locucao-ordem.png)

### Como a voz fala os produtos

Cada produto é falado pelo **Texto da locução** do seu cadastro ou, quando ele está vazio, por uma sugestão: a descrição, a marca e a unidade em minúsculas, separadas por vírgulas, com números e medidas por extenso ("café a vácuo, pilão, duzentos e cinquenta gramas").

Se a voz lê alguma palavra errado, ensine a pronúncia no **Dicionário de pronúncia**: o **Termo** como está escrito e **Como falar**. Ele vale para a sugestão de todos os produtos.

![Dicionário de pronúncia com o termo Cream cracker falado como kreme cráquer](./imagens/uso/locucao-dicionario.png)

Para ajustar um produto só, clique no lápis ao lado dele na pré-visualização. A mudança fica salva no cadastro do produto na hora.

![Janela Editar locução de um produto](./imagens/uso/locucao-editar.png)

Clique em **Salvar** para guardar o roteiro e o dicionário. As ofertas geradas a partir daí usam o texto novo; as já geradas não mudam.

## 7. A oferta da semana seguinte

Não é preciso montar tudo de novo: a oferta da semana seguinte começa da atual.

- **Limpar preços de todas as artes**, em **Mais ações**, mantém os produtos e apaga os preços e a validade. Bom quando os produtos se repetem.
- **Limpar produtos de todas as artes**, em **Mais ações**, esvazia todas as artes e apaga a validade. As artes, os modelos e os textos do destaque continuam.
- **Limpar produtos da arte**, nos botões de cada arte, esvazia só a arte aberta.

A janela de confirmação diz quantas artes e produtos são afetados. Nada muda de vez até você clicar em **Salvar**, e **Voltar à versão anterior** desfaz um salvamento por engano.

![Janela de confirmação para limpar os preços de todas as artes](./imagens/uso/oferta-limpar-precos.png)

Para reaproveitar uma arte de uma semana anterior (a do açougue, por exemplo), vá em **Ofertas** → **Geradas**, abra **Ações** na oferta e clique em **Copiar para a oferta atual**. Marque as artes que quer e confirme: elas entram no fim da oferta atual, com os produtos e os preços. Um produto que a oferta atual já tem mantém o preço de lá.

![Janela Copiar artes com a arte 3 marcada](./imagens/uso/historico-copiar-artes.png)

## 8. Avisos de funcionamento

Em feriados e datas especiais (Natal, Ano Novo, Carnaval, inventário), a tela **Avisos** monta a arte que conta como a loja vai funcionar, com o logo, o slogan e o Instagram do mercado. À direita, a **Pré-visualização** mostra a arte enquanto você preenche.

![Tela de avisos com o formulário à esquerda e a arte de Natal à direita](./imagens/uso/avisos.png)

- **Tipo:** **Funcionamento** faz a arte com os dias e horários. **Mensagem** faz uma arte só com texto, como um Feliz Natal (veja [Mensagem para os clientes](#mensagem-para-os-clientes)).
- **Formato:** **Feed (4:5)**, para o feed do Instagram, ou **Stories (9:16)**, que ocupa a tela do celular. Nos Stories, a arte deixa livres o topo e o pé, onde o Instagram mostra o perfil e o campo de resposta.
- **Tema:** **Cores da loja** usa um dos modelos de cores da [marca](#marca) (escolha em **Modelo**, quando houver mais de um). **Feriado**, **Ano Novo**, **Carnaval**, **Páscoa**, **São João** e **Natal** têm cores e enfeites próprios e já preenchem título, mensagem e dias com as próximas datas: o Carnaval e a Páscoa mudam de data a cada ano, e o Feriado traz o próximo feriado nacional. Confira o horário de cada dia antes de baixar. Depois que você muda o aviso, trocar de tema muda só as cores e os enfeites, sem apagar o que você escreveu. Um aviso novo já abre no tema da próxima data.
- **Título** e **Mensagem final (opcional)**, como "Funcionamento no Natal" e "Boas festas!".
- **Dias:** de 1 a 6, cada um com a data, um nome opcional ("Véspera de Natal"; sem nome, a arte mostra o dia da semana) e **Aberto**, com o horário, ou **Fechado**. **Adicionar dia** repete o último dia na data seguinte.

Clique em **Baixar imagem** para baixar o PNG, pronto para postar. Para ter a arte nos dois formatos, baixe uma vez em cada.

![Arte de aviso nos Stories, com o tema das cores da loja](./imagens/uso/avisos-stories.png)

Clique em **Salvar**, no fim do formulário, para guardar o aviso: na próxima vez, a tela abre com ele, pronto para mudar as datas do feriado seguinte. **Baixar imagem** não salva, e o app pergunta antes de sair quando há alterações não salvas. O mercado guarda um aviso só, com os horários e a mensagem, que entra no backup, mas não nas ofertas geradas.

### Mensagem para os clientes

Para desejar Feliz Natal ou agradecer os clientes, escolha **Mensagem** em **Tipo**. No lugar dos dias, a tela mostra:

- **Título**, como "Feliz Natal!".
- **Mensagem:** até 300 caracteres. Quanto mais curta, maior a letra. Para destacar um trecho em outra cor, escreva entre asteriscos, como em `*clientes e amigos*`. Uma linha em branco divide a mensagem em duas partes, separadas por um traço.
- **Assinatura (opcional)**, que começa com "Equipe" e o nome do mercado. No Natal ela começa vazia, porque a mensagem pronta já diz o nome.

Cada tema já traz um título e uma mensagem prontos, que você pode mudar. Depois que você muda o texto, trocar de tema muda só as cores e os enfeites.

Os horários continuam guardados: volte para **Funcionamento** e eles aparecem como estavam. O formato, o tema, **Salvar** e **Baixar imagem** funcionam do mesmo jeito nos dois tipos.

## 9. Placas de preço

A tela **Placas** monta as placas de preço para a gôndola e imprime todas de uma vez, em folhas A4. À direita, a **Prévia** mostra as folhas como vão sair no PDF.

![Tela de placas com a lista à esquerda e, à direita, a prévia na folha 2 de 3, com uma faixa de gôndola contornada e as miniaturas das folhas](./imagens/uso/placas.png)

Antes de bipar, escolha em **Próximas placas** como elas saem: um ou mais **Tamanhos**, o **Estilo** e, se a [marca](#marca) tiver mais de um, o **Modelo** de cores. Com dois tamanhos marcados, cada produto ganha duas placas, uma de cada. Para misturar tipos na mesma lista, troque a escolha e continue bipando: cada placa guarda a sua.

Bipe o código do produto em **Bipe ou digite o código** (ou digite e aperte Enter): a placa entra no fim da lista e o campo fica pronto para o próximo código, então dá para passar pela gôndola bipando um produto atrás do outro. Ao digitar, o app sugere os produtos cadastrados. Um código que ainda não foi cadastrado pode ser cadastrado ali mesmo, em **Cadastrar produto**.

O preço vem sozinho:

1. da **oferta atual**, se o produto estiver nela, para a placa bater com o que está sendo anunciado;
2. senão, do [sistema da loja](#sistema-da-loja), se estiver ligado;
3. senão, digite o preço.

O campo diz de onde veio o preço. Um produto tem o mesmo preço em todas as placas dele: mudar o preço de uma placa muda nas outras do mesmo produto.

Quando a oferta da semana muda, **Adicionar da oferta** (ao lado de **Lista de placas**) monta de uma vez as placas de promoção dos produtos que aparecem nas artes da oferta salva, com o preço da oferta. Escolha os **Tamanhos**, a **Faixa** e o **Modelo** e clique em **Adicionar placas**. Cada produto entra uma vez só em cada tamanho, mesmo que esteja em mais de uma arte; as placas que já estão na lista nesse tamanho e os produtos que ficaram **Fora da arte** não entram. Um produto ainda sem preço na oferta entra sem preço, para digitar.

A lista fica separada por tamanho, na mesma ordem do PDF, e cada grupo diz quantas placas tem. Cada placa é uma linha, com o produto (descrição, código e unidade), o [perfil](#perfis-e-fontes) de quem a fez e:

- **Preço**.
- **Tamanho** da placa na folha.
- **Estilo:** **Comum**, com a descrição na cor principal do modelo e a marca embaixo, na cor de destaque, ou **Promoção** e **Oferta**, com essa palavra numa faixa na cor de destaque em cima e a descrição e a marca juntas numa linha.
- **Cópias:** quantas placas iguais imprimir.

Os tamanhos vêm de [Configurações → Placas](#tamanhos-e-cores-das-placas): de início, **Paisagem, 1 por folha**, **Paisagem, 4 por folha**, **Faixa de gôndola, 28 x 5 cm** (4 por folha), **Retrato, 1 por folha** e **Retrato, 2 por folha**, que a loja pode mudar e completar. O atalho **Tamanhos e cores**, abaixo do título da tela, leva até lá. Para ter o mesmo produto em dois tamanhos, abra as ações da placa (**⋯**) e use **Duplicar em outro tamanho**. O texto da placa vem da aba **Placa** do produto (veja [Cadastrar um produto](#cadastrar-um-produto)): **Editar produto**, nas mesmas ações, abre o produto para corrigir, e a correção vale na hora para todas as placas dele. O **X** tira a placa da lista.

Para mudar várias placas de uma vez, marque a caixa de cada uma, ou a caixa no título da tabela para marcar o grupo todo. Aparece embaixo da lista, sempre à vista na tela, uma barra com **Estilo**, **Tamanho**, **Modelo**, **Perfil** e **Cópias** (digite o número e clique em **Aplicar**), que mudam todas as placas marcadas; quando elas estão diferentes, o campo mostra **Vários**. **Remover** tira as placas marcadas da lista, depois de confirmar, e **Limpar seleção** desmarca todas. Para mudar o grupo inteiro sem marcar nada, use **Alterar o grupo**, ao lado do título do grupo. Uma placa que muda de tamanho vai para o grupo do tamanho novo.

![Lista de placas com duas placas marcadas e a barra para mudar o estilo, o tamanho, o modelo, o perfil e as cópias delas](./imagens/uso/placas-selecao.png)

### Perfis e fontes

Sem nada configurado, as placas saem com as fontes padrão do app. Para usar as fontes da loja (por exemplo, Arial Black ou Cooper Black), envie os arquivos em [Configurações → Fontes](#fontes) e crie um perfil.

O [perfil](#perfil) diz quem está fazendo as placas e com quais fontes. Abaixo do título da tela, **Perfil** mostra o que está em uso (**Escolher perfil**, quando não há um); clique nele para abrir **Configurações** → **Perfil** e trocar ou criar um.

Cada placa que entra na lista, bipada ou por **Adicionar da oferta**, leva uma cópia do perfil escolhido, com o nome e as fontes, e sai com essas fontes na prévia e no PDF, em qualquer computador. O nome do perfil, quando há um, aparece na linha da placa, então dá para saber quem fez cada uma. Para trocar o perfil de placas que já estão na lista, marque-as e escolha outro em **Perfil**, na barra de baixo; **Sem perfil** volta às fontes padrão.

Editar ou excluir um perfil não muda as placas que já estão na lista. Uma placa com uma fonte que foi excluída sai com a fonte padrão.

A **Prévia** mostra uma folha por vez, com **Folha 2 de 5** em cima, as setas para passar de folha e, embaixo, as miniaturas de todas as folhas, para ir direto a uma delas. Ao clicar numa placa da lista, a prévia vai para a folha dela e contorna a placa em azul.

Com **Combinar tamanhos na mesma folha** marcado (o normal), o papel não sobra quando a lista mistura tamanhos: uma placa de meia folha em retrato (210 x 148,5 mm) que fica sozinha divide a folha com duas placas de 4 por folha em paisagem (148,5 x 105 mm), girada de lado, e duas faixas de gôndola de 28 x 5 cm que ficam sozinhas dividem a folha com duas placas de 4 por folha. Vale pelas medidas, não pelo nome: um tamanho que deixa de ter uma dessas medidas sai só nas folhas dele. Nenhuma placa muda de tamanho, e cada uma continua com a linha de corte em volta. Desmarcado, cada tamanho sai nas folhas dele.

Clique em **Salvar** para guardar a lista: na próxima vez, a tela abre com ela, para mudar só os preços. **Imprimir placas** (ou **Salvar e imprimir**, quando há alterações não salvas) abre numa nova aba um PDF com as mesmas folhas da prévia, prontas para imprimir pelo navegador. Uma linha cinza em volta de cada placa mostra onde recortar. Se alguma placa estiver sem preço, o botão leva ao preço que falta.

![Folhas do PDF: a placa da alcatra em paisagem, as faixas de gôndola e duas placas de promoção em retrato](./imagens/uso/placas-pdf.png)

A lista entra no backup, mas não nas ofertas geradas.

## Configurações

### Marca

Em **Configurações** → **Marca**, você muda o nome, o slogan, o Instagram, o logo e os modelos de cores, com a mesma tela da [primeira configuração](#1-primeira-configuração). Clique em **Salvar** no fim. As ofertas já geradas não mudam.

As duas cores do modelo bastam para a maioria das marcas, e o resto da arte sai delas. Quando a marca pede outra combinação (uma cor principal clara, outro amarelo no título), abra **Cores de cada parte** no modelo: ali cada parte da oferta e do aviso tem a sua cor, em **Fundo, destaque e rodapé**, **Logo e Instagram**, **Cartão do produto** e **Etiqueta de preço**. A parte que não for mudada continua seguindo as duas cores do modelo, e a seta ao lado de uma cor mudada a volta ao padrão. Um texto com pouco contraste com o fundo em que fica ganha um aviso, repetido acima de **Cores de cada parte**, porque fica difícil de ler no celular. Os temas de data (Black Friday, Natal e os temas dos avisos) continuam com as cores próprias.

![Modelo da aba Marca com Cores de cada parte aberta e a prévia da oferta](./imagens/uso/configuracoes-marca.png)

### Perfil

Em **Configurações** → **Perfil**, cada pessoa guarda as suas preferências. Clique em **Novo perfil**, escreva o seu nome e escolha:

- **Fonte do texto** (descrição, marca e faixa) e **Fonte dos números** (preço e unidade) das [placas](#perfis-e-fontes). Cada fonte aparece na lista com o próprio desenho.
- **Voz** e **Modelo** da [locução](#gerar-os-áudios-da-locução), se a loja salvou a chave da ElevenLabs. **Padrão da loja** segue o que está em **Configurações** → **Locução**.

![Janela do perfil com o nome, as fontes das placas e a voz da locução](./imagens/uso/configuracoes-perfil.png)

Clique em **Salvar perfil**: ele passa a ser o perfil em uso. Na lista, marque outro perfil para trocar, ou use o lápis e a lixeira para editar e excluir.

O perfil fica guardado só neste navegador: cada pessoa cria o seu no computador que usa, e ele não entra no backup. Ele também vale só para o endereço em que foi criado: quem abre o app por outro endereço não o vê.

### Fontes

Em **Configurações** → **Fontes**, **Escolher arquivo de fonte** envia uma fonte (arquivo TTF, OTF, WOFF ou WOFF2, de até 10 MB) para usar nas [placas](#perfis-e-fontes). O app lê o nome e as medidas de cada letra, para encaixar o texto na placa, e mostra cada fonte com um exemplo. Uma fonte precisa ter todas as letras maiúsculas e os números.

![Aba Fontes com duas fontes enviadas, cada uma com um exemplo](./imagens/uso/configuracoes-fontes.png)

Envie só fontes que a loja tem licença para usar, como as que vêm com o Windows ou foram compradas. Elas ficam guardadas no app, entram no backup e nunca são enviadas para fora dele. A lixeira exclui uma fonte; as placas e os perfis que a usavam passam a sair com a fonte padrão.

### Tamanhos e cores das placas

Em **Configurações** → **Placas**, a loja define os tamanhos e as cores das [placas de preço](#9-placas-de-preço). Clique em **Salvar** no fim.

Em **Tamanhos**, cada tamanho tem um nome, a **Folha** (**Paisagem** ou **Retrato**) e um de dois jeitos de dar o **Tamanho da placa**:

- **Dividir a folha:** a folha A4 é repartida em partes iguais, em **Colunas** e **Linhas**. É como funcionam **Paisagem, 4 por folha** (2 colunas e 2 linhas) e **Retrato, 2 por folha** (1 coluna e 2 linhas).
- **Medidas:** a **Largura** e a **Altura** da placa, em milímetros. O app põe na folha quantas couberem, centralizadas, como na **Faixa de gôndola, 28 x 5 cm**. Use este para a medida exata da gôndola.

Embaixo de cada tamanho aparecem as medidas da placa e quantas cabem por folha. A **Margem** é o espaço entre a borda da placa e o texto (5 mm nos modelos da loja, 2,5 mm na faixa), já que a maioria das impressoras não imprime até a borda. A **Disposição** escolhe entre **Caixa** (texto em cima, preço embaixo) e **Faixa** (texto à esquerda, preço à direita); num tamanho novo, ela segue a proporção da placa até ser escolhida.

**Adicionar tamanho** cria um tamanho novo, e os botões de cada tamanho o sobem, descem, duplicam ou excluem. A ordem é a da tela **Placas** e do PDF. Um tamanho **Em uso** na lista de placas salva não pode ser excluído: mude o tamanho dessas placas antes.

Em **Cores**, cada modelo da [marca](#marca) tem as cores da sua placa (escolha o modelo em **Modelo**, quando há mais de um): **Descrição**, **Marca**, **Fundo da faixa** e **Texto da faixa** da promoção, **Descrição na promoção**, **Preço** e **R$ e unidade**. A cor que não for mudada segue o modelo da marca ou as placas impressas da loja; a seta ao lado de uma cor mudada a volta ao padrão. Uma cor com pouco contraste com o papel ou com a faixa ganha um aviso, porque fica difícil de ler de longe.

A **Prévia** mostra uma folha do tamanho em que você está mexendo, com as cores do modelo escolhido, em **Comum** ou **Promoção**.

### Voz da locução

Em **Configurações** → **Locução**, a loja liga o app à sua conta da [ElevenLabs](https://elevenlabs.io) para [gerar os áudios da locução](#gerar-os-áudios-da-locução):

1. No site da ElevenLabs, crie uma chave de API com permissão para converter texto em fala e para ler as vozes e os modelos. Defina um **limite de créditos** para ela: o app não tem senha, então quem está na rede do mercado pode gerar áudios.
2. Cole a chave em **Chave da API da ElevenLabs** e clique em **Testar conexão**. As vozes e os modelos da conta aparecem nas listas.
3. Escolha a **Voz** e o **Modelo** padrão da loja e clique em **Salvar**. Quem quiser outros escolhe no próprio [perfil](#perfil).

![Aba Locução com a chave salva, a voz e o modelo padrão da loja e a trilha de fundo](./imagens/uso/configuracoes-locucao.png)

O modelo padrão é o Eleven v3. Cada modelo tem um limite de caracteres por áudio, que a tela mostra, e pode ler as marcações de tom de um jeito diferente.

A chave salva não aparece mais na tela. Para parar de usar a ElevenLabs, marque **Remover a chave salva** e salve; os áudios já gerados continuam nas ofertas geradas.

#### Trilhas de fundo

Abaixo da voz, **Trilhas de fundo** guarda as músicas que tocam sob o [comercial completo](#montar-o-comercial-completo). **Enviar trilha** envia um arquivo MP3, WAV, OGG, M4A ou FLAC, de até 80 MB, com pelo menos 30 segundos. Vale enviar a mesma música em mais de um tamanho: o app usa a mais curta em que a locução cabe.

O lápis abre a trilha para mudar o **Nome** e o **Início da voz**, quanto tempo a música toca sozinha antes da locução (9 segundos, ao enviar). Toque a trilha na janela, pause onde a voz deve entrar e clique em **Usar o ponto do player**. A lixeira exclui uma trilha; os comerciais já montados continuam como estão. As trilhas ficam no app, entram no backup e nunca são enviadas para fora dele.

### Sistema da loja

Se o sistema de gestão da loja tem uma API de produtos, o app pode buscar nela o preço do dia de cada produto da oferta. Em **Configurações** → **Sistema da loja**, preencha o **Endereço da API** (por exemplo, `http://192.168.0.10:3333`) e a **Chave da API**, se ela pedir uma. **Testar conexão** diz se o sistema respondeu; depois, clique em **Salvar**.

![Aba Sistema da loja com o endereço e a chave da API](./imagens/uso/configuracoes-sistema-da-loja.png)

Do sistema, o app usa só o preço: descrição, marca, unidade, códigos e foto continuam sendo cadastrados no app. Veja como o preço entra em [Colocar produtos](#colocar-produtos) e em [Salvar](#salvar).

A chave salva não aparece mais na tela; deixe o campo em branco para mantê-la. Para parar de usar o sistema da loja, apague o endereço e salve.

Sem o endereço, **Atualizar preços** e **Conferir oferta** continuam na oferta e dizem o que falta configurar. Se o mercado não usa um sistema com API, marque **Não uso um sistema com API de produtos** e salve, e os dois botões somem.

### Backup

Em **Configurações** → **Backup**, **Baixar backup** baixa num único `.zip` tudo o que o mercado cadastrou: produtos e fotos, oferta, marca e logo, placas e fontes, locução e ofertas geradas. Guarde uma cópia fora do computador do app.

**Restaurar backup** substitui todos os dados do app pelos de um backup. Antes de aplicar, o app mostra o que muda:

![Janela Restaurar este backup com a comparação entre os dados atuais e os do backup](./imagens/uso/backup-restaurar.png)

O passo a passo, inclusive como fazer o backup pelo terminal quando o app não abre, está no [guia de backup](./backup.md).

## Dicas

- **Leitor de código de barras:** todo campo de código aceita o leitor. Ele "digita" o código e aperta Enter, e o app já busca o produto.
- **Vários computadores:** o app pode ser aberto em qualquer computador da rede do mercado (veja a [instalação](./instalacao.md)). Todos veem os mesmos dados, mas evite editar a oferta em dois lugares ao mesmo tempo: o último a salvar substitui o outro.
- **Sem internet:** depois de instalado, o app funciona só com a rede do mercado. Nada é enviado para fora dele, a não ser o texto do roteiro, quando alguém gera os [áudios da locução](#gerar-os-áudios-da-locução), que precisam de internet.
- **Antes de atualizar:** faça um backup e siga o [guia de atualização](./atualizacao.md).
