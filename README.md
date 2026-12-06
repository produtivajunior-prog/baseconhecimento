# Hangar — Produtiva Júnior

Hangar: a base interna de ferramentas, escopos e cases de consultoria da Produtiva Júnior, para uso dos
consultores de projeto.

> **Estado atual:** estrutura reconstruída em dois eixos (Ferramentas × Escopos) e acervo real
> extraído do Drive em **rascunho**, aguardando revisão dos donos de cada área. O bundle oficial
> (`dist/Hangar.html`) só recebe conteúdo aprovado; a prévia com os rascunhos fica em
> `dist/Hangar.preview.html`. Leia [fontes/README.md](fontes/README.md) para revisar e
> promover, e o [DIAGNOSTICO.md](DIAGNOSTICO.md) para o histórico.

---

## Estrutura

```
original/          bundle herdado do MVP, intacto — só histórico
fontes/            de onde vem cada texto (ver fontes/README.md)
  drive/<id>.txt          texto extraído de cada PDF/planilha do Drive, com cabeçalho e hash
  hangar/<slug>.md        páginas do Hangar Academy coladas à mão
  inventario.json         índice dos arquivos extraídos
  ppgp-2026/              [PPGP 2026] Revisão dos Escopos: o PDF (base dos escopos) e a extração verbatim
  ciep/                   documentos do CIEP que reformulam um escopo (hoje: [CIEP] Escopo de Cultura)
  ferramentas-mapa.json   por ferramenta: categoria, anexos (ids do Drive), entradas/saídas, stubs
  escopos-mapa.json       por escopo: texto curado do PPGP, ferramentas por etapa/entregável, cronograma base
src/
  index.html       marcação da interface (sintaxe <sc-if> / <sc-for> do dc-runtime)
  app.js           lógica: class Component extends DCLogic
  tail.html        fechamento do documento
  data/            o acervo, como dado editável
    taxonomia.json          fonte única de tipos, categorias, grupos de escopo, status, cores
    ferramentas.json        ferramentas promovidas (114, com os materiais do CIEP para Cultura: Diagnóstico de Cultura,
                            Plano de Cargos e Salários e Pesquisa Demissional)
    escopos.json            os 15 escopos em execução (PPGP 2026; Cultura reformulado pelo CIEP): estudar, etapas (com ferramentas), entregáveis, saber, riscos, cases
    problemas.json          problemas → ferramentas (tela "Recomendar")
    modelos.json            modelos-padrão (blocos que a IA preenche)
    documento-padrao.json   documento PMMC (10 seções, do PDF oficial)
    produtiva.json          páginas "Como funciona" (áreas, subnúcleos, fluxo comercial) e "Auxílios e reembolsos"
    treinamentos.json       Capacitação › Treinamentos: o de Gestão de Estoque (PTPJ) e as 4 Oficinas de Escopos, em módulos
                            (texto, lista, fórmula, destaque, tabela, exercício com gabarito), teste rápido e slides em PDF
    questoes.json           Capacitação › Questões do PSGP: 427 perguntas do baralho Anki + 52 das sabatinas + 32 do edital, áreas/temas e as 38 figuras (WebP embutido)
    edital-gerencia.json    Capacitação › Edital de Gerência: os 14 conteúdos do edital e que perguntas do banco entram em cada um
    rascunhos/              rascunhos gerados de fontes/, aguardando revisão — NUNCA entram no pack
assets/            logo e fontes; index.json mapeia uuid ↔ arquivo
materiais/        PDFs abertos em /materiais/<arquivo>.pdf: slides dos treinamentos (publicados junto do app)
vendor/            dc-runtime.js, React embutido e o invólucro do bundle
tools/             pack / verify / rascunho / promover / smoke / unpack / ppgp-extrair.py / anki-questoes.py
dist/              artefatos gerados — não editar à mão
```

## Fluxo de trabalho

O distribuível é um HTML único que abre com duplo clique, sem servidor e sem instalação.
Ele é **gerado**, nunca editado direto.

```bash
node tools/pack.mjs                  # src/ + data/ + assets/ → dist/Hangar.html (só conteúdo aprovado)
node tools/pack.mjs --com-rascunhos  # prévia com src/data/rascunhos/ → dist/Hangar.preview.html
node tools/verify.mjs                # valida schema, referências e revisão; prova que dist/ carrega src/data
node tools/smoke.mjs [arquivo]       # abre no Chromium sem rede e navega (exige playwright)
node tools/unpack.mjs                # só para reimportar um bundle de fora
```

