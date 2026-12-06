# fontes/ — de onde vem cada texto da Biblioteca

Tudo que está em `src/data/ferramentas.json` e `src/data/escopos.json` precisa apontar para um
arquivo desta pasta. É a trilha que permite conferir, atualizar e responder "quem disse isso?".

```
fontes/
  README.md            este arquivo
  inventario.json      gerado por tools/rascunho.mjs --inventario: um registro por arquivo extraído
  drive/<id>.txt       texto bruto de um arquivo do Google Drive, com cabeçalho
  hangar/<slug>.md     texto colado à mão de uma página do Hangar Academy (Google Sites)
  ciep/<slug>.md       documento do CIEP que reformula um escopo, guardado como veio (o hash vai em fontes[])
  ciep/<slug>.txt      texto de um material do CIEP que não está no Drive (ex.: o dashboard de Diagnóstico de Cultura)
  questoes-sabatinas.json  perguntas das sabatinas do trainee aprovadas para o banco do PSGP, com gabarito (seção 8)
  questoes-edital-gerencia.json  perguntas escritas para os conteúdos do edital de gerência, com gabarito (seção 8)
```

## 1. Extrair do Drive

Não há chave de API no repositório e não deve haver. A extração é feita numa sessão do
Claude Code com o conector do Google Drive ligado, lendo cada arquivo do inventário abaixo e
gravando o texto em `fontes/drive/<id>.txt` com este cabeçalho:

```
# id: 16uPvXjSdmn7cvs0udVo13O4xq8cVgpQr
# nome: [CIEP] Metodologia - PMMC.pdf
# mimeType: application/pdf
# dono: carloseduardo@produtivajunior.com.br
# url: https://drive.google.com/file/d/16uPvXjSdmn7cvs0udVo13O4xq8cVgpQr/view
# extraidoEm: 2026-09-07
# uso: ferramenta:pmmc
---
<texto integral, sem resumo>
```

`uso` é `ferramenta:<id>`, `escopo` ou `modelo:<id>`. Planilhas viram texto tabulado.
Para reextrair, gere de novo e compare o `sha256` no `inventario.json`: se mudou, o rascunho
daquela ferramenta precisa ser refeito.

### Arquivos-fonte por ferramenta

| Ferramenta | Metodologia | Modelo padrão / planilha | Dono |
|---|---|---|---|
| PMMC | `16uPvXjSdmn7cvs0udVo13O4xq8cVgpQr` | `1sfzv1hNxzuRhD0NDe9ekpxfNE2EDsqOB` | carloseduardo@ |
| Mapa de Contexto | `1I8J5SrhpVpjwO-jPKVqhQAx7KN6cI6gm` | `161BO5wQ10MHub_X-9ngOWOKkG1pd3ga1` | carloseduardo@ |
| SWOT | `1S9KfYVHM3LDkz8DJLvsn1SJ76GwjX4R8` | `1-Y_mYRGz1ZxiVVAK1_WyMlZFYjUBjGf7`, `1xSiqIc7gthAaUHSa3RBs1_BMoqQMZRAWU7zQg-xBWUw` | gabrielapalma@ |
| 5 Forças de Porter | `1_GkfmjPhdLa2lZl9lH3e5izPDvRJpe1h` | `19FF6AvSQ5YzYieFjahDTW5ShIX9h3qCq`, `1qAOzFsggrbdFxKPkart9UxX7YacHL1AnvCSMKTJLwOY` | gabrielapalma@ / heitorqueiroz@ |
| CPV / Proposta de Valor | `1-gwzQtODVAKuVg9NotuP6UMyYs7Mzexb` | `1QK6lIIWR589W8HG0xWhknAENBw8cwwYD` | laurarodrigues@ |
| Estudo de Segmento | — | checklist `1KcKyCTQceifhm4btNwmzvW43BEFbQ-Kh` | carloseduardo@ |
| Banco de Indicadores | — | planilha `1bvEJGCUH_P8-vDykANXbYY-MMpdFt7d8j6TBDM7Kb2A` | — |

### Arquivos-fonte dos escopos

**Base desde 2026-09-24: `[PPGP 2026] Revisão dos Escopos`** (`fontes/ppgp-2026/revisao-dos-escopos.pdf`).
São 16 slides, um por escopo, cada um com seis quadros: O que estudar · Escopo (as etapas) ·
Cases/Cronogramas · Entregáveis · O que saber · Pontos de risco. O Hangar mostra exatamente esses
os escopos que a Produtiva executa. Quem não está no documento saiu do acervo:

- **Removidos:** Gestão à Vista, PCP e Estruturação de Modelo de Negócio.
- **Fundidos:** Gamificação, Mapeamento de Cultura e DCO + Prosel viraram *Cultura, Gamificação e
  Prosel*, como no slide 5. Os ids antigos ficam em `antigosIds`, e links antigos continuam abrindo o escopo.
- **Novo:** Automação (slide 15).
- **Reformulado:** *Cultura, Gamificação e Prosel* virou *Cultura Organizacional* em 2026-11-30, a partir do
  `[CIEP] Escopo de Cultura` (`fontes/ciep/escopo-de-cultura.md`). O id antigo foi para `antigosIds`.
- **Descontinuado:** EVE (slide 6). A Produtiva não executa mais esse escopo, então ele fica em
  `removidos.descontinuados` do mapa e o `rascunho.mjs --escopos` ignora o slide.

O fluxo tem três passos:

1. `python3 tools/ppgp-extrair.py` gera `fontes/ppgp-2026/revisao-dos-escopos.json`. É uma extração
   **verbatim**, sem correção, com o sha256 do PDF. Exige `pip install pdfplumber`.
2. `fontes/escopos-mapa.json` é a curadoria. Para cada escopo ele guarda:
   - o texto de exibição, com erros de digitação e caixa alta corrigidos (o original fica em `ppgp`);
   - nome, grupo e descrição;
   - as ferramentas da Biblioteca ligadas a cada etapa, entregável e item de estudo;
   - o Cronograma Base no Drive, quando existe.
3. `node tools/rascunho.mjs --escopos` compara o mapa com o PDF, coluna por coluna e na ordem do slide,
   e **recusa** qualquer item a mais, a menos ou alterado sem registro.

**Escopo reformulado pelo CIEP.** Quando o CIEP manda um documento novo para um escopo, ele vai para
`fontes/ciep/` sem edição, e o escopo no mapa ganha o bloco `ciep` (arquivo, data, quem pediu e `colunas`).
As colunas listadas (hoje `etapas` e `entregaveis`) deixam de ser comparadas com o slide e passam a ser conferidas
contra o documento: cada item precisa aparecer nele, igual ou pelo trecho original guardado em `ciep`, e a frente
de cada etapa (`Upsell: <nome> (<duração>)`) precisa ter o nome no documento. As demais colunas continuam
conferidas contra o PPGP. O `verify` confere o hash do documento em `fontes[]`.

Os materiais que o CIEP desenvolveu para esse escopo viraram fichas da Biblioteca (2026-11-30). Formulários e
planilha seguem o padrão de `drive/<id>.txt` (formulário publicado: o id é o do link `forms/d/e/<id>`; nas fichas,
`fontes[].tipo` = `drive-form`), e o dashboard, que é um site, fica em `ciep/dashboard-diagnostico-de-cultura.txt`
(tipo `site`), extraído no modo Demonstração, com dados fictícios:

| Ficha | Material | Fonte |
|---|---|---|
| Diagnóstico de Cultura (formulário + dashboard) | Formulário de Cultura e Dashboard (MVP) | `drive/1FAIpQLSef07…txt`, `ciep/dashboard-diagnostico-de-cultura.txt` |
| Plano de Cargos e Salários (planilha) | [CIEP] Modelo de Planilha de Cargos e Salários | `drive/1KHILz4RAXRwjz3cKaaAalVLghPLNJZTOhnfZFcNyzTc.txt` |
| Pesquisa Demissional | Pesquisa Demissional - Empresa XXX | `drive/1FAIpQLSeB52…txt` |

Em *Cultura Organizacional* o Diagnóstico Organizacional é o projeto principal, e cada upsell é uma frente das
etapas. O documento traz duas versões do Plano de Cargos e Salários: vale a detalhada, com 9 etapas.

Pendências abertas com o CIEP (ficam em `pendencias` de cada escopo):

- O slide de **Custeio e Precificação** repete as colunas Escopo e Entregáveis de Gerenciamento Financeiro.
- O documento marca alguns itens com `*`/`**` sem legenda. O Hangar mostra esses itens com ✱.
- **Cultura Organizacional** (documento do CIEP): Onboarding sem etapas, Plano de Comunicação Interna só em esboço,
  Treinamentos Diversos fora da lista de upsells, uma descrição repetida em Estruturação de Feedbacks e o material de
  Avaliação de Desempenho em andamento. Prosel saiu do escopo na reformulação.
- "Planejamento Financeiro" aparece na coluna Cases do slide 9. O Hangar trata esse item como cronograma, não como cliente.

Arquivos antigos, mantidos só como registro e para os links de cronograma:

| Arquivo | Id | Dono |
|---|---|---|
| Resumão dos escopos (base anterior, substituída pelo PPGP 2026) | `1z773_kmhKUBwtE8kD4EdJIooz4_IgVDe9Vp0Ju0_9L0` | thiagomelo@ |
| Checklist Escopos (ativos × despriorizados — não se aplica mais) | `1jeY1obf5wl2w_LRxfKQhU3mnuj6V6_MJZ8XfV4hXTGE` | thiagomelo@ |
| Cronograma Base — Plano de Marketing | `10VQNiyCgZbuoCLCCoUphE6AM_9Ntg_y-4sprsaopLeQ` | thiagomelo@ |
| Cronograma Base — Mapeamento e modelagem | `13K7E64nP_ReIf-u6WIQ0RUHRwvYxiTGwjYI3Hbxz8TE` | thiagomelo@ |
| Cronograma Base — Gerenciamento financeiro | `1e3Ek0lTrjCMfpRikeOK8pyhVwDvFVbLwf3CfSX2iPJo` | thiagomelo@ |
| Cronograma Base — Pesquisa de Mercado | `1zJV0aRDaxQNZfvHg1C_ABxY4u7TrMF5M-ErMRsHx-30` | thiagomelo@ |
| Cronograma Base — Planejamento estratégico | `1LGez_RtiWpZTHnEmXpETG_xgtiU6TL4nN4CpeXU2vEE` | thiagomelo@ |
| Cronograma Base — Estruturação Comercial | `1HeM7YZv0vgQCTkn6ZOzS11h9jELTGUqkmtaITIOEp10` | thiagomelo@ |
| Cronograma Base — Cultura e Gamificação | `1MzokqJJ0_00xWPRIxRAuoSD_OEo3VAgAcx1sb05kqP4` | thiagomelo@ |
| Cronograma Base — Custeio e Precificação | `1LIe3FcON0dRXcErSfzRFVg-aZTcPUlbe0S2UAf-Unbw` | thiagomelo@ |

### Fora dos escopos da Produtiva (retiradas em 2026-09-24)

Mapa Perceptual, Matriz de Comparativo de Marcas, Matriz Francisco Gracioso, Teoria da Saliência
e Cadeia de Valor saíram do acervo porque não fazem parte dos escopos da Produtiva. Os ids estão em `foraDoEscopo` de
`fontes/ferramentas-mapa.json`, então `rascunho.mjs --ferramentas` não as traz de volta. Os
arquivos extraídos continuam em `fontes/drive/` (e no `inventario.json`) só como registro.

### Sem metodologia no Drive (só aplicação em cliente ou deck de treinamento)

SIPOC, Matriz RACI, Jornada do Cliente, BMC, PCO, FIB, IBACO, MLQ, DCO,
Gamificação, BPMN. Entram na Biblioteca como **"Em construção"**, com `pendencias[]` dizendo
o que falta e para quem pedir. O texto dessas páginas existe só no Hangar (seção 2).

## 2. Colar do Hangar Academy

O Hangar Academy é um Google Sites: publicado em
`https://sites.google.com/produtivajunior.com.br/hangaracademy/início`, edição em
`https://sites.google.com/d/1kvmzQjCYMKkmhyunRMIceHjHQHyaSTyL/edit` (dono heitorqueiroz@).
Testado em 2026-09-15: o proxy da sessão de desenvolvimento bloqueia `sites.google.com` e o Drive
não exporta arquivos do Sites, então a leitura automática não é possível daqui.

**Caminho que funciona (5 minutos, por quem está logado no Google da Produtiva):**

1. Abra a página inicial do site no Chrome, F12 → Console, cole o conteúdo de
   `tools/hangar-extrator.js` e dê Enter. O script percorre todas as páginas do menu, converte em
   Markdown e baixa um único `hangar-academy.txt` (ou copia para a área de transferência).
2. No repositório: `node tools/hangar-importar.mjs ~/Downloads/hangar-academy.txt --por seu@produtivajunior.com.br`.
   Cada página que casa com uma ferramenta do `ferramentas-mapa.json` vira `fontes/hangar/<id>.md`
   com as seções normalizadas; o resto vai para `fontes/hangar/paginas/` para leitura.
3. `node tools/rascunho.mjs --ferramentas` regenera os rascunhos com `origem: hangar:<id>#<seção>`;
   depois aprove e promova (seções 4 e 5).

Se preferir colar à mão, cada página vira um arquivo `fontes/hangar/<id>.md` neste formato:

```markdown
---
url: https://sites.google.com/...
titulo: Business Model Canvas
coladoPor: heitorqueiroz@produtivajunior.com.br
data: 2026-09-10
---

## O que é
...

## Quando usar
...

## Passo a passo
1. ...

## Casos reais
- BMC - Picuí Pizzas (link do Drive)

## Template padrão
- link do Drive
```

Os títulos `##` acima são os que `tools/rascunho.mjs` reconhece. Texto fora deles vai para
`pendencias` do rascunho, não é descartado.

## 3. Gerar rascunho

```bash
node tools/rascunho.mjs --inventario          # atualiza fontes/inventario.json (hash, uso, dono)
node tools/rascunho.mjs pmmc                  # fontes/drive + fontes/hangar → src/data/rascunhos/pmmc.json
node tools/rascunho.mjs --escopos             # PPGP 2026 + escopos-mapa → rascunhos/escopo-*.json (confere contra o PDF)
```

O rascunho tem os mesmos campos de `ferramentas.json` mais:

- `origem` — para cada campo, de onde veio (`drive:<id>#<seção>`, `hangar:<slug>#<seção>`, `manual:<email>`);
- `pendencias[]` — campos que o parser não encontrou. **Campo não encontrado fica `null`; nunca é inventado**;
- `revisao` — `{ "status": "rascunho", "revisor": null, "data": null }`.

Onde o parser não resolver, preencha o JSON à mão e marque `origem[campo] = "manual:<seu e-mail>"`.

## 4. Revisar

Quem revisa é o dono da área (tabela acima). Checklist:

- [ ] nome é o nome oficial da ferramenta no acervo
- [ ] `descricao` e `objetivo` são fiéis ao PDF, não reescritos
- [ ] `passos` estão na ordem do documento
- [ ] `perguntas` estão verbatim
- [ ] cada anexo aponta para o arquivo certo do Drive (`url` abre)
- [ ] `responsavel` tem e-mail real
- [ ] nenhum campo `null` sem entrada correspondente em `pendencias`
- [ ] `categoria` é um dos 5 grupos do Hangar

Ao aprovar, registre pela ferramenta (ela preenche `revisao` com revisor, data e a próxima revisão
em 3 meses):

```bash
node tools/aprovar.mjs pmmc swot --revisor voce@produtivajunior.com.br --nota "Conferido contra o PDF"
node tools/aprovar.mjs --todos --revisor ...        # tudo que está em rascunhos/
```

Se o dono não responder, gabrielapalma@ (dona da pasta CIEP) aprova. A conta institucional
(`produtivajunior@gmail.com`) também pode aprovar; a `nota` diz o que foi conferido.

**Primeira carga (2026-09-15):** os 31 rascunhos de ferramentas e os 20 de escopos foram aprovados
pela conta institucional, a pedido do dono do repositório, após conferência automática contra as
fontes (tipo e categoria na taxonomia, anexos com URL, campos ausentes registrados em `pendencias`).
Os itens "Em construção" (20 em 2026-09-24) continuam com as pendências visíveis na ficha; os donos de área podem
reabrir qualquer revisão editando `revisao.status`.

## 5. Promover

```bash
node tools/promover.mjs pmmc        # exige revisao.status == "aprovado"
node tools/pack.mjs && node tools/verify.mjs
```

`promover` faz o merge por `id` em `ferramentas.json` ou `escopos.json`, ordena e apaga o
rascunho. Para escopos, `fontes/escopos-mapa.json` é a lista oficial: quem não está nele sai de
`escopos.json`, e a ordem segue a do PPGP 2026. `pack` nunca lê `src/data/rascunhos/`, então o bundle só contém conteúdo aprovado.
Para um bundle de pré-visualização com os rascunhos, use `node tools/pack.mjs --com-rascunhos`
(os itens entram com status "Em revisão" e o arquivo vai para `dist/Hangar.preview.html`).

## 6. Cases de projeto

Cases não passam por extração nem por revisão: quem viveu o projeto registra, o CIEP publica.

**Quem cadastra (qualquer membro):**
1. Suba os documentos e o vídeo da equipe numa pasta do Drive `Banco de Cases/<cliente>` com
   acesso "qualquer pessoa da Produtiva" e copie os links. Vídeo pode ser Drive ou YouTube
   (não listado).
2. No Hangar, aba **Cases → Cadastrar case**: projeto, equipe (1 gerente + 2 consultores, e um 3º opcional, com e-mail e
   WhatsApp opcional para o botão "Pergunte a quem fez"), história,
   ferramentas usadas, documentos (link), **foto do projeto** e vídeo (link). **Publicar no meu Hangar**
   salva no seu navegador; **Baixar case (.json)** gera o arquivo.
   - A foto é a capa do case na galeria e na ficha. Arraste o arquivo (JPG/PNG/WebP): o app reduz para
     1600px e grava dentro do JSON (`foto.url` como `data:image/jpeg;base64,…`, ~100–400 KB). Ou cole o
     link de uma imagem no Drive; nesse caso quem abrir precisa ter acesso ao arquivo.