**Para trazer conteúdo do acervo** (Drive ou Hangar): siga [fontes/README.md](fontes/README.md) —
extrair → `tools/rascunho.mjs` → revisão do dono → `tools/promover.mjs` → `pack` + `verify`.

**Para corrigir conteúdo já promovido:** edite `src/data/*.json`, mantenha `origem` e `revisao`
coerentes, e rode `pack` + `verify`.

**Para mudar comportamento ou layout:** `src/app.js` e `src/index.html`. Tipos, categorias,
status e cores vêm de `src/data/taxonomia.json`; não crie lista literal no código.

⚠️ Editar `dist/` ou `original/` à mão corrompe o bundle — o template é uma string JSON
escapada dentro do HTML.

### O que o verify garante

`tools/verify.mjs` deixou de comparar com o MVP e passou a validar o acervo:

- **schema** — cada ferramenta e escopo tem os campos certos, com valores de `taxonomia.json`;
  itens do acervo real não podem ter `acessos`, `nota` nem `etapa`; datas em ISO
- **integridade** — `problemas.ids`, `modelos.toolId` e `escopos.etapas[].ferramentas` apontam
  para ferramentas que existem
- **revisão** — nada entra em `ferramentas.json`/`escopos.json` sem `revisao.status = "aprovado"`
  por e-mail `@produtivajunior.com.br`
- **treinamentos e questões** — ids, ferramentas, escopo e case dos treinamentos e gabarito dos testes;
  áreas, temas, ids e figuras das questões do PSGP, sem HTML sobrando no texto
- **round-trip** — o bundle em `dist/` carrega exatamente o que está em `src/data/`
- **assets e markup** — bytes dos assets e a marcação batem com `assets/` e `src/index.html`

Os 13 itens herdados do MVP saíram em 2026-09-15 (`promover.mjs --remover-legado`); campos que a
fonte não tinha ficam `null` com a pendência registrada, e o verify aceita isso.

## Navegação e uso

- **Menu enxuto**: o topo tem só 7 grupos. Os que juntam mais de uma tela mostram uma linha de subabas logo abaixo
  do topo (fixa no computador; no celular rola junto com a página). Ao voltar a um grupo, abre a última subaba usada.

  | Grupo | Subabas (endereço) |
  |---|---|
  | Início | — |
  | Biblioteca | lista e ficha das ferramentas; o Recomendar (estrela do topo) também fica aqui |
  | Escopos | — |
  | Cases | galeria, ficha e cadastro de case |
  | Capacitação | Treinamentos (`#/treinamentos`) · Questões do PSGP (`#/questoes`) · Edital de Gerência (`#/edital-gerencia`) |
  | A Produtiva | Comece aqui (`#/comece`) · Como funciona (`#/produtiva`) · Auxílios e reembolsos (`#/auxilios`) |
  | Cadastrar | Ferramentas e escopos (`#/cadastrar`) · Gerar documentação (`#/docs`) |

  Os grupos ficam em `GRUPOS_NAV` (`src/app.js`); os endereços antigos continuam valendo. No celular, o menu do topo
  rola de lado e a aba do grupo atual é trazida para a área visível.
- **URL acompanha a tela**: `#/biblioteca`, `#/ferramenta/<id>`, `#/escopos`, `#/escopo/<id>`, `#/cases`,
  `#/case/<id>`, `#/cases/novo`, `#/cadastrar`, `#/docs`, `#/recomendar`, `#/treinamentos`, `#/treinamento/<id>/<n>`, `#/questoes`. Dá para compartilhar o link de
  uma ferramenta ou case, usar o botão "voltar" do navegador e recarregar sem perder a tela. Funciona em `file://`.
- **Busca geral** (campo da Biblioteca, lupa do topo ou Enter na busca do Início): procura em todo o Hangar,
  sem acento e sem caixa, com as palavras em qualquer ordem. Lista as ferramentas (as que têm o termo no nome
  primeiro) e, acima delas, os cases, escopos, questões do PSGP, módulos dos treinamentos, termos do glossário, passos do Comece aqui, partes do Como funciona,
  auxílios e problemas do Recomendar que citam o termo, com o trecho onde ele aparece. Cada resultado abre a tela certa.
- **Teclado**: `/` foca a busca da tela; `Esc` fecha a janela de anexos, o resultado da IA e a confirmação; foco visível em todos os controles.
- **Nada some sem perguntar**: remover case, capa, vídeo, modelo-padrão ou bloco da documentação, limpar o
  formulário de case ou o checklist "O que saber" passam por um modal de confirmação (`pedirConfirmacao` em `src/app.js`).
- **Mensagens honestas**: o toast mostra `✓` ou `!` conforme o resultado, dura mais quando o texto é longo e
  diz "salvo neste navegador" sempre que algo ainda não foi publicado; ferramentas criadas no navegador levam o
  selo "Só aqui" na Biblioteca e na ficha. "Esse conteúdo foi útil?" abre um e-mail para o responsável da
  ferramenta com a avaliação e a sugestão; "Baixar" no resultado da IA gera o HTML imprimível da ferramenta preenchida.
- **Comece aqui** (`#/comece`, A Produtiva): trilha do primeiro projeto em seis passos marcáveis (ficam no navegador), as
  ferramentas mapeadas em mais etapas e o glossário. Os termos vêm de `src/data/trilha.json`,
  cada um com `origem`; os marcados `pendente: true` aparecem como "a confirmar" até o CIEP validar.
- **Treinamentos** (`#/treinamentos`, `#/treinamento/<id>/<módulo>`, Capacitação): cursos curtos por escopo, montados a partir
  do Hangar e do Drive. O primeiro é **Gestão de Estoque** (7 módulos, ~1h30), com base no PTPJ de Gestão de Estoque,
  na planilha do Desafio de Gestão de Estoque, no slide do escopo no PPGP 2026, nas fichas da Biblioteca e no case da
  Mídia Digital. Cada módulo tem conteúdo (texto, lista, fórmula, destaque), atalhos para as ferramentas e o case, e um
  teste rápido que corrige na hora e explica a resposta. O módulo da Curva ABC tem um exercício de classificação com
  resolução (cortes 80/90) e o de parâmetros tem a calculadora de estoque de segurança e ponto de pedido. As respostas
  ficam neste navegador (`hangar.treinos`); "Refazer teste" limpa um módulo. Para criar outro treinamento, acrescente
  um item em `src/data/treinamentos.json` (o `verify` confere ids, ferramentas, escopo, case e gabarito das perguntas).

  A lista separa os treinamentos por `grupo`. Em **Oficina de Escopos** (para gerentes e para quem estuda para o PSGP)
  estão as oficinas da Diretoria de Projetos de nov/2026: **Análise de Mercado** (a oficina da área de Estratégia, id
  `oficina-estrategia`, 7 módulos), **Processos** (6), **Finanças** (7) e **Gestão de Estoque** (6). Foram escritas a partir
  do resumo e da transcrição de cada gravação (a de Estoque, dos slides) e conferidas com os slides de cada uma,
  de onde vêm também os exercícios integradores (Distribuidora Luar, Costa Leste e Pavimax) e os clientes fictícios da
  Análise de Mercado. O texto não traz
  nomes de clientes nem de membros. Além dos blocos de sempre, há `tabela` (colunas e linhas) e `exercicio` (enunciado,
  dados em tabela, tarefas e gabarito que só abre em "Ver gabarito", com `gabaritoTabela` opcional). Quem prefere estudar
  pelos slides usa o campo `slides` do treinamento (`{ nome, arquivo: "materiais/<nome>.pdf", paginas, mb }`): a lista
  mostra "Slides (PDF)" e o treinamento mostra "Estudar pelos slides". O PDF fica em `materiais/` e é publicado junto do
  app (`vercel.json` copia para `public/materiais`; o `Dockerfile` copia para o nginx). Hoje há slides no de Gestão de
  Estoque (PTPJ 2026.2) e nas quatro oficinas (sem as páginas de ministrantes e de texto de modelo). O `verify` confere se o arquivo existe, se é PDF e se o tamanho em
  `mb` bate.