3. Envie o `.json` ao CIEP. Não inclua números sensíveis do cliente (faturamento, margem, nomes de
   funcionários): o case é visto por toda a Produtiva.

**Quem publica (CIEP):**
```bash
node tools/promover.mjs --cases-dir ~/Downloads/cases   # todos os .json da pasta → src/data/cases.json
node tools/pack.mjs && node tools/verify.mjs             # verify checa equipe, links https, foto (≤ 1,5 MB), escopo e ferramentas
```
O case aparece para todos na próxima versão do `dist/Hangar.html`. Quando houver backend, o mesmo
JSON passa a ser gravado direto; ficha e busca não mudam.

## 7. Dono por conteúdo e ritual trimestral

Todo item aprovado tem `responsavel` (dono) e `revisao.proximaRevisao` (3 meses após a aprovação;
`promover.mjs` e `aprovar.mjs` preenchem). Escopos têm dono também (hoje thiagomelo@, dono dos
Cronogramas Base). O painel do CIEP (tela **Cadastrar**) mostra o que venceu e o que vence em 30 dias,
e `node tools/verify.mjs` avisa quando há revisão vencida.

**A cada trimestre (CIEP):**

```bash
node tools/revisao.mjs            # agenda em Markdown, por dono: vencidos e a vencer em 30 dias
node tools/revisao.mjs --tudo     # todas as datas
```

1. Mande a agenda para os donos (o texto já sai pronto para colar).
2. Cada dono confere a fonte: `node tools/rascunho.mjs --inventario` mostra se o hash do arquivo do
   Drive mudou. Se mudou, regenere o rascunho (`node tools/rascunho.mjs <id>`), revise, aprove e
   promova. Se não mudou, basta renovar: `revisao.data` = hoje e `revisao.proximaRevisao` = +3 meses.
3. Cases não têm data de revisão: são registro histórico.

## 8. Perguntas das sabatinas (banco de questões do PSGP)

O banco de questões (`src/data/questoes.json`) vem do baralho Anki do PSGP (`tools/anki-questoes.py`) e de
`fontes/questoes-sabatinas.json`: as 52 perguntas dos temas que mais se repetiram nas sabatinas do trainee de 25.1 a
26.2, escolhidas no relatório "Análise das sabatinas do trainee (25.1 a 26.2)" e aprovadas em 2026-11-30. O arquivo
guarda, por pergunta, a área e o tema do banco, o texto, o gabarito, a recorrência (semestres e sabatinas em que o
tema apareceu), o motivo de entrar e as fichas da Biblioteca que sustentam o gabarito. As planilhas das sabatinas
não ficam no repositório: têm nome e nota dos trainees.

Os gabaritos foram reescritos em 2026-12-01 no formato direto das respostas do Anki (cerca de 500 a 800
caracteres, porque as perguntas têm várias partes), conferidos com os cards do Anki do mesmo tema e com as fichas e
oficinas do Hangar (campo `gabaritos` do arquivo). Por isso não levam mais o aviso de "em validação".

- **Mudar uma pergunta ou um gabarito:** edite `fontes/questoes-sabatinas.json` e rode
  `python3 tools/anki-questoes.py --so-extras` (refaz só essas perguntas no banco, sem precisar do Anki).
- **Reimportar o Anki:** o mesmo script junta as perguntas das sabatinas de novo; os ids delas (q5000000NN) são
  fixos, então o progresso salvo no navegador continua valendo.
- O `verify` falha se o banco e o arquivo divergirem, se faltar a revisão aprovada ou se uma ficha citada não existir.

**Perguntas do edital de gerência** (`fontes/questoes-edital-gerencia.json`, `origem: "edital"`): as que faltavam no
banco para os conteúdos do edital (indicadores de CS, pessoas e liderança, cases e conflitos, cronogramas, serviços da
Produtiva e ferramentas inovadoras), escritas em 2026-12-06 a pedido do responsável pelo Hangar (campo `pedido`), com
gabarito direto e as fichas da Biblioteca que o sustentam. Os temas novos (`temasNovos`) entram nas áreas do banco. Para
mudar uma delas, edite o arquivo e rode `python3 tools/anki-questoes.py --so-extras`, que refaz as dos dois arquivos.