- **Questões - Estudo para edital** (`#/questoes`, Capacitação › Questões do PSGP): 511 perguntas para se preparar
  para o Processo Seletivo de Gerentes de Projetos, em 7 áreas (Revisão Geral, Gestão Estratégica, de Projetos,
  Financeira, da Produção, Escopos e Quiz de Leal) e 37 temas. São 427 do baralho Anki que a Produtiva usa, 52 dos temas que mais se repetiram nas sabatinas do
  trainee de 25.1 a 26.2 (`origem: "sabatinas"`, aprovadas em 2026-11-30; a fonte é `fontes/questoes-sabatinas.json`) e
  32 escritas para os conteúdos do edital de gerência que o banco quase não cobria (`origem: "edital"`, selo
  "Edital"; a fonte é `fontes/questoes-edital-gerencia.json`). Três abas:
  - **Banco de questões**: lista no estilo dos bancos de questões de cursinho, 10 por página. Cada questão tem
    número, código (Q + 6 dígitos), área › tema, o selo "Sabatinas" ou "Edital" quando vem de uma dessas fontes e o selo do status; "Ver
    resposta" abre o gabarito (com as figuras do card) e a pessoa marca Errei, Quase ou Acertei. Filtros: área (com os
    temas da área em chips, dá para marcar vários), origem (todas, baralho Anki, sabatinas, novas do edital) e status (todas, não
    respondidas, acertei, quase, errei), com a contagem de cada um e "Limpar filtros".
    Quem acabou de ser marcada continua na tela até mudar um filtro ou a página.
  - **Simulado**: escolhe a área (ou "Só as das sabatinas") e 10, 20 ou 30 perguntas aleatórias, uma por vez, com o
    percentual de acerto no fim.
  - **Meu caderno**: as questões salvas ("Salvar no caderno", em `hangar.questoes.salvas`) e as que estão para revisar
    (errei ou quase).
- **Edital de Gerência** (`#/edital-gerencia`, Capacitação › Edital de Gerência): os 14 conteúdos do edital do PSGP
  (PMBOK, jornada do projeto, Sucesso do Cliente, gerenciamento de projetos, ágil e Scrum, pessoas e liderança, cases e
  conflitos, cronogramas, serviços da Produtiva, gestão estratégica, processos e produção, ferramentas da qualidade,
  gestão financeira e ferramentas inovadoras), cada um com as perguntas do banco que tratam dele. "Ver as N perguntas"
  abre o banco só com elas (com "← Voltar ao edital"); "Simulado deste conteúdo" sorteia 10 e "Simulado do edital",
  20 de todos. O progresso é o mesmo das Questões. Em `src/data/edital-gerencia.json`, cada conteúdo escolhe as
  perguntas por `areas`, `temas` (`área/tema`), `ids`, `excetoTemas` e `exceto`; uma pergunta pode estar em mais de um
  conteúdo. O `verify` confere áreas, temas e ids e se todo conteúdo tem ao menos uma pergunta.

  O progresso fica neste navegador (`hangar.questoes`: 0 = errou, 1 = quase, 2–4 = acertou; "já sabe" = 2+), com
  "Zerar meu progresso" (as salvas continuam). A busca geral também acha as perguntas e abre a questão no banco.
  Para atualizar o banco, exporte de novo o baralho do Anki (Arquivo › Exportar › `.colpkg`, com mídia) e rode
  `python3 tools/anki-questoes.py "ANKI PSGP.colpkg"` (precisa de `pip install zstandard` e do `ffmpeg`): o texto sai
  sem HTML (listas viram "•" e "1.", sublistas recuadas, tabelas de etapas uma por linha), as figuras viram WebP de até
  1000 px e o id de cada pergunta se mantém, então o progresso salvo continua valendo. O mesmo script junta as
  perguntas das sabatinas de `fontes/questoes-sabatinas.json` (reimportar o Anki não as perde); para mudar só uma
  delas, edite esse arquivo e rode `python3 tools/anki-questoes.py --so-extras`. O `verify` confere áreas, temas, ids,
  figuras, se sobrou HTML e se as perguntas das sabatinas no banco são as do arquivo (com revisão aprovada).
- **Como funciona a Produtiva** (`#/produtiva`, A Produtiva): página de boas-vindas com o que é a Produtiva e as áreas
  de atuação (cada uma abre os escopos do grupo), as 5 áreas da empresa com "o que faz" e "procure quando",
  os subnúcleos de Projetos (CIEP, CIT, CS), o caminho do primeiro contato ao projeto (SDR → closer → gerente
  → proposta → execução → CSAT → case) e como o membro é acompanhado. O conteúdo fica em
  `src/data/produtiva.json` e é validado pelo `verify`.
- **Auxílios e reembolsos** (`#/auxilios`, A Produtiva): página própria com o PIPJ (valores por
  cargo, o que entra no cálculo, a fórmula com teto de R$ 300, ajustes e casos especiais, e as regras de uso),
  auxílio-alimentação, reembolso de gasolina (com link da planilha), Uber Business e computadores. Fontes: Guia
  de Benefícios dos Membros e Cálculo do PIPJ (2026); regras de uso do PIPJ e computadores vêm do manual de 2025.
  Os dados ficam em `auxilios` dentro de `src/data/produtiva.json`; cada item pode trocar os títulos das seções
  (`rotuloQuando`, `rotuloPassos`, `rotuloRegras`) e ter um `link`.
- **Escopos** (`#/escopos`): os 15 escopos da Revisão dos Escopos (PPGP 2026) que a Produtiva executa (o EVE foi descontinuado), com busca por entregável, ferramenta,
  cliente ou etapa. Cada escopo tem cinco blocos: o que estudar, o Diagnóstico Inicial, as etapas, os entregáveis e os cases.
  - **Diagnóstico Inicial:** checklist "O que saber" (as marcações ficam no navegador) e os pontos de risco.
  - **Etapas:** mostram as ferramentas da Biblioteca e, em Cultura Organizacional, as frentes: o Diagnóstico
    Organizacional (projeto principal) e cada upsell (feedbacks, cargos e salários, PDIs, lideranças etc.).
  - **Cases:** os projetos que a Produtiva já fez, ligados ao Banco de Cases. O botão "+ ficha" abre o cadastro já preenchido.
  - **Roteiro do Diagnóstico Inicial:** gera a folha para imprimir.
  - **Links antigos:** `#/escopo/gamificacao`, `#/escopo/cultura-gamificacao-prosel` e outros ids de escopos fundidos
    ou renomeados redirecionam para o escopo novo.
- **Foto de capa dos cases**: cada card da galeria de Cases tem o botão "Adicionar capa" / "Trocar capa", e a ficha
  tem "Adicionar/Trocar foto de capa" e "Remover capa". A foto é reduzida no navegador (WebP/JPEG até ~900 KB). Em case
  que só existe neste navegador, ela vai direto para o case; em case já publicado, fica só neste navegador
  (`hangar.capas`) com o aviso para baixar o JSON e enviar ao CIEP.
- **Vídeo dos cases**: a ficha tem "Adicionar vídeo" / "Trocar vídeo" / "Remover vídeo". O arquivo nunca entra no
  Hangar (vídeos passam fácil de 100 MB): sobe no Google Drive ou no YouTube (não listado) e o case guarda só o link,
  embutido na ficha. Só vale para case que ainda está no navegador de quem cadastrou: em case já publicado, o vídeo
  não pode ser trocado nem removido pelo site (só o CIEP altera, no `cases.json`), a não ser pelo "Editar case".
- **Editar case**: a ficha tem "Editar case" (e "Completar case" quando falta algo: documentos, vídeo, foto ou
  resultados). O formulário reabre preenchido (`#/case/<id>/editar`) e "Salvar alterações" atualiza o mesmo case, com o
  mesmo id, mantendo quem cadastrou e registrando quem editou. Dá para cadastrar sem documentos e completar depois.
  Em case já publicado pelo CIEP, a edição fica neste navegador (`edicaoLocal`) no lugar do publicado, com aviso para
  baixar o JSON e enviar ao CIEP, e o botão "Desfazer alterações"; quando o CIEP publica uma versão igual ou mais nova,
  ela volta a valer.
- **Material para a reunião**: na ficha da ferramenta, "Abrir material para imprimir" gera uma página com
  perguntas-chave, o que pedir ao cliente, passo a passo e, quando há modelo em canvas, o canvas em branco.
- **Pergunte a quem fez**: na ficha do case, botões de e-mail e WhatsApp para a equipe, com a mensagem já
  escrita. O WhatsApp é opcional no cadastro.
- **Celular**: menu em segunda linha rolável (a aba atual aparece inteira), subabas que rolam com a página, filtros da Biblioteca e dos Cases atrás de um botão "Filtros",
  grades e formulários em uma coluna. Nada rola na horizontal.

## Revisão do acervo

- `node tools/aprovar.mjs <ids|--todos> --revisor <e-mail>` registra a aprovação de rascunhos (quem, quando,
  próxima revisão em 3 meses). `node tools/promover.mjs --aprovados` leva para o acervo.
- `node tools/revisao.mjs` imprime a agenda do ritual trimestral por dono; o painel do CIEP (tela
  Cadastrar) mostra o que venceu; `verify` avisa. Detalhes em `fontes/README.md`, seção 7.
- Hangar Academy: `tools/hangar-extrator.js` (roda no navegador de quem tem acesso) +
  `node tools/hangar-importar.mjs` trazem as páginas para `fontes/hangar/`. Seção 2 de `fontes/README.md`.

## Publicar na web (Coolify)

O repositório já tem `Dockerfile` + `deploy/nginx.conf`: um nginx que serve `dist/Hangar.html`
como `index.html` (gzip, HTML sem cache, `/healthz` para health check) e os PDFs de `materiais/` em `/materiais/`.

1. No Coolify: **+ New → Application → Public/Private Repository (GitHub)** e escolha
   `produtivajunior-prog/baseconhecimento`, branch `main` (depois do merge do PR).
2. **Build Pack: Dockerfile** (caminho `/Dockerfile`), **porta exposta: 80**.
3. Em **Domains**, informe o domínio (ex.: `https://hangar.seudominio.com.br`); o Coolify emite o HTTPS.
4. **Deploy.** Com o GitHub App do Coolify, cada push na `main` publica sozinho.

Para atualizar o site: edite `src/`, rode `node tools/pack.mjs && node tools/verify.mjs`, faça commit
do `dist/Hangar.html` e dê push. Testar localmente: `docker build -t hangar . && docker run -p 8080:80 hangar`.

### Endereço alternativo (Vercel)

Redes com firewall que bloqueia "Dynamic DNS" (ex.: Wi-Fi da UFRN, FortiGuard) barram o endereço
`*.sslip.io` do Coolify. Por isso o Hangar também é publicado na Vercel (`*.vercel.app`), configurado
em `vercel.json`: sem build de framework, copia `dist/Hangar.html` para `public/index.html` e `materiais/` para
`public/materiais`, com os mesmos cabeçalhos do nginx. O projeto Vercel fica ligado a este repositório e publica sozinho a cada
push na `main` (não precisa de Redeploy manual). Com um domínio próprio (ex.: `hangar.produtivajunior.com.br`)
o sslip deixa de ser necessário.

### Contagem de acessos (Vercel Web Analytics)

No endereço da Vercel o app carrega o script do Vercel Web Analytics (`/_vercel/insights/script.js`,
sem cookies) e conta cada tela como uma página: `/biblioteca`, `/escopos`, `/auxilios`, `/escopo/<id>`
(agrupado como `/escopo/[id]`) etc. A contagem automática fica desligada para o link direto não contar
a Home antes da tela aberta. Os números ficam no painel da Vercel → projeto `hangar-produtiva` → **Analytics**
(visitantes, visualizações, páginas mais vistas, origem, país e dispositivo). É preciso ligar uma vez em
**Analytics → Enable**; até isso, o script responde 404 e nada é contado.

Só os acessos pelo `*.vercel.app` entram. No Coolify e no arquivo local nada é carregado (lá não existe
`/_vercel/insights`). Com domínio próprio na Vercel, ajuste o teste de hostname em `iniciarContagem` (`src/app.js`).

Além das visitas, o app mede o **tempo em cada tela** (só com a aba visível). Como o plano grátis da Vercel
não tem eventos personalizados, o tempo vai como uma visita técnica: caminho `/_tempo/<tela>` e rota
`/_tempo/<faixa>` (3–10 s, 10–30 s, 30 s–1 min, 1–3 min, 3–10 min, 10–30 min, 30 min+). Menos de 3 s não é
enviado. No painel da própria Vercel essas linhas aparecem misturadas; a tela de monitoramento as separa.
Cada visita e cada medição contam um evento no limite de **50 mil eventos/mês** do plano Hobby (ao passar,
a Vercel pausa a contagem até o mês virar) e o histórico guardado é de **1 mês**.

### Tela de monitoramento (só administradores)

`https://hangar-produtiva.vercel.app/#/monitoramento`, pelo botão de gráfico no topo (ao lado da busca). Pede a senha de administrador e mostra:
visitas, visitantes, telas por visitante e tempo médio, com comparação ao período anterior; visitas por dia
(ou por hora) e horário de uso (Brasília); telas mais vistas; tempo médio em cada tela e a distribuição das
durações; fichas de ferramentas, escopos e cases mais abertas (com o nome, não o id); aparelho, origem,
navegador, sistema e país; e quanto do limite de eventos do mês já foi usado. Períodos: 24 h, 7 e 30 dias.
Só conta produção (as prévias de branch ficam fora) e a própria tela de monitoramento não entra na conta.

Os números vêm da função `api/monitoramento.mjs` (Vercel Function), que consulta a API do Web Analytics.
Para ligar, em Vercel → projeto `hangar-produtiva` → **Settings → Environment Variables**, crie (Production):

- `HangarAdmin`: a senha que a diretoria vai usar.
- `HangarMonitoramento`: o código de um token criado em vercel.com/account/settings/tokens com escopo no time `pj`.

Os nomes antigos (`HANGAR_ADMIN_SENHA`, `HANGAR_ANALYTICS_TOKEN`) e as versões em maiúsculas (`HANGAR_ADMIN`,
`HANGAR_MONITORAMENTO`) também funcionam. Quando o token vencer, a tela avisa que ele foi recusado; é só criar
outro e trocar o valor.

Depois de criar ou trocar as variáveis, faça um **Redeploy** do último deploy de produção. A senha fica só na
aba aberta (sessionStorage) e é conferida no servidor; senha errada espera ~1 s antes de responder.
`node tools/api-test.mjs` testa a função sem rede.

## Limitações conhecidas

| | |
|---|---|
| ✅ **React via unpkg.com** | **Resolvido.** O `dc-runtime` baixava React de CDN em runtime; sem internet a página renderizava o template cru, com `{{ item.nome }}` visível na tela. React 18.3.1 agora vai embutido no bundle, carregado antes do runtime. Verificado em Chromium com o unpkg inacessível. |
| 🔴 **`window.claude.complete`** | Só existe quando o Hangar roda dentro do Claude (claude.ai). No Coolify e no HTML baixado, **as funcionalidades de IA (Criar com IA, Modelo-padrão, Gerar documentação e Aplicar ferramenta) não funcionam**; o app avisa isso com clareza nos quatro pontos (inclusive "Gerar preenchida", corrigido em 2026-10-09) em vez de pedir para "tentar de novo". Exige backend. O "Modelo-padrão" só envia o nome do arquivo à IA, não o conteúdo do anexo, e a tela diz isso. |

Além disso: o que cada membro cadastra (ferramentas, documentação, modelos-padrão, cases, rascunhos) fica só no navegador dele até o CIEP publicar; não há login; e os anexos das ferramentas são links do Drive.

> Ruído esperado no console em `file://`: `dc-runtime.js:154` faz `fetch(location.href)` para
> recarregar o template (recurso de editor). É bloqueado por CORS, já tratado pelo `.catch()`
> do próprio runtime, e não afeta o funcionamento.

Detalhes e o resto do inventário no [DIAGNOSTICO.md](DIAGNOSTICO.md).

## Próximos passos

1. **Completar os 20 itens "Em construção"**: são as ferramentas sem PDF de metodologia no Drive
   (BMC, BPMN, SIPOC, RACI, Jornada, PCO, IBACO, FIB, MLQ, DCO, Gamificação, n8n…). O caminho mais curto é
   trazer as páginas do Hangar Academy com `tools/hangar-extrator.js` + `node tools/hangar-importar.mjs`
   (seção 2 de `fontes/README.md`) e regerar os rascunhos.
2. **Donos de área revisam a primeira carga**: as 27 ferramentas (2026-09-15) e os 15 escopos do PPGP 2026 (2026-09-24)
   foram aprovados pela conta institucional; cada dono confere os da sua área na próxima revisão (`node tools/revisao.mjs`).
3. **Pendências do PPGP 2026** com o CIEP: o significado dos itens marcados com ✱, o slide de Custeio e
   Precificação (que repete o de Gerenciamento Financeiro) e as pendências do novo escopo de Cultura (Onboarding sem
   etapas, Plano de Comunicação Interna em esboço, cronograma base da versão nova). Ver `fontes/README.md`.
4. **Glossário**: o CIEP confirma os termos "a confirmar" em `src/data/trilha.json`.

Fora do escopo desta reconstrução e ainda abertos: backend para a IA, persistência, login e
o aviso de LGPD no campo "Insumos do projeto" (ver DIAGNOSTICO.md §9 e §11).
