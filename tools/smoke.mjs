#!/usr/bin/env node
/**
 * smoke.mjs — abre o bundle num Chromium de verdade, sem rede, e prova que ele funciona.
 *
 *   node tools/smoke.mjs                       dist/Hangar.html
 *   node tools/smoke.mjs dist/Hangar.preview.html
 *
 * O que ele garante:
 *   - a página renderiza sem "{{ … }}" cru na tela (o sintoma clássico de runtime que não subiu);
 *   - com unpkg.com bloqueado o app continua (React embutido);
 *   - Cadastrar e Documentação: rascunho, publicação após F5, download do documento e IA indisponível fora do Claude;
 *   - Como funciona a Produtiva: menu, áreas, subnúcleos, fluxo comercial e atalho para os escopos;
 *   - Escopos (PPGP 2026): busca, os 5 blocos do escopo, checklist "O que saber" após F5, roteiro imprimível,
 *     etapa → ferramenta → "Usado em", link antigo redirecionando e "+ ficha" preenchendo o cadastro de case;
 *   - a busca por um termo de dentro dos passos encontra a ferramenta;
 *   - o botão do anexo abre uma URL do Drive numa aba nova;
 *   - Banco de cases: cadastro com foto → publicar → ficha com capa, vídeo e documento → JSON → galeria após recarregar;
 *     capa trocada/removida direto na galeria e na ficha;
 *   - menu enxuto: 7 grupos no topo, subabas em Capacitação/A Produtiva/Cadastrar, última subaba lembrada e celular sem corte;
 *   - Treinamentos (teste rápido, calculadora, Curva ABC) e Questões do PSGP (lista paginada, filtros de área/tema/status,
 *     nota, caderno, simulado, busca, figura);
 *   - screenshot em dist/<nome>-smoke.png (ignorado pelo git).
 *
 * Precisa do pacote playwright (npx playwright@1 …) e de um Chromium; sem os dois, sai com aviso.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, basename, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const alvo = resolve(ROOT, process.argv[2] || 'dist/Hangar.html');
if (!existsSync(alvo)) { console.error(`✗ ${alvo} não existe — rode node tools/pack.mjs`); process.exit(1); }

let chromium;
try { ({ chromium } = await import('playwright')); }
catch { console.error('! playwright não instalado. Rode: npx -y playwright@1 install --with-deps chromium && npm i -D playwright  (ou use o Chromium do ambiente com PLAYWRIGHT_BROWSERS_PATH)'); process.exit(2); }

const falhas = [];
const check = (ok, msg) => { console.log(`${ok ? '✓' : '✗'} ${msg}`); if (!ok) falhas.push(msg); };

const exe = process.env.CHROMIUM_PATH || (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const browser = await chromium.launch({ executablePath: exe });
const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 } });
await ctx.route('**/unpkg.com/**', (r) => r.abort());
const page = await ctx.newPage();
// sem rede no sandbox, uma aba nova cairia em chrome-error://; então só registramos a URL pedida
await page.addInitScript(() => { window.__abertoNoDrive = null; window.open = (u) => { window.__abertoNoDrive = String(u); return null; }; });
const erros = [];
page.on('pageerror', (e) => erros.push(String(e)));
// em file:// o Chromium avisa sobre permissions policy do iframe do vídeo; é ruído, não erro do app.
// "[Report Only] Refused to frame 'https://drive.google.com/'" é o Drive recusando o player embutido quando há rede: aviso do site externo, não erro do app
page.on('console', (m) => { if (m.type() === 'error' && !/fetch|CORS|Failed to load resource|permissions policy|\[Report Only\] Refused to frame/i.test(m.text())) erros.push(m.text()); });

await page.goto(pathToFileURL(alvo).href);
await page.waitForFunction(() => document.body && /Hangar/.test(document.body.innerText) && !document.getElementById('__bundler_loading'), null, { timeout: 15000 }).catch(() => {});
const texto = async () => page.evaluate(() => document.body.innerText);
// Menu agrupado: clica no grupo do topo e, se houver, na subaba (Capacitação › Questões do PSGP, A Produtiva › Auxílios…)
const menu = async (pg, grupo, sub) => {
  await pg.getByRole('button', { name: grupo, exact: true }).first().click(); await pg.waitForTimeout(250);
  if (sub) { await pg.locator('nav.hg-subnav').getByRole('button', { name: sub, exact: true }).click(); await pg.waitForTimeout(300); }
};

check(!/\{\{/.test(await texto()), 'nenhum "{{" cru na tela (runtime subiu sem unpkg)');
check((await page.locator('#__bundler_err').count()) === 0, 'sem painel vermelho de erro do bundle na tela');
check(await page.evaluate(() => document.documentElement.lang === 'pt-BR' && document.documentElement.getAttribute('translate') === 'no' && !!document.querySelector('meta[name="google"][content="notranslate"]')), 'página declara pt-BR e desliga o tradutor (o Chrome não oferece mais traduzir do galego)');
check(/Por escopo|Escopos/.test(await texto()), 'home renderizou a seção "Por escopo"');
check(/por Produtiva Júnior/.test(await page.locator('header').innerText()) && (await page.locator('header svg ellipse').count()) === 1 && (await page.locator('header svg path[d^="M14.5 31V15.2"]').count()) === 1, 'topo mostra a marca do Hangar (hangar com avião + "por Produtiva Júnior")');
check(await page.evaluate(() => { const l = document.querySelector('link[rel="icon"][href^="data:image/svg+xml"]'); return !!l && /width='64'.*height='64'/.test(decodeURIComponent(l.getAttribute('href'))); }), 'favicon do Hangar aplicado no <head>, com tamanho fixo (não corta na aba)');

// ---- Menu enxuto: 7 grupos no topo; subabas só em Capacitação, A Produtiva e Cadastrar ----
{
  const topo = await page.evaluate(() => [...document.querySelectorAll('header nav.hg-nav button')].map((b) => b.textContent.trim()));
  check(JSON.stringify(topo) === JSON.stringify(['Início', 'Biblioteca', 'Escopos', 'Cases', 'Capacitação', 'A Produtiva', 'Cadastrar']), `menu do topo tem só os 7 grupos (${topo.join(' | ')})`);
  check((await page.locator('nav.hg-subnav').count()) === 0, 'na Home não aparece linha de subabas');
  await menu(page, 'A Produtiva');
  const subs = await page.evaluate(() => [...document.querySelectorAll('nav.hg-subnav button')].map((b) => b.textContent.trim()));
  check(/#\/comece$/.test(await page.evaluate(() => location.hash)) && JSON.stringify(subs) === JSON.stringify(['Comece aqui', 'Como funciona', 'Auxílios e reembolsos']),
    `"A Produtiva" abre o Comece aqui com as subabas Comece aqui, Como funciona e Auxílios (${subs.join(' | ')})`);
  await page.locator('nav.hg-subnav').getByRole('button', { name: 'Auxílios e reembolsos', exact: true }).click(); await page.waitForTimeout(250);
  await menu(page, 'Biblioteca'); await menu(page, 'A Produtiva');
  check(/#\/auxilios$/.test(await page.evaluate(() => location.hash)) && await page.evaluate(() => (document.querySelector('nav.hg-subnav button[aria-current="page"]') || {}).textContent === 'Auxílios e reembolsos'),
    'voltar ao grupo reabre a última subaba usada (Auxílios) e marca a subaba atual');
  await menu(page, 'Cadastrar');
  check(/#\/cadastrar$/.test(await page.evaluate(() => location.hash)) && (await page.locator('nav.hg-subnav button').count()) === 2, '"Cadastrar" junta o cadastro e a geração de documentação');
  await page.evaluate(() => { location.hash = '#/questoes'; }); await page.waitForTimeout(300);
  check(await page.evaluate(() => (document.querySelector('header nav.hg-nav button[aria-current="page"]') || {}).textContent === 'Capacitação'), 'link antigo #/questoes abre dentro de Capacitação (grupo marcado no topo)');
  await page.evaluate(() => { location.hash = '#/'; }); await page.waitForTimeout(300);
  // celular: o menu rola de lado e a aba do grupo atual aparece inteira; nada rola na horizontal
  const pCel = await ctx.newPage(); await pCel.setViewportSize({ width: 390, height: 844 });
  await pCel.goto(pathToFileURL(alvo).href + '#/auxilios'); await pCel.waitForTimeout(1200);
  const cel = await pCel.evaluate(() => { const nav = document.querySelector('header nav.hg-nav'); const b = nav.querySelector('button[aria-current="page"]');
    const n = nav.getBoundingClientRect(), r = b.getBoundingClientRect(); return { label: b.textContent.trim(), ok: r.left >= n.left - 1 && r.right <= n.right + 1, over: document.documentElement.scrollWidth - innerWidth }; });
  check(cel.label === 'A Produtiva' && cel.ok && cel.over <= 0, `celular: aba do grupo atual visível no menu e sem rolagem lateral (${JSON.stringify(cel)})`);
  await pCel.close();
}

// Como funciona a Produtiva: menu → página com as 5 áreas, subnúcleos, fluxo comercial → área de atuação abre Escopos
await menu(page, 'A Produtiva', 'Como funciona');
await page.waitForTimeout(300);
{
  const t = await texto();
  check(/#\/produtiva$/.test(await page.evaluate(() => location.hash)) && /Como funciona a Produtiva/.test(t), 'página "Como funciona a Produtiva" abriu pelo menu (#/produtiva)');
  check(['Gestão de Pessoas', 'Vice-presidência', 'Presidência', 'Marketing', 'Projetos'].every((x) => t.includes(x)) && ['CIEP', 'CIT', 'CSAT'].every((x) => t.includes(x)), 'página mostra as 5 áreas e os subnúcleos de Projetos');
  check(/SDR/.test(t) && /Closer/.test(t) && /Cronograma/.test(t) && /Proposta/.test(t), 'fluxo do primeiro contato ao projeto aparece (SDR → closer → gerente → proposta)');
  check(/auxílios e reembolsos dos membros/.test(t) && !/Reembolso de gasolina|Rotina-pj|Uber Business/.test(t), 'Como funciona não traz mais o bloco de auxílios (só a Vice-presidência cita que paga)');
  // Auxílios e reembolsos virou página própria: atalho da Como funciona, item do menu e F5 em #/auxilios
  await page.getByRole('button', { name: 'Auxílios e reembolsos ›' }).first().click(); await page.waitForTimeout(300);
  const ta = await texto();
  check(/#\/auxilios$/.test(await page.evaluate(() => location.hash)) && /Auxílios e reembolsos/.test(ta), 'atalho da Como funciona abre a página "Auxílios e reembolsos" (#/auxilios)');
  check(['PIPJ', 'Reembolso de gasolina', 'Uber Business', 'Auxílio-alimentação', 'Computadores da Produtiva', 'Rotina-pj', 'Caju', 'regra da quinzena', 'R$ 300', 'Máximo de R$ 300 por saída'].every((x) => ta.includes(x)) && !/R\$ 400/.test(ta) && !/Flash/i.test(ta) && !/As \d+ áreas/.test(ta), 'página de auxílios traz PIPJ, gasolina, Uber, alimentação (cartão Caju, sem Flash) e computadores, sem o resto da Como funciona');
  await page.reload(); await page.waitForTimeout(500);
  check(/A FÓRMULA, PASSO A PASSO|A fórmula, passo a passo/.test(ta) && /PIPJ — como usar/.test(ta) && (await page.locator('a[href*="1p4BvRj0iicLKCzgE_6DwcCi_uUeUBp1Pp8eBe5JWJlc"][target="_blank"]').count()) === 1, 'Auxílios: PIPJ com a fórmula e as regras de uso, e link da planilha de gasolina');
  check(/#\/auxilios$/.test(await page.evaluate(() => location.hash)) && /Reembolso de gasolina/.test(await texto()), 'F5 em #/auxilios volta para a página de auxílios');
  await page.evaluate(() => { location.hash = '#/'; }); await page.waitForTimeout(300);
  await menu(page, 'A Produtiva', 'Auxílios e reembolsos');
  check(/#\/auxilios$/.test(await page.evaluate(() => location.hash)), 'item "Auxílios" do menu abre a página');
  await page.getByRole('button', { name: 'Ir para Como funciona' }).click(); await page.waitForTimeout(300);
  await page.locator('main article', { hasText: 'Gestão da Tecnologia' }).first().click(); await page.waitForTimeout(400);
  check(/#\/escopos$/.test(await page.evaluate(() => location.hash)) && /Automação/.test(await texto()), 'área de atuação "Gestão da Tecnologia" abre a tela Escopos');
}

// Cadastrar (manual) e Documentação: rascunho, publicação que sobrevive ao F5, download real e IA indisponível fora do Claude
await page.evaluate(() => { location.hash = '#/cadastrar'; }); await page.waitForTimeout(400);
await page.getByRole('button', { name: 'Preencher manualmente' }).click(); await page.waitForTimeout(200);
await page.getByPlaceholder('Ex.: Matriz de Priorização GUT').last().fill('Ferramenta Smoke');
await page.getByPlaceholder('Uma frase que resume o que é e para que serve').fill('Criada pelo smoke.');
await page.getByRole('button', { name: 'Salvar rascunho' }).click(); await page.waitForTimeout(200);
await page.reload(); await page.waitForTimeout(1200);
await page.getByRole('button', { name: 'Preencher manualmente' }).click(); await page.waitForTimeout(200);
check((await page.getByPlaceholder('Ex.: Matriz de Priorização GUT').last().inputValue()) === 'Ferramenta Smoke', 'Cadastrar: "Salvar rascunho" guarda o formulário e ele volta depois do F5');
await page.getByRole('button', { name: 'Publicar conteúdo' }).click(); await page.waitForTimeout(1500);
await page.reload(); await page.waitForTimeout(1200);
check(/#\/ferramenta\/novo-/.test(await page.evaluate(() => location.hash)) && /Ferramenta Smoke/.test(await texto()), 'Cadastrar: conteúdo publicado abre a página e continua depois do F5');
await menu(page, 'Cadastrar', 'Ferramentas e escopos');
await page.getByRole('button', { name: 'Criar com IA' }).click(); await page.waitForTimeout(200);
await page.getByPlaceholder(/Cole aqui o material/).fill('A matriz GUT prioriza problemas por gravidade, urgência e tendência.');
await page.locator('main button', { hasText: /Gerar/ }).first().click(); await page.waitForTimeout(400);
check(/só funciona quando o Hangar é aberto dentro do Claude/.test(await texto()), 'Cadastrar com IA fora do Claude explica que a IA não está disponível');
await menu(page, 'Cadastrar', 'Gerar documentação'); await page.waitForTimeout(150);
await page.getByRole('button', { name: 'Baixar' }).click(); await page.waitForTimeout(300);
{
  const dl = await page.evaluate(() => window.__hangarUltimoDownload);
  check(!!dl && /\.html$/.test(dl.nome) && /Process Map Model Canvas/.test(dl.json) && /Perguntas-chave/.test(dl.json), `Documentação: "Baixar" gera o documento em HTML (${dl ? dl.nome : 'nada'})`);
}
await page.getByRole('button', { name: 'Salvar na biblioteca' }).click(); await page.waitForTimeout(1400);
await page.reload(); await page.waitForTimeout(1200);
check(/#\/ferramenta\/doc-/.test(await page.evaluate(() => location.hash)) && /Process Map Model Canvas/.test(await texto()), 'Documentação: "Salvar na biblioteca" cria o item e ele continua depois do F5');
await page.evaluate(() => { localStorage.removeItem('hangar.extra'); localStorage.removeItem('hangar.formRascunho'); location.hash = '#/'; }); await page.reload(); await page.waitForTimeout(1200);

// Escopos (PPGP 2026) → busca → escopo em 5 blocos → checklist → roteiro → etapa → ferramenta
await page.getByRole('button', { name: 'Escopos', exact: true }).first().click();
await page.waitForTimeout(300);
const temEscopos = !/Nenhum escopo cadastrado/.test(await texto());
check(true, temEscopos ? 'tela Escopos lista escopos' : 'tela Escopos vazia (nenhum escopo promovido ainda) — pulando navegação por etapa');
if (temEscopos) {
  const nCards = await page.locator('main article').count();
  check(/Revisão dos Escopos \(PPGP 2026\)/.test(await texto()) && nCards >= 15, `tela Escopos cita o PPGP 2026 e lista ${nCards} escopos`);
  check(!/Estudo de Viabilidade|\bEVE\b/.test(await texto()), 'EVE (descontinuado) não aparece na tela Escopos');
  check(!/slide \d+/i.test(await texto()), 'cards de Escopos não mostram o número do slide');
  check(!/\d+ cases\b/.test(await page.locator('main').innerText()), 'cards de Escopos não mostram o número de cases');
  const busca = page.getByPlaceholder(/Entregável, ferramenta, cliente/);
  await busca.fill('curva abc'); await page.waitForTimeout(300);
  const achados = await page.locator('main article').count();
  check(achados >= 1 && achados < nCards && /Gestão de Estoque/.test(await texto()), `busca "curva abc" nos escopos filtra para ${achados} escopo(s), com Gestão de Estoque`);
  await busca.fill(''); await page.waitForTimeout(200);

  await page.locator('main article', { hasText: 'Estruturação Comercial' }).first().click();
  await page.waitForTimeout(400);
  const t = await texto();
  check(['O que estudar', 'Diagnóstico Inicial', 'O que saber', 'Pontos de risco', 'Etapas do escopo', 'Entregáveis', 'Cases e cronogramas'].every((x) => t.includes(x)), 'escopo abriu com os 5 blocos (estudar, Diagnóstico Inicial, etapas, entregáveis, cases)');
  check(!/slide \d+/i.test(t) && /Fonte: Revisão dos Escopos \(PPGP 2026\)/.test(t), 'escopo aberto cita a fonte sem número de slide');
  check(!/Projetos já feitos/i.test(t) && !/Projetos já realizados \(\d+\)/i.test(t), 'escopo aberto não mostra o número de cases');
  check(/Culpar a PJ por não vender/.test(t) && /Trópicos Motel/.test(t) && /Matriz de objeções/.test(t), 'risco, case e entregável do slide 2 do PPGP aparecem na tela');

  // checklist "O que saber": marca, conta e sobrevive ao F5
  await page.locator('main [role="checkbox"]').first().click(); await page.waitForTimeout(250);
  check(/1 de \d+ levantados/.test(await texto()), 'marcar uma pergunta de "O que saber" atualiza o contador');
  await page.reload(); await page.waitForTimeout(1200);
  check(/1 de \d+ levantados/.test(await texto()), 'checklist continua marcado depois de recarregar (localStorage)');
  await page.getByRole('button', { name: 'Limpar', exact: true }).first().click(); await page.waitForTimeout(200);
  check(/Desmarcar o checklist\?/.test(await texto()), '"Limpar" do checklist pede confirmação');
  await page.getByRole('button', { name: 'Desmarcar', exact: true }).click(); await page.waitForTimeout(200);
  check(!/1 de \d+ levantados/.test(await texto()), 'confirmar desmarca o checklist');

  // roteiro do Diagnóstico Inicial
  await page.getByRole('button', { name: /Roteiro do Diagnóstico Inicial/ }).click(); await page.waitForTimeout(300);
  {
    const mat = await page.evaluate(() => window.__hangarUltimoMaterial);
    check(!!mat && /roteiro do Diagnóstico Inicial/i.test(mat.html) && mat.html.includes('Culpar a PJ por não vender') && mat.html.includes('Quantas pessoas da equipe comercial'), `roteiro imprimível traz o que saber e os riscos (${mat ? mat.nome : 'nada'})`);
    check(!!mat && !/slide \d+/i.test(mat.html), 'roteiro imprimível não cita número de slide');
    await page.evaluate(() => { window.__abertoNoDrive = null; });
  }

  // etapa → ferramenta → "Usado em"
  const chip = page.locator('main span', { hasText: /^(Baixo|Médio|Alto)$/ });
  if (await chip.count()) {
    await chip.first().click();
    await page.waitForTimeout(300);
    check(/usado em/i.test(await texto()) && /Estruturação Comercial/.test(await texto()), 'ficha da ferramenta abriu a partir da etapa e mostra "Usado em" com o escopo');
  } else check(false, 'Estruturação Comercial sem ferramentas nas etapas');

  // materiais do CIEP: fichas na Biblioteca, ligadas às etapas do escopo de Cultura
  await page.evaluate(() => { location.hash = '#/ferramenta/diagnostico-de-cultura'; }); await page.waitForTimeout(500);
  {
    const dash = page.getByRole('link', { name: 'Abrir site' });
    const url = (await dash.count()) ? await dash.first().getAttribute('href') : null;
    check(/Diagnóstico de Cultura \(formulário \+ dashboard\)/.test(await texto()) && url === 'https://diagnostico-de-cultura.vercel.app/' && /\bFORM\b/.test(await texto()),
      'ficha Diagnóstico de Cultura traz o formulário (FORM) e o dashboard com botão "Abrir site"');
  }
  await page.evaluate(() => { location.hash = '#/escopo/cultura-organizacional'; }); await page.waitForTimeout(500);
  check(/Diagnóstico de Cultura \(formulário \+ dashboard\)/.test(await texto()) && /Plano de Cargos e Salários \(planilha\)/.test(await texto()) && /Pesquisa Demissional/.test(await texto()),
    'etapas de Cultura Organizacional mostram as fichas do diagnóstico, da planilha de cargos e da pesquisa demissional');
  // links antigos de escopo fundido ou renomeado redirecionam; frentes aparecem na linha do tempo
  await page.evaluate(() => { location.hash = '#/escopo/gamificacao'; }); await page.waitForTimeout(500);
  check(/cultura-organizacional/.test(await page.evaluate(() => location.hash)) && /Frente: Diagnóstico Organizacional/i.test(await texto()) && /Frente: Upsell: Gamificação/i.test(await texto()),
    'link antigo #/escopo/gamificacao abre Cultura Organizacional com o diagnóstico e os upsells como frentes');
  await page.evaluate(() => { location.hash = '#/escopo/cultura-gamificacao-prosel'; }); await page.waitForTimeout(500);
  check(/cultura-organizacional/.test(await page.evaluate(() => location.hash)) && /Plano de cargos e salários/i.test(await texto()), 'id anterior do escopo de Cultura redireciona para Cultura Organizacional');

  // "+ ficha" de um projeto já realizado abre o cadastro com cliente e escopo preenchidos
  await page.getByRole('button', { name: '+ ficha' }).first().click(); await page.waitForTimeout(300);
  const cli = await page.locator('main input').first().inputValue();
  check(/cases\/novo/.test(await page.evaluate(() => location.hash)) && cli === 'Spicy', `"+ ficha" abre o cadastro de case com o cliente preenchido (${cli})`);
  await page.getByRole('button', { name: 'Limpar', exact: true }).last().click(); await page.waitForTimeout(200);
  check(/Limpar o formulário\?/.test(await texto()), '"Limpar" do form de case com campo preenchido pede confirmação');
  await page.getByRole('button', { name: 'Cancelar', exact: true }).click(); await page.waitForTimeout(200);
  check((await page.locator('main input').first().inputValue()) === 'Spicy', 'cancelar mantém o que estava preenchido');
  await page.getByRole('button', { name: 'Limpar', exact: true }).last().click(); await page.waitForTimeout(200);
  await page.getByRole('button', { name: 'Limpar', exact: true }).last().click(); await page.waitForTimeout(200);
  check((await page.locator('main input').first().inputValue()) === '', 'confirmar limpa o formulário');
}

// material para a reunião: ficha da primeira ferramenta → abre uma aba (blob:) com o HTML imprimível
await page.getByRole('button', { name: 'Biblioteca', exact: true }).first().click(); await page.waitForTimeout(200);
await page.getByRole('button', { name: 'Abrir', exact: true }).first().click(); await page.waitForTimeout(300);
await page.getByRole('button', { name: 'Abrir material para imprimir' }).first().click(); await page.waitForTimeout(300);
{
  const aba = await page.evaluate(() => window.__abertoNoDrive);
  const mat = await page.evaluate(() => window.__hangarUltimoMaterial);
  const nomeFerr = await page.locator('main h1').first().innerText();
  check(!!aba && /^blob:/.test(aba), 'material da reunião abriu numa aba nova (blob:)');
  check(!!mat && mat.html.includes(nomeFerr.trim()) && /material para a reunião/i.test(mat.html) && /Cliente:/.test(mat.html), `material traz o nome da ferramenta e os campos da reunião (${mat ? mat.nome : 'nada'})`);
  await page.evaluate(() => { window.__abertoNoDrive = null; });
}

// anexo → Drive: procura na Biblioteca a primeira ferramenta com botão "Abrir no Drive"
if (!(await page.getByRole('link', { name: 'Abrir no Drive' }).count())) {
  await page.getByRole('button', { name: 'Biblioteca', exact: true }).first().click();
  await page.waitForTimeout(200);
  const nome = await page.evaluate(() => {
    // no script embutido, o último par "id","nome" antes da primeira "url":"https://d…" é a ferramenta dona do anexo
    const html = document.documentElement.outerHTML; const i = html.search(/"url":"https:\/\/(drive|docs)\.google/);
    if (i < 0) return null;
    const m = [...html.slice(0, i).matchAll(/"id":"([a-z0-9-]+)","nome":"([^"]+)"/g)].pop();
    return m ? m[2] : null;
  });
  if (nome) {
    await page.getByPlaceholder(/Buscar ferramentas, cases/).fill(nome.slice(0, 12));
    await page.waitForTimeout(300);
    await page.getByRole('button', { name: 'Abrir', exact: true }).first().click();
    await page.waitForTimeout(300);
  }
}
{
  // <a href> de verdade: no artifact o window.open não abre para a maioria dos visitantes
  const link = page.getByRole('link', { name: 'Abrir no Drive' }).first();
  if (await link.count()) {
    const url = await link.getAttribute('href'); const alvo = await link.getAttribute('target');
    check(!!url && /^https:\/\/(drive|docs)\.google\.com\//.test(url) && alvo === '_blank', `anexo "Abrir no Drive" é link real para ${url ? url.slice(0, 70) : 'nada'} (nova aba)`);
  } else check(true, 'nenhuma ferramenta com anexo no Drive neste bundle — botão não testado');
}

// busca por termo de dentro de "passos"
await page.getByRole('button', { name: 'Biblioteca', exact: true }).first().click();
await page.waitForTimeout(200);
const passoTermo = await page.evaluate(() => {
  // acha uma palavra pouco comum dentro de um passo de qualquer ferramenta renderizada no bundle
  const m = document.documentElement.outerHTML.match(/"passos":\[\s*"([^"]{20,})"/);
  if (!m) return null;
  const palavras = m[1].split(/\s+/).filter((w) => w.length > 7 && /^[a-zà-ú]+$/i.test(w));
  return palavras[palavras.length - 1] || null;
});
if (passoTermo) {
  const input = page.getByPlaceholder(/Buscar ferramentas, cases/);
  await input.fill(passoTermo);
  await page.waitForTimeout(300);
  check(!/Nada encontrado no Hangar/.test(await texto()), `busca por "${passoTermo}" (palavra de um passo) encontrou resultado`);
} else check(true, 'sem passos no bundle para testar a busca');

// ---- comece aqui: trilha marcável (localStorage) + glossário com busca
await menu(page, 'A Produtiva', 'Comece aqui');
check(/Seu primeiro projeto/i.test(await texto()) && /Glossário/i.test(await texto()), 'tela "Comece aqui" abriu com a trilha e o glossário');
await page.getByTitle('Marcar como feito').first().click(); await page.waitForTimeout(200);
check(/1 de \d/.test(await texto()), 'marcar um passo da trilha atualiza o progresso');
await page.reload(); await page.waitForTimeout(1200);
check(/^#\/comece/.test(await page.evaluate(() => location.hash)) && /1 de \d/.test(await texto()), 'após recarregar, a trilha continua na tela e com o passo marcado');
await page.getByPlaceholder(/Buscar sigla/).fill('rac'); await page.waitForTimeout(250);
check(/\bRAC\b/.test(await texto()) && !/\bPMMC\b.*Process Map/s.test(await texto()), 'busca do glossário filtra os termos');
await page.evaluate(() => { try { localStorage.removeItem('hangar.trilha'); } catch {} });

// ---- banco de cases: cadastrar → publicar (localStorage) → buscar → ficha com vídeo → recarregar → JSON
await page.getByRole('button', { name: 'Cases', exact: true }).first().click();
await page.waitForTimeout(200);
check(/Banco de cases/i.test(await texto()), 'tela Cases abriu');
await page.getByRole('button', { name: /Cadastrar (o primeiro )?case/ }).first().click();
await page.waitForTimeout(200);
const preencher = async (placeholder, valor) => { const el = page.getByPlaceholder(placeholder).first(); await el.fill(valor); };
await preencher('Ex.: Picuí Pizzas', 'Padaria Smoke');
await preencher('Ex.: Alimentação, Contabilidade, Indústria', 'Alimentação');
await preencher('Ex.: Natal/RN', 'Natal/RN');
const escopoSel = page.locator('select').filter({ has: page.locator('option', { hasText: 'Escolha o escopo' }) }).first();
const opcoes = await escopoSel.locator('option').allTextContents();
if (opcoes.length > 2) await escopoSel.selectOption({ index: 1 }); else await preencher('Descreva o escopo', 'Plano de Marketing');
{
  const porteSel = page.locator('select').filter({ has: page.locator('option', { hasText: 'Porte…' }) }).first();
  const nPorte = await porteSel.locator('option').count();
  check(nPorte > 2 && opcoes.length > 3, `cadastro de case: dropdowns de Porte (${nPorte} opções) e Escopo (${opcoes.length} opções) preenchidos`);
  // <select> com <sc-for> dentro some no parser de HTML do Safari/Firefox: a marcação usa <sc-raw-select>
  const marcacao = readFileSync(new URL('../src/index.html', import.meta.url), 'utf8');
  check(!/<select[\s>]/i.test(marcacao), 'src/index.html não usa <select> cru (usa <sc-raw-select>, que sobrevive ao parser do Safari/Firefox)');
}
const nomes = page.getByPlaceholder('Nome', { exact: true }); await nomes.nth(0).fill('Gerente Teste'); await nomes.nth(1).fill('Consultora Um'); await nomes.nth(2).fill('Consultor Dois'); await nomes.nth(3).fill('Consultora Três');
await page.getByPlaceholder('84 99999-0000').nth(0).fill('(84) 99999-0000');
await preencher('O que o cliente precisava e o que a Produtiva entregou.', 'A padaria não sabia o custo de cada produto. Montamos o custeio e o markup por item.');
await preencher(/Processo de pedidos reduzido/, 'Preço dos 12 produtos revisto com margem conhecida');
await preencher('Nome do arquivo', 'Relatório final.pdf');
await preencher('https://drive.google.com/…', 'https://drive.google.com/file/d/1abcDEF/view');
// segundo documento: PDF anexado direto (sem Drive), pelo botão "Anexar PDF"
await page.getByRole('button', { name: '+ Adicionar documento' }).click();
await page.waitForTimeout(150);
await page.getByPlaceholder('Nome do arquivo').nth(1).fill('Proposta.pdf');
await page.getByRole('button', { name: 'Anexar PDF' }).nth(1).click();
await page.waitForTimeout(100);
const PDF_MINIMO = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Size 1/Root 1 0 R>>\n%%EOF', 'utf-8');
await page.locator('#hangar-doc-pdf-1').setInputFiles({ name: 'proposta.pdf', mimeType: 'application/pdf', buffer: PDF_MINIMO });
await page.waitForTimeout(200);
check(/PDF anexado/.test(await texto()), 'anexar PDF direto mostra o chip "PDF anexado" no formulário');
await preencher(/youtu\.be/, 'https://youtu.be/dQw4w9WgXcQ');
await page.waitForTimeout(200);
check((await page.locator('iframe[src*="youtube.com/embed/dQw4w9WgXcQ"]').count()) > 0, 'pré-visualização do vídeo (iframe) apareceu no formulário');
// foto: um PNG mínimo entra pelo input escondido; o app redimensiona no canvas e guarda como JPEG (data URL)
const PNG_1PX = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
await page.locator('#hangar-foto-input').setInputFiles({ name: 'foto.png', mimeType: 'image/png', buffer: PNG_1PX });
await page.waitForSelector('img[alt="Pré-visualização da foto"]', { timeout: 5000 }).catch(() => {});
const fotoPrev = await page.locator('img[alt="Pré-visualização da foto"]').first().getAttribute('src').catch(() => null);
check(!!fotoPrev && /^data:image\/(webp|jpeg);base64,/.test(fotoPrev), 'foto enviada virou pré-visualização WebP/JPEG (data URL) no formulário');
await page.getByPlaceholder('Ex.: Equipe com o gestor na entrega final').fill('Equipe na entrega');
await page.getByText('Seu nome *').locator('..').locator('input').fill('Pessoa do Smoke');
await page.getByRole('button', { name: 'Publicar no meu Hangar' }).click();
await page.waitForTimeout(400);
let t = await texto();
check(/Padaria Smoke/.test(t) && /Equipe do projeto/i.test(t), 'case publicado abriu a ficha');
check((await page.locator('iframe[src*="youtube.com/embed/"]').count()) === 0 && (await page.getByRole('button', { name: 'Assistir ao vídeo' }).count()) === 1, 'ficha mostra a capa do vídeo com play (sem player preto)');
await page.getByRole('button', { name: 'Assistir ao vídeo' }).click(); await page.waitForTimeout(300);
check((await page.locator('iframe[src*="youtube.com/embed/"][src*="autoplay=1"]').count()) === 1, 'clicar na capa abre o player embutido (YouTube com autoplay)');
check(/Relatório final\.pdf/.test(t) && /Abrir no Drive/.test(t), 'ficha lista o documento com botão do Drive');
check(/Consultora Um/.test(t) && /Consultor Dois/.test(t) && /Consultora Três/.test(t), 'ficha mostra a equipe com o 3º consultor (opcional)');
{
  const link = page.getByRole('link', { name: 'Abrir no Drive' }).first();
  check((await link.getAttribute('href')) === 'https://drive.google.com/file/d/1abcDEF/view' && (await link.getAttribute('target')) === '_blank', 'documento do case é link real (<a href>) para o Drive, em nova aba');
}
check(/Proposta\.pdf/.test(t) && /Abrir PDF/.test(t), 'ficha lista o PDF anexado com o rótulo "Abrir PDF"');
{
  await page.getByRole('button', { name: 'Abrir PDF' }).first().click();
  await page.waitForTimeout(200);
  const url = await page.evaluate(() => window.__abertoNoDrive);
  check(!!url && /^blob:/.test(url), `"Abrir PDF" abre um blob: (não um data: bloqueado pelo Chrome) — ${url ? url.slice(0, 24) : 'nada'}`);
  await page.evaluate(() => { window.__abertoNoDrive = null; });
}
check((await page.locator('main img[alt="Padaria Smoke"][src^="data:image/"]').count()) > 0 && /Equipe na entrega/.test(t), 'ficha mostra a foto de capa com a legenda');
check(/Só neste navegador/i.test(t), 'ficha avisa que o case só existe neste navegador');
check(/Pergunte a quem fez/.test(t), 'ficha tem o bloco "Pergunte a quem fez"');
{
  const url = await page.getByRole('link', { name: 'WhatsApp' }).first().getAttribute('href');
  check(!!url && /^https:\/\/wa\.me\/5584999990000\?text=/.test(url) && /Padaria/.test(decodeURIComponent(url)), `link WhatsApp aponta para wa.me com a mensagem do case (${url ? url.slice(0, 48) : 'nada'})`);
}
await page.getByRole('button', { name: 'Baixar case (.json)' }).first().click();
await page.waitForTimeout(200);
const dl = await page.evaluate(() => window.__hangarUltimoDownload);
let caseJson = null; try { caseJson = dl && JSON.parse(dl.json); } catch {}
check(!!caseJson && caseJson.cliente === 'Padaria Smoke' && caseJson.equipe.consultores.length === 3 && caseJson.equipe.consultores[2].nome === 'Consultora Três' && /^case-.*\.json$/.test(dl.nome), `"Baixar case" gerou ${dl ? dl.nome : 'nada'} com JSON válido`);
check(!!caseJson && caseJson.foto && /^data:image\/(webp|jpeg);base64,/.test(caseJson.foto.url) && caseJson.foto.legenda === 'Equipe na entrega', 'JSON do case leva a foto embutida e a legenda');
check(!!caseJson && caseJson.equipe.gerente.whatsapp === '84999990000', 'JSON do case guarda o WhatsApp só com dígitos');
// busca e persistência
await page.reload(); await page.waitForTimeout(1200);
await page.getByRole('button', { name: 'Cases', exact: true }).first().click(); await page.waitForTimeout(200);
await page.getByPlaceholder(/Cliente, segmento, escopo/).fill('smoke');
await page.waitForTimeout(300);
t = await texto();
check(/Padaria Smoke/.test(t) && !/Nenhum case encontrado/.test(t), 'após recarregar, a busca "smoke" encontra o case (localStorage)');
check((await page.locator('article img[alt="Padaria Smoke"]').count()) > 0, 'galeria mostra o case como foto com o nome embaixo');
await page.locator('article img[alt="Padaria Smoke"]').first().click(); await page.waitForTimeout(300);
check(/Equipe do projeto/i.test(await texto()), 'clicar na foto abre a ficha do case');
check(/^#\/case\//.test(await page.evaluate(() => location.hash)), `URL acompanha a tela (${await page.evaluate(() => location.hash)})`);
await page.goBack(); await page.waitForTimeout(400);
check(/Banco de cases/i.test(await texto()) && !/Equipe do projeto/i.test(await texto()), 'botão "voltar" do navegador volta para a lista de cases');
// foto de capa direto da galeria e da ficha, sem abrir o formulário
{
  const card = page.locator('main article', { hasText: 'Padaria Smoke' }).first();
  check((await card.getByRole('button', { name: /Trocar capa/ }).count()) === 1, 'card da galeria com foto oferece "Trocar capa"');
  await page.locator('article img[alt="Padaria Smoke"]').first().click(); await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Remover capa' }).click(); await page.waitForTimeout(200);
  check(/Remover a capa\?/.test(await texto()), '"Remover capa" pede confirmação');
  await page.getByRole('button', { name: 'Remover', exact: true }).click(); await page.waitForTimeout(300);
  check((await page.locator('main img[alt="Padaria Smoke"]').count()) === 0 && /Adicionar foto de capa/.test(await texto()), 'ficha: "Remover capa" tira a foto e oferece "Adicionar foto de capa"');
  await page.getByRole('button', { name: 'Cases', exact: true }).first().click(); await page.waitForTimeout(300);
  await page.getByPlaceholder(/Cliente, segmento, escopo/).fill('smoke'); await page.waitForTimeout(300);
  const card2 = page.locator('main article', { hasText: 'Padaria Smoke' }).first();
  const [fc] = await Promise.all([page.waitForEvent('filechooser'), card2.getByRole('button', { name: /Adicionar capa/ }).click()]);
  await fc.setFiles({ name: 'capa.png', mimeType: 'image/png', buffer: PNG_1PX }); await page.waitForTimeout(800);
  check(/#\/cases$/.test(await page.evaluate(() => location.hash)) && (await page.locator('article img[alt="Padaria Smoke"][src^="data:image/"]').count()) > 0, 'galeria: "Adicionar capa" no card põe a foto sem abrir a ficha');
  await page.reload(); await page.waitForTimeout(1200);
  await page.getByPlaceholder(/Cliente, segmento, escopo/).fill('smoke'); await page.waitForTimeout(300);
  check((await page.locator('article img[alt="Padaria Smoke"][src^="data:image/"]').count()) > 0, 'capa nova continua depois de recarregar (localStorage)');
  // Vídeo num case já cadastrado: remover, adicionar pelo link do Drive (com prévia), sobreviver ao F5 e ir no JSON
  await page.locator('article img[alt="Padaria Smoke"]').first().click(); await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Remover vídeo', exact: true }).click(); await page.waitForTimeout(200);
  check(/Remover o vídeo\?/.test(await texto()), '"Remover vídeo" pede confirmação');
  await page.getByRole('button', { name: 'Remover', exact: true }).click(); await page.waitForTimeout(300);
  check((await page.locator('main iframe').count()) === 0 && (await page.getByRole('button', { name: 'Adicionar vídeo' }).count()) === 1, 'ficha: remover o vídeo oferece "Adicionar vídeo"');
  await page.getByRole('button', { name: 'Adicionar vídeo' }).click(); await page.waitForTimeout(200);
  await page.getByPlaceholder(/drive\.google\.com\/file\/d\/… ou/).fill('drive.google.com/file/d/abc'); await page.getByRole('button', { name: 'Salvar vídeo' }).click(); await page.waitForTimeout(200);
  check(/começando com https:\/\//.test(await texto()), 'link sem https:// é recusado com mensagem clara');
  await page.getByPlaceholder(/drive\.google\.com\/file\/d\/… ou/).fill('https://drive.google.com/file/d/1AtlantisVideo_x/view?usp=sharing');
  await page.getByPlaceholder('Ex.: 6 min').fill('8 min'); await page.waitForTimeout(200);
  check((await page.locator('iframe[src="https://drive.google.com/file/d/1AtlantisVideo_x/preview"]').count()) === 1, 'prévia do vídeo do Drive aparece antes de salvar');
  await page.getByRole('button', { name: 'Salvar vídeo' }).click(); await page.waitForTimeout(300);
  await page.reload(); await page.waitForTimeout(1200);
  check((await page.getByRole('button', { name: 'Assistir ao vídeo' }).count()) === 1 && /Gerente e consultores · 8 min · clique para assistir/.test(await texto()) && /Google Drive/.test(await texto()), 'vídeo novo continua na ficha depois de recarregar (capa com origem e duração)');
  await page.getByRole('button', { name: 'Assistir ao vídeo' }).click(); await page.waitForTimeout(300);
  check((await page.locator('iframe[src="https://drive.google.com/file/d/1AtlantisVideo_x/preview"]').count()) === 1, 'capa do vídeo do Drive abre o player do Drive');
  // Host que bloqueia iframes (CSP, como a prévia no Claude): o player some e a capa vira link para o Drive
  await page.evaluate(() => document.dispatchEvent(new SecurityPolicyViolationEvent('securitypolicyviolation', { blockedURI: 'https://drive.google.com/file/d/x/preview', effectiveDirective: 'frame-src', violatedDirective: 'frame-src', originalPolicy: "frame-src 'none'", disposition: 'enforce', statusCode: 200 }))); await page.waitForTimeout(300);
  check((await page.locator('main iframe').count()) === 0 && (await page.locator('a.hg-poster[href="https://drive.google.com/file/d/1AtlantisVideo_x/view?usp=sharing"][target="_blank"]').count()) === 1 && /abre no Google Drive ↗/.test(await texto()), 'com iframe bloqueado, a capa vira link que abre o vídeo no Drive');
  await page.getByRole('button', { name: /Baixar case/ }).first().click(); await page.waitForTimeout(200);
  const jv = JSON.parse((await page.evaluate(() => window.__hangarUltimoDownload)).json);
  check(jv.video && jv.video.url === 'https://drive.google.com/file/d/1AtlantisVideo_x/view?usp=sharing' && !('videoLocal' in jv), 'JSON do case leva o link do vídeo novo');
  await page.getByRole('button', { name: 'Cases', exact: true }).first().click(); await page.waitForTimeout(300);
}
await page.evaluate(() => { location.hash = '#/biblioteca'; }); await page.waitForTimeout(400);
check(/^Biblioteca/m.test(await texto()) || (await page.getByPlaceholder(/Buscar ferramentas, cases/).count()) > 0, 'mudar o hash na URL troca de tela (#/biblioteca)');
// busca da Biblioteca também mostra os cases relacionados ao termo (só se houver case publicado que bata)
{
  const casosPub = JSON.parse(readFileSync(new URL('../src/data/cases.json', import.meta.url), 'utf8'));
  const casoPub = casosPub.length ? casosPub[0].cliente : null;
  if (casoPub) {
    await page.getByPlaceholder(/Buscar ferramentas, cases/).fill(casoPub); await page.waitForTimeout(400);
    const t = await texto();
    check(/BANCO DE CASES|Banco de cases/.test(t) && t.includes(casoPub), `busca "${casoPub}" na Biblioteca lista o case relacionado`);
    await page.locator('[role="link"]', { hasText: casoPub }).first().click(); await page.waitForTimeout(600);
    check(/#\/case\//.test(await page.evaluate(() => location.hash)), 'clicar no case relacionado abre a ficha do case');
    await page.evaluate(() => { location.hash = '#/biblioteca'; }); await page.waitForTimeout(300);
    await page.getByPlaceholder(/Buscar ferramentas, cases/).fill(''); await page.waitForTimeout(200);
  }
}
// busca geral: a Biblioteca também acha escopos, glossário, Como funciona e Auxílios; palavras em qualquer ordem
{
  const busca = page.getByPlaceholder(/Buscar ferramentas, cases/);
  await busca.fill('gasolina reembolso'); await page.waitForTimeout(400);
  let t = await texto();
  check(/AUXÍLIOS|Auxílios/.test(t) && t.includes('Reembolso de gasolina'), 'busca geral acha o auxílio, com as palavras em outra ordem');
  await busca.fill('mapeamento processos'); await page.waitForTimeout(400);
  t = await texto();
  check(/ESCOPOS|Escopos/.test(t) && t.includes('Processos (Mapeamento e Modelagem)'), 'busca geral lista os escopos relacionados');
  await busca.fill('feedback 360'); await page.waitForTimeout(400);
  t = await texto();
  check(/GLOSSÁRIO|Glossário/.test(t) && /COMO FUNCIONA A PRODUTIVA|Como funciona a Produtiva/.test(t), 'busca geral acha glossário e Como funciona');
  await page.locator('.hg-busca-item', { hasText: 'Feedback 360' }).first().click(); await page.waitForTimeout(500);
  check(/^#\/(comece|produtiva)$/.test(await page.evaluate(() => location.hash)), 'clicar num resultado da busca geral abre a tela certa');
  await page.evaluate(() => { location.hash = '#/biblioteca'; }); await page.waitForTimeout(300);
  await busca.fill('xyzinexistente123'); await page.waitForTimeout(300);
  check(/Nada encontrado no Hangar/.test(await texto()), 'busca geral sem resultado mostra a mensagem certa');
  await busca.fill(''); await page.waitForTimeout(200);
}
await page.keyboard.press('/'); await page.waitForTimeout(100);
check(await page.evaluate(() => document.activeElement && document.activeElement.tagName === 'INPUT'), 'tecla "/" foca a busca');
await page.getByRole('button', { name: 'Cases', exact: true }).first().click(); await page.waitForTimeout(300);
await page.getByPlaceholder(/Cliente, segmento, escopo/).fill('smoke'); await page.waitForTimeout(300);
await page.getByPlaceholder(/Cliente, segmento, escopo/).fill('xyzinexistente'); await page.waitForTimeout(300);
check(/Nenhum case encontrado/.test(await texto()), 'busca sem resultado mostra a mensagem certa');
// remover case: pede confirmação, cancelar mantém, confirmar apaga do localStorage
await page.getByPlaceholder(/Cliente, segmento, escopo/).fill('smoke'); await page.waitForTimeout(300);
await page.locator('article img[alt="Padaria Smoke"]').first().click(); await page.waitForTimeout(300);
await page.getByRole('button', { name: 'Remover case' }).click(); await page.waitForTimeout(200);
t = await texto();
check(/Remover case\?/.test(t) && /Padaria Smoke/.test(t), 'confirmação de remoção mostra o nome do cliente');
await page.getByRole('button', { name: 'Cancelar' }).click(); await page.waitForTimeout(200);
check(!/Remover case\?/.test(await texto()) && /Equipe do projeto/i.test(await texto()), 'cancelar fecha o modal e mantém o case');
await page.getByRole('button', { name: 'Remover case' }).click(); await page.waitForTimeout(200);
await page.getByRole('button', { name: 'Remover', exact: true }).click(); await page.waitForTimeout(300);
t = await texto();
check(/Banco de cases/i.test(t) && !/Equipe do projeto/i.test(t), 'confirmar remoção volta para a lista de cases');
check(/removido deste navegador/i.test(t), 'toast confirma a remoção');
const casesLocaisPos = await page.evaluate(() => { try { return JSON.parse(localStorage.getItem('hangar.casesLocais') || '[]'); } catch { return null; } });
check(Array.isArray(casesLocaisPos) && casesLocaisPos.length === 0, 'case removido some do localStorage');
await page.evaluate(() => { try { localStorage.removeItem('hangar.casesLocais'); } catch {} });

// Cases publicados (cases.json): aparecem para todos e a cópia local com o mesmo id não duplica
{
  await page.evaluate(() => { location.hash = '#/cases'; }); await page.reload(); await page.waitForTimeout(1200); // limpa a busca "smoke" dos passos anteriores
  const nPub = await page.locator('main article').count();
  check(nPub >= 1 && !/Nenhum case ainda/.test(await texto()), `banco de cases mostra os cases publicados (${nPub})`);
  await page.evaluate(() => {
    const c = { id: 'atlantis-divers-2026-automacao', cliente: 'Cópia local', segmento: 'x', resumo: 'x', escopoId: null, escopoNome: 'x', equipe: { gerente: { nome: 'a' }, consultores: [{ nome: 'b' }, { nome: 'c' }] } };
    localStorage.setItem('hangar.casesLocais', JSON.stringify([c]));
  });
  await page.reload(); await page.waitForTimeout(1200);
  check((await page.locator('main article').count()) === nPub && !/Cópia local/.test(await texto()), 'case já publicado não aparece duplicado pela cópia local');
  await page.evaluate(() => { try { localStorage.removeItem('hangar.casesLocais'); } catch {} });
  await page.evaluate(() => { location.hash = '#/case/atlantis-divers-2026-automacao'; }); await page.reload(); await page.waitForTimeout(1200);
  check((await page.getByRole('button', { name: 'Assistir ao vídeo' }).count()) === 1 && (await page.getByRole('button', { name: /Trocar vídeo|Remover vídeo|Adicionar vídeo/ }).count()) === 0, 'case publicado mostra o vídeo, sem opção de trocar ou remover');
  check(/19 mar 2026 – 17 ago 2026/.test(await texto()) && /85 dias úteis/.test(await texto()), 'ficha mostra período com dia e duração em dias úteis');
  check((await page.locator('a[href="https://canva.link/dww8i6wd1qg37rk"][target="_blank"]').count()) === 1 && (await page.locator('a[href="https://canva.link/4tdhdvptj310ieg"][target="_blank"]').count()) === 1
    && (await page.getByRole('link', { name: 'Abrir no Canva' }).count()) === 2 && (await page.getByRole('link', { name: 'Abrir no Drive' }).count()) >= 1, 'case Atlantis lista proposta e apresentação final (Canva) e a pasta de entregas (Drive)');
}

// Editar case: cadastrar agora sem documentos e completar depois, sem criar outro nem apagar o que já estava
{
  await page.evaluate(() => {
    const c = { id: 'loja-edicao-2026-pcp', cliente: 'Loja Edição', segmento: 'Varejo', porte: '', cidade: 'Natal/RN', escopoId: null, escopoNome: 'PCP',
      periodo: { inicio: '2026-02', fim: '2026-05' }, duracaoDias: 40, equipe: { gerente: { nome: 'Gê Rente', email: '', whatsapp: '' }, consultores: [{ nome: 'Con Um', email: '', whatsapp: '' }, { nome: 'Con Dois', email: '', whatsapp: '' }] },
      resumo: 'A loja não sabia o que produzir a cada semana. Montamos o PCP.', desafio: '', solucao: '', resultados: [], aprendizados: [], ferramentas: [], documentos: [], foto: null, video: null,
      depoimentoCliente: '', tags: [], cadastradoPor: { nome: 'Quem Cadastrou', email: '' }, atualizado: '2026-06-01' };
    localStorage.setItem('hangar.casesLocais', JSON.stringify([c]));
    location.hash = '#/case/loja-edicao-2026-pcp';
  });
  await page.reload(); await page.waitForTimeout(1200);
  let tc = await texto();
  check(/Ainda falta: documentos, vídeo da equipe, foto de capa e resultados\./.test(tc) && (await page.getByRole('button', { name: 'Completar case' }).count()) === 1, 'ficha mostra o que ainda falta no case e o botão "Completar case"');
  await page.getByRole('button', { name: 'Editar case' }).click(); await page.waitForTimeout(400);
  check(/#\/case\/loja-edicao-2026-pcp\/editar$/.test(await page.evaluate(() => location.hash)) && /Editar case: Loja Edição/.test(await texto()) && (await page.getByRole('button', { name: 'Salvar alterações' }).count()) === 1,
    '"Editar case" abre o formulário em modo edição (#/case/<id>/editar, botão "Salvar alterações")');
  check((await page.getByPlaceholder('Ex.: Picuí Pizzas').inputValue()) === 'Loja Edição' && (await page.getByPlaceholder('Ex.: Natal/RN').inputValue()) === 'Natal/RN' && (await page.getByPlaceholder('Nome', { exact: true }).nth(1).inputValue()) === 'Con Um',
    'formulário vem preenchido com o que já estava no case');
  await page.reload(); await page.waitForTimeout(1200);
  check(/Editar case: Loja Edição/.test(await texto()), 'F5 no modo edição reabre o formulário do mesmo case');
  await page.getByPlaceholder('Nome do arquivo').first().fill('Relatório final da loja');
  await page.getByPlaceholder('https://drive.google.com/…').first().fill('https://drive.google.com/file/d/LOJA123/view');
  await page.getByRole('button', { name: 'Salvar alterações' }).click(); await page.waitForTimeout(500);
  tc = await texto();
  const locais = await page.evaluate(() => JSON.parse(localStorage.getItem('hangar.casesLocais') || '[]'));
  check(locais.length === 1 && locais[0].id === 'loja-edicao-2026-pcp' && locais[0].documentos.length === 1 && locais[0].resumo.startsWith('A loja não sabia') && locais[0].cadastradoPor.nome === 'Quem Cadastrou',
    `salvar atualiza o mesmo case (mesmo id, sem duplicar), mantém o resto e quem cadastrou (${locais.map((c) => c.id).join(', ')})`);
  check(/Relatório final da loja/.test(tc) && /Ainda falta: vídeo da equipe, foto de capa e resultados\./.test(tc) && /editado por Pessoa do Smoke/.test(tc) && /Alterações salvas/.test(tc),
    'ficha mostra o documento novo, tira "documentos" do que falta e diz quem editou');
  await page.getByRole('button', { name: 'Editar case' }).click(); await page.waitForTimeout(300);
  await page.getByPlaceholder('Ex.: Natal/RN').fill('Mossoró/RN');
  await page.getByRole('button', { name: 'Cancelar edição' }).click(); await page.waitForTimeout(300);
  check(/#\/case\/loja-edicao-2026-pcp$/.test(await page.evaluate(() => location.hash)) && !/Mossoró/.test(await texto()), '"Cancelar edição" volta para a ficha sem salvar');
  await page.evaluate(() => { localStorage.removeItem('hangar.casesLocais'); });

  // Case já publicado pelo CIEP: a edição vale neste navegador até o CIEP publicar o arquivo novo, e dá para desfazer
  await page.evaluate(() => { location.hash = '#/case/atlantis-divers-2026-automacao'; }); await page.reload(); await page.waitForTimeout(1200);
  const resumoOrig = await page.evaluate(() => document.querySelector('main h1 + p').innerText);
  await page.getByRole('button', { name: 'Editar case' }).click(); await page.waitForTimeout(400);
  await page.getByPlaceholder('O que o cliente precisava e o que a Produtiva entregou.').fill('Resumo revisto no smoke: automação de agenda e atendimento da escola de mergulho.');
  await page.getByRole('button', { name: 'Salvar alterações' }).click(); await page.waitForTimeout(500);
  tc = await texto();
  check(/Resumo revisto no smoke/.test(tc) && /Suas alterações neste case só existem neste navegador/.test(tc) && /19 mar 2026 – 17 ago 2026/.test(tc) && /85 dias úteis/.test(tc),
    'editar case publicado mostra a versão nova, avisa que é só neste navegador e preserva as datas com dia');
  check((await page.locator('a[href="https://canva.link/dww8i6wd1qg37rk"]').count()) === 1 && (await page.locator('main img[src^="data:image/"]').count()) > 0, 'edição preserva documentos e foto que já estavam no case');
  await page.evaluate(() => { location.hash = '#/cases'; }); await page.waitForTimeout(400);
  check((await page.locator('main article', { hasText: 'Atlantis' }).count()) === 1, 'case editado não aparece duplicado no banco de cases');
  await page.evaluate(() => { location.hash = '#/case/atlantis-divers-2026-automacao'; }); await page.waitForTimeout(400);
  await page.locator('main').getByRole('button', { name: 'Baixar case (.json)' }).first().click(); await page.waitForTimeout(200);
  const dlEd = await page.evaluate(() => window.__hangarUltimoDownload);
  let jEd = null; try { jEd = JSON.parse(dlEd.json); } catch {}
  check(!!jEd && jEd.id === 'atlantis-divers-2026-automacao' && /Resumo revisto/.test(jEd.resumo) && !('edicaoLocal' in jEd) && !('local' in jEd) && jEd.documentos.length === 3,
    'arquivo do case editado sai com o mesmo id, o resumo novo e sem marcas internas');
  await page.getByRole('button', { name: 'Desfazer alterações' }).click(); await page.waitForTimeout(200);
  await page.getByRole('dialog').getByRole('button', { name: 'Desfazer' }).click(); await page.waitForTimeout(400);
  tc = await texto();
  check(!/Resumo revisto/.test(tc) && tc.includes(resumoOrig.slice(0, 40)) && /#\/case\/atlantis-divers-2026-automacao$/.test(await page.evaluate(() => location.hash)), '"Desfazer alterações" volta o case ao que o CIEP publicou');
  await page.evaluate(() => { localStorage.removeItem('hangar.casesLocais'); });
}

// ---- correções de confiança: cada botão faz o que diz e cada mensagem é verdadeira
{
  // Cadastrar manual: sem dropzone falsa nem barra de passos; publicar sem nome dá toast de erro
  await menu(page, 'Cadastrar', 'Ferramentas e escopos');
  await page.getByRole('button', { name: 'Preencher manualmente' }).click(); await page.waitForTimeout(200);
  let t = await texto();
  check(!/Arraste arquivos/.test(t) && !/Informações básicas/.test(t), 'Cadastrar manual: sem dropzone falsa nem barra de passos fixa');
  check(/Só nome e descrição são obrigatórios/.test(t) && !/Objetivo \*/.test(t), 'Cadastrar manual: só nome e descrição levam asterisco');
  await page.getByPlaceholder('Ex.: Matriz de Priorização GUT').last().fill('');
  await page.getByRole('button', { name: 'Publicar conteúdo' }).click(); await page.waitForTimeout(300);
  check((await page.locator('[data-toast="erro"]').count()) === 1 && /Preencha ao menos nome e descrição/.test(await texto()), 'publicar sem nome mostra toast de erro (ícone "!")');
  // ferramenta criada no navegador leva o selo "Só aqui" na Biblioteca e na ficha; o toast diz que ficou só aqui
  await page.getByPlaceholder('Ex.: Matriz de Priorização GUT').last().fill('Ferramenta Local Smoke');
  await page.getByPlaceholder('Uma frase que resume o que é e para que serve').fill('Criada pelo smoke para testar o selo.');
  await page.getByRole('button', { name: 'Publicar conteúdo' }).click(); await page.waitForTimeout(300);
  check(/salvo neste navegador/.test(await texto()), 'publicar conteúdo avisa que ficou só neste navegador');
  await page.waitForTimeout(1200);
  check(/Só aqui · envie ao CIEP/.test(await texto()), 'ficha da ferramenta local mostra "Só aqui · envie ao CIEP"');
  await page.getByRole('button', { name: 'Biblioteca', exact: true }).first().click(); await page.waitForTimeout(200);
  await page.getByPlaceholder(/Buscar ferramentas, cases/).fill('Ferramenta Local Smoke'); await page.waitForTimeout(400);
  check(/Só aqui/.test(await texto()), 'ferramenta criada no navegador mostra "Só aqui" no card');
  await page.locator('main h3', { hasText: 'Ferramenta Local Smoke' }).first().click(); await page.waitForTimeout(300);
  // "Gerar preenchida" fora do Claude explica que a IA não está disponível (antes dizia "tente de novo")
  await page.getByPlaceholder(/cliente é uma padaria/).fill('Padaria de bairro, 12 funcionários, sem presença digital.');
  await page.getByRole('button', { name: /Gerar preenchida/ }).click(); await page.waitForTimeout(400);
  check(/só funciona quando o Hangar é aberto dentro do Claude/.test(await texto()), 'ficha: "Gerar preenchida" fora do Claude explica que a IA não está disponível');
  // avaliação: só agradece depois de abrir o e-mail
  await page.getByRole('button', { name: 'Útil', exact: true }).click(); await page.waitForTimeout(200);
  t = await texto();
  check(!/Obrigado/.test(t) && /Enviar ao responsável/.test(t), 'avaliar não agradece antes da hora; oferece "Enviar ao responsável"');
  await page.evaluate(() => { window.__abertoNoDrive = null; });
  await page.getByRole('button', { name: 'Enviar ao responsável' }).click(); await page.waitForTimeout(200);
  const mail = await page.evaluate(() => window.__abertoNoDrive || '');
  check(/^mailto:.+subject=.*Hangar/.test(mail) && /Obrigado/.test(await texto()), `"Enviar ao responsável" abre o e-mail com a avaliação (${mail.slice(0, 40)}…)`);
  // com IA (stub): o resultado abre no modal e "Baixar" gera o HTML de verdade
  const pIA = await ctx.newPage();
  await pIA.addInitScript(() => {
    window.open = () => null;
    window.claude = { complete: async () => JSON.stringify({ titulo: 'SWOT Smoke', blocos: [{ titulo: 'Forças', itens: ['Equipe boa', 'Marca forte'] }, { titulo: 'Fraquezas', itens: ['Sem site'] }] }) };
  });
  const errosIA = []; pIA.on('pageerror', (e) => errosIA.push(String(e)));
  await pIA.goto(pathToFileURL(alvo).href + '#/biblioteca'); await pIA.waitForTimeout(1200);
  await pIA.locator('main h3').first().click(); await pIA.waitForTimeout(300);
  await pIA.getByPlaceholder(/cliente é uma padaria/).fill('Padaria de bairro, 12 funcionários, sem presença digital.');
  await pIA.getByRole('button', { name: /Gerar preenchida/ }).click(); await pIA.waitForTimeout(600);
  const tIA = await pIA.evaluate(() => document.body.innerText);
  check(/SWOT Smoke/.test(tIA) && /FORÇAS|Forças/.test(tIA), 'com IA disponível, "Gerar preenchida" abre o resultado no modal');
  await pIA.getByRole('button', { name: 'Baixar', exact: true }).click(); await pIA.waitForTimeout(300);
  const dlIA = await pIA.evaluate(() => window.__hangarUltimoDownload);
  check(!!dlIA && /-preenchida\.html$/.test(dlIA.nome) && /SWOT Smoke/.test(dlIA.json) && /Marca forte/.test(dlIA.json), `"Baixar" do resultado da IA gera o HTML (${dlIA ? dlIA.nome : 'nada'})`);
  await pIA.keyboard.press('Escape'); await pIA.waitForTimeout(200);
  check(!/SWOT Smoke/.test(await pIA.evaluate(() => document.body.innerText)), 'Esc fecha o modal do resultado da IA');
  check(errosIA.length === 0, errosIA.length ? `erros na página com IA: ${errosIA[0]}` : 'página com IA sem erros de JavaScript');
  await pIA.close();
  await page.evaluate(() => { localStorage.removeItem('hangar.extra'); });
}

// Contagem de acessos (Vercel Web Analytics): nada carrega fora da Vercel; lá, cada tela vira uma página contada
check(await page.evaluate(() => !window.va && !document.querySelector('script[src*="_vercel/insights"]')), 'fora da Vercel (arquivo local/Coolify) a contagem de acessos não é carregada');
{
  const pVa = await ctx.newPage();
  const errosVa = []; pVa.on('pageerror', (e) => errosVa.push(String(e)));
  await pVa.route('https://hangar-produtiva.vercel.app/**', (r) => {
    if (r.request().url().includes('/_vercel/insights/script.js')) {
      // dublê do script da Vercel: registra o que a página pediu para contar
      return r.fulfill({ contentType: 'text/javascript', body: `window.__vaAuto = document.currentScript.dataset.disableAutoTrack !== '1'; window.__vaViews = []; window.va = function (t, d) { if (t === 'pageview') window.__vaViews.push(d); }; (window.vaq || []).forEach(function (a) { window.va.apply(null, a); });` });
    }
    return r.fulfill({ contentType: 'text/html', body: readFileSync(alvo, 'utf8') });
  });
  await pVa.goto('https://hangar-produtiva.vercel.app/#/escopo/estruturacao-comercial'); await pVa.waitForTimeout(1500);
  const v1 = await pVa.evaluate(() => ({ auto: window.__vaAuto, views: window.__vaViews }));
  check(v1.auto === false && JSON.stringify(v1.views) === JSON.stringify([{ route: '/escopo/[id]', path: '/escopo/estruturacao-comercial' }]), `na Vercel, o link direto conta só a tela aberta, sem contagem automática duplicada (${JSON.stringify(v1)})`);
  await pVa.getByRole('button', { name: 'Biblioteca', exact: true }).first().click(); await pVa.waitForTimeout(300);
  await pVa.getByRole('button', { name: 'Biblioteca', exact: true }).first().click(); await pVa.waitForTimeout(300);
  const v2 = await pVa.evaluate(() => window.__vaViews.map((x) => x.path));
  check(JSON.stringify(v2) === JSON.stringify(['/escopo/estruturacao-comercial', '/biblioteca']), `trocar de tela conta uma visita por tela, sem repetir (${v2.join(' → ')})`);
  check(errosVa.length === 0, errosVa.length ? `erros na página da Vercel: ${errosVa[0]}` : 'página na Vercel sem erros de JavaScript');
  await pVa.close();
}

// Tempo em cada tela (visita técnica /_tempo/<tela>) e a tela de monitoramento dos administradores
{
  const pM = await ctx.newPage();
  const errosM = []; pM.on('pageerror', (e) => errosM.push(String(e)));
  const pedidosApi = [];
  const fixture = {
    periodo: { dias: 7, desde: '2026-10-21T12:00:00.000Z', ate: '2026-10-28T12:00:00.000Z' },
    total: { visitas: 1234, visitantes: 87 }, anterior: { visitas: 1000, visitantes: 90 },
    serie: Array.from({ length: 8 }, (_, i) => ({ t: `2026-10-${21 + i}T00:00:00.000Z`, visitas: i * 20, visitantes: i * 3 })),
    porHora: Array.from({ length: 24 }, (_, h) => (h === 15 ? 90 : h % 5)),
    paginas: [{ nome: '/biblioteca', visitas: 300, visitantes: 60 }, { nome: '/escopo/estruturacao-comercial', visitas: 120, visitantes: 40 }, { nome: '/ferramenta/porter', visitas: 80, visitantes: 30 }, { nome: '', outros: true, visitas: 5, visitantes: 2 }],
    telas: [{ nome: '/biblioteca', visitas: 300, visitantes: 60 }, { nome: '/escopo/[id]', visitas: 120, visitantes: 40 }, { nome: '/', visitas: 90, visitantes: 70 }, { nome: '', outros: true, visitas: 5, visitantes: 2 }],
    aparelhos: [{ nome: 'desktop', visitas: 900, visitantes: 60 }, { nome: 'mobile', visitas: 334, visitantes: 30 }], navegadores: [{ nome: 'Chrome', visitas: 1000, visitantes: 70 }],
    sistemas: [{ nome: 'Windows', visitas: 700, visitantes: 50 }], paises: [{ nome: 'BR', visitas: 1200, visitantes: 85 }], origens: [{ nome: '', visitas: 800, visitantes: 60 }, { nome: 'chat.whatsapp.com', visitas: 200, visitantes: 20 }],
    tempo: { n: 50, mediaSeg: 95, telas: [{ tela: 'biblioteca', n: 30, mediaSeg: 130 }, { tela: 'escopo', n: 20, mediaSeg: 42 }], faixas: [{ faixa: '3-10s', n: 5 }, { faixa: '10-30s', n: 10 }, { faixa: '30s-1min', n: 15 }, { faixa: '1-3min', n: 12 }, { faixa: '3-10min', n: 6 }, { faixa: '10-30min', n: 2 }, { faixa: '30min+', n: 0 }] },
    usoMes: { eventos: 42000, limite: 50000, desde: '2026-10-01T00:00:00.000Z' },
  };
  await pM.route('https://hangar-produtiva.vercel.app/**', (r) => {
    const url = r.request().url();
    if (url.includes('/_vercel/insights/script.js')) return r.fulfill({ contentType: 'text/javascript', body: `window.__vaViews = []; window.va = function (t, d) { if (t === 'pageview') window.__vaViews.push(d); }; (window.vaq || []).forEach(function (a) { window.va.apply(null, a); });` });
    if (url.includes('/api/monitoramento')) {
      const senha = r.request().headers()['x-hangar-senha']; pedidosApi.push({ url, senha });
      if (senha !== 'senha-do-smoke') return r.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ erro: 'Senha incorreta.' }) });
      const dias = Number(new URL(url).searchParams.get('dias'));
      return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ...fixture, periodo: { ...fixture.periodo, dias } }) });
    }
    return r.fulfill({ contentType: 'text/html', body: readFileSync(alvo, 'utf8') });
  });
  await pM.clock.install();
  await pM.goto('https://hangar-produtiva.vercel.app/#/biblioteca'); await pM.waitForTimeout(1500);
  await pM.clock.fastForward('00:45');
  await pM.getByRole('button', { name: 'Escopos', exact: true }).first().click(); await pM.waitForTimeout(300);
  await pM.clock.fastForward(1500);
  await pM.evaluate(() => { location.hash = '#/auxilios'; }); await pM.waitForTimeout(300);
  await pM.clock.fastForward('00:05');
  await pM.getByRole('button', { name: 'Monitoramento do Hangar (só administradores)' }).click(); await pM.waitForTimeout(500);
  const vistas = await pM.evaluate(() => window.__vaViews.map((v) => v.path + ' ' + v.route));
  check(JSON.stringify(vistas) === JSON.stringify(['/biblioteca /biblioteca', '/_tempo/biblioteca /_tempo/30s-1min', '/escopos /escopos', '/auxilios /auxilios', '/_tempo/auxilios /_tempo/3-10s']),
    `tempo em cada tela vai como visita técnica; menos de 3 s não conta; a tela de monitoramento não entra (${vistas.join(' | ')})`);

  const tM = async () => pM.evaluate(() => document.querySelector('main').innerText);
  check(/Monitoramento do Hangar/.test(await tM()) && (await pM.locator('#mon-senha').count()) === 1 && pedidosApi.length === 0, '#/monitoramento pede a senha antes de buscar qualquer número');
  await pM.locator('#mon-senha').fill('errada'); await pM.getByRole('button', { name: 'Entrar' }).click(); await pM.waitForTimeout(400);
  check(/Senha incorreta/.test(await tM()) && !/1\.234/.test(await tM()), 'senha errada: mostra "Senha incorreta" e nenhum número');
  await pM.locator('#mon-senha').fill('senha-do-smoke'); await pM.locator('#mon-senha').press('Enter'); await pM.waitForTimeout(500);
  const t1 = await tM();
  check(['1.234', '87', '+23% vs período anterior', 'Telas por visitante', '14,2', '1 min 35 s', 'Pico às 15h'].every((x) => t1.includes(x)), 'senha certa: visitas, visitantes, variação, telas por visitante, tempo médio e horário de pico');
  const faltam = ['Estruturação Comercial', 'Porter', 'Escopo aberto', 'Outros', 'Computador', 'Celular', 'Direto (link, favorito)', 'Brasil', '2 min 10 s', '42.000 de 50.000 eventos', 'Perto do limite'].filter((x) => !t1.includes(x));
  check(!faltam.length && !/\/escopo\/|\{\{/.test(t1), `mostra nomes (não ids), telas, tempo por tela, público e o alerta de limite do plano${faltam.length ? ' — faltou: ' + faltam.join(', ') : ''}`);
  await pM.getByRole('button', { name: '30 dias' }).click(); await pM.waitForTimeout(400);
  check(pedidosApi.at(-1).url.endsWith('dias=30') && pedidosApi.at(-1).senha === 'senha-do-smoke', 'trocar o período busca de novo com a senha guardada na aba');
  await pM.reload(); await pM.waitForTimeout(1500);
  check(/1\.234/.test(await tM()), 'F5 na mesma aba não pede a senha de novo');
  await pM.getByRole('button', { name: 'Sair' }).click(); await pM.waitForTimeout(300);
  check((await pM.locator('#mon-senha').count()) === 1 && !/1\.234/.test(await tM()) && await pM.evaluate(() => !sessionStorage.getItem('hangar.adminSenha')), 'Sair esquece a senha e esconde os números');
  check(errosM.length === 0, errosM.length ? `erros no monitoramento: ${errosM[0]}` : 'monitoramento sem erros de JavaScript');
  await pM.close();
}
// ---- Questões do PSGP: banco em lista com filtros (área, temas, status), paginação, nota, caderno, simulado e busca ----
{
  await page.evaluate(() => { localStorage.removeItem('hangar.questoes'); localStorage.removeItem('hangar.questoes.salvas'); location.hash = '#/biblioteca'; }); await page.waitForTimeout(300);
  await menu(page, 'Capacitação', 'Questões do PSGP');
  const achadas = async () => (await page.locator('[data-q-achadas]').innerText()).replace(/\s+/g, ' ');
  check(/#\/questoes$/.test(await page.evaluate(() => location.hash)) && /Questões - Estudo para edital/.test(await texto()) && /Foram encontradas 511 questões/.test(await achadas())
    && /427 do baralho Anki da Produtiva, 52 dos temas que mais se repetem nas sabatinas do trainee e 32 escritas para os conteúdos do edital de gerência/.test(await page.locator('[data-q-intro]').innerText()),
    'Capacitação › Questões abre o banco "Questões - Estudo para edital" com as 511 questões (427 do Anki + 52 das sabatinas + 32 do edital)');
  check((await page.locator('[data-q-item]').count()) === 10 && /Página 1 de 52/.test(await page.locator('[data-q-pag]').innerText()), 'lista mostra 10 questões por página (52 páginas)');
  await page.getByRole('button', { name: 'Próxima ›' }).click(); await page.waitForTimeout(250);
  check((await page.locator('[data-q-item]').first().innerText()).startsWith('11'), 'Próxima leva para a página 2 (questão 11)');
  await page.locator('button[data-q-origem]', { hasText: 'Sabatinas' }).click(); await page.waitForTimeout(200);
  check(/Foram encontradas 52 questões/.test(await achadas()) && (await page.locator('[data-q-selo-sabatina]').count()) === 10
    && /^1\b/.test(await page.locator('[data-q-item]').first().innerText()), 'origem "Sabatinas" mostra as 52 perguntas das sabatinas, com o selo, a partir da página 1');
  await page.locator('button[data-q-origem]', { hasText: 'Baralho Anki' }).click(); await page.waitForTimeout(200);
  check(/Foram encontradas 427 questões/.test(await achadas()) && (await page.locator('[data-q-selo-sabatina]').count()) === 0 && (await page.locator('[data-q-selo-edital]').count()) === 0, 'origem "Baralho Anki" mostra as 427 do Anki, sem selo');
  await page.locator('button[data-q-origem]', { hasText: 'Novas do edital' }).click(); await page.waitForTimeout(200);
  check(/Foram encontradas 32 questões/.test(await achadas()) && (await page.locator('[data-q-selo-edital]').count()) === 10 && (await page.locator('[data-q-selo-sabatina]').count()) === 0,
    'origem "Novas do edital" mostra as 32 perguntas escritas para o edital, com o selo "Edital"');
  await page.getByRole('button', { name: '↺ Limpar filtros' }).click(); await page.waitForTimeout(200);
  check(/Foram encontradas 511 questões/.test(await achadas()) && await page.locator('button[data-q-origem][aria-pressed="true"]').innerText().then((t) => /^Todas/.test(t)), 'Limpar filtros volta para todas as origens');
  await page.locator('select[data-q-area]').selectOption('gestao-da-producao'); await page.waitForTimeout(200);
  await page.locator('button[data-q-tema]', { hasText: 'Gestão de Estoque' }).click(); await page.waitForTimeout(200);
  check(/Foram encontradas 27 questões/.test(await achadas()) && /Gestão da Produção › Gestão de Estoque/.test(await page.locator('[data-q-item]').first().innerText()), 'filtro de área + tema mostra só Gestão de Estoque (17 do Anki + 10 das sabatinas)');
  const q1 = page.locator('[data-q-item]').nth(0), q2 = page.locator('[data-q-item]').nth(1);
  check((await q1.locator('[data-q-resposta]').count()) === 0, 'a resposta começa escondida');
  await q1.getByRole('button', { name: 'Ver resposta' }).click(); await page.waitForTimeout(150);
  check((await q1.locator('[data-q-resposta]').innerText()).length > 5, 'Ver resposta mostra o gabarito');
  await q1.getByRole('button', { name: 'Acertei', exact: true }).click(); await page.waitForTimeout(150);
  await q2.getByRole('button', { name: 'Ver resposta' }).click(); await q2.getByRole('button', { name: 'Errei', exact: true }).click(); await page.waitForTimeout(150);
  check(await q1.locator('[data-q-status-txt]').innerText() === 'Acertei' && await q2.locator('[data-q-status-txt]').innerText() === 'Errei'
    && await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('hangar.questoes') || '{}')).length === 2), 'Acertei/Errei marcam a questão e ficam salvos no navegador');
  await page.locator('button[data-q-status]', { hasText: 'Errei' }).click(); await page.waitForTimeout(200);
  check(/Foram encontradas 1 questão/.test(await achadas()), 'filtro de status "Errei" mostra só a questão errada');
  await page.locator('button[data-q-status]', { hasText: 'Não respondidas' }).click(); await page.waitForTimeout(200);
  check(/Foram encontradas 25 questões/.test(await achadas()), 'filtro "Não respondidas" desconta as já marcadas (25)');
  await page.locator('[data-q-item]').first().locator('button[data-q-salvar]').click(); await page.waitForTimeout(200);
  check((await page.locator('[data-q-item]').count()) === 10, 'questão marcada/salva não some da lista no meio do estudo');
  await page.getByRole('button', { name: 'Meu caderno', exact: true }).click(); await page.waitForTimeout(250);
  check((await page.locator('[data-q-item]').count()) === 1 && /Salva no caderno/.test(await page.locator('[data-q-item]').first().innerText()), 'Meu caderno › Salvas mostra a questão salva');
  await page.getByRole('button', { name: /^Para revisar/ }).click(); await page.waitForTimeout(200);
  check((await page.locator('[data-q-item]').count()) === 1 && await page.locator('[data-q-status-txt]').first().innerText() === 'Errei', 'Meu caderno › Para revisar mostra a questão errada');
  // simulado
  await page.getByRole('button', { name: 'Simulado', exact: true }).click(); await page.waitForTimeout(200);
  await page.getByRole('button', { name: '10', exact: true }).click(); await page.getByRole('button', { name: 'Começar simulado' }).click(); await page.waitForTimeout(200);
  check(/Questão 1 de 10/.test(await page.locator('[data-q-pos]').innerText()), 'simulado de 10 começa na questão 1 de 10');
  for (let i = 0; i < 10; i++) { await page.getByRole('button', { name: 'Ver resposta' }).click(); await page.getByRole('button', { name: i < 8 ? 'Acertei' : 'Errei', exact: true }).click(); await page.waitForTimeout(40); }
  check(/Simulado concluído/.test(await texto()) && /80% de acerto/.test(await texto()), 'simulado termina com o placar (8 de 10 = 80%)');
  await page.getByRole('button', { name: 'Fazer outro simulado' }).click(); await page.waitForTimeout(150);
  check(await page.locator('select[data-q-sim-area] option[value="sabatinas"]').innerText() === 'Só as das sabatinas (52)', 'simulado oferece "Só as das sabatinas (52)"');
  await page.locator('select[data-q-sim-area]').selectOption('sabatinas'); await page.waitForTimeout(100);
  await page.getByRole('button', { name: 'Começar simulado' }).click(); await page.waitForTimeout(200);
  check(/Questão 1 de 10/.test(await page.locator('[data-q-pos]').innerText()) && /^Q0000\d\d · Gestão .+ · Sabatinas$/m.test(await texto()), 'simulado só das sabatinas sorteia perguntas das sabatinas');
  await page.getByRole('button', { name: '← Sair do simulado' }).click(); await page.waitForTimeout(150);
  await page.locator('select[data-q-sim-area]').selectOption('todas'); await page.waitForTimeout(100);
  // busca geral abre a questão com a figura
  await page.getByRole('button', { name: 'Buscar em todo o Hangar' }).click(); await page.waitForTimeout(200);
  await page.locator('#hg-busca').fill('método 5 porquês'); await page.waitForTimeout(400);
  check(/Questões do PSGP/i.test(await texto()) && /Explique o método 5 Porquês\?/.test(await texto()), 'busca geral acha as questões');
  await page.getByText('Explique o método 5 Porquês?').first().click(); await page.waitForTimeout(300);
  check(/Questão encontrada na busca/.test(await texto()) && (await page.locator('[data-q-item]').count()) === 1, 'resultado da busca abre a questão no banco');
  await page.locator('[data-q-item]').first().getByRole('button', { name: 'Ver resposta' }).click(); await page.waitForTimeout(250);
  check(await page.evaluate(() => { const i = document.querySelector('[data-q-item] img[src^="data:image/webp"]'); return !!i && i.naturalWidth > 100; }), 'a figura do card aparece com a resposta');
  await page.getByRole('button', { name: 'Ver todas as questões →' }).click(); await page.waitForTimeout(200);
  check(/Foram encontradas 511 questões/.test(await achadas()), '"Ver todas as questões" volta ao banco completo');
}
// ---- Treinamentos: lista, módulo, teste rápido com progresso salvo, calculadora ES/PP, exercício Curva ABC e busca ----
{
  await page.evaluate(() => { location.hash = '#/biblioteca'; }); await page.waitForTimeout(300);
  await menu(page, 'Capacitação', 'Treinamentos');
  const tl = await texto();
  check(/#\/treinamentos$/.test(await page.evaluate(() => location.hash)) && /Gestão de Estoque/.test(tl) && /7 módulos/.test(tl) && /Ainda não começou/.test(tl), 'menu "Treinamentos" abre a lista com o treinamento de Gestão de Estoque (#/treinamentos)');
  await page.getByRole('button', { name: 'Começar →' }).first().click(); await page.waitForTimeout(400);
  check(/#\/treinamento\/estoque\/1$/.test(await page.evaluate(() => location.hash)) && /MÓDULO 1 DE 7/.test(await texto()), 'Começar abre o módulo 1 (#/treinamento/estoque/1)');
  // responde o teste do módulo 1 sempre com a primeira opção
  const nQ = await page.locator('[data-quiz]').count();
  for (let i = 0; i < nQ; i++) { await page.locator('[data-quiz]').nth(i).locator('button').first().click(); await page.waitForTimeout(120); }
  const placar = await page.locator('[data-quiz-placar]').innerText().catch(() => '');
  check(nQ === 3 && /de 3 certas/.test(placar) && /Certo\.|Não é essa\./.test(await texto()), `teste rápido corrige na hora e mostra o placar (${placar})`);
  await page.reload(); await page.waitForTimeout(1200);
  check(/#\/treinamento\/estoque\/1$/.test(await page.evaluate(() => location.hash)) && (await page.locator('[data-quiz-placar]').count()) === 1 && /1 de 7 módulos concluídos/.test(await texto()), 'F5 volta no mesmo módulo e o teste respondido continua salvo (1 de 7)');
  await page.getByRole('button', { name: 'Refazer teste' }).click(); await page.waitForTimeout(200);
  check((await page.locator('[data-quiz-placar]').count()) === 0 && /0 de 7 módulos concluídos/.test(await texto()), 'Refazer teste limpa as respostas do módulo');
  // calculadora (módulo 5)
  await page.evaluate(() => { location.hash = '#/treinamento/estoque/5'; }); await page.waitForTimeout(500);
  const es = async () => (await page.locator('[data-calc="es"]').innerText()) + '/' + (await page.locator('[data-calc="pp"]').innerText());
  check(/MÓDULO 5 DE 7/.test(await texto()) && (await es()) === '23/73', `calculadora ES/PP com o exemplo: ES 23 e PP 73 (${await es()})`);
  await page.locator('input[data-calc="cm"]').fill('200'); await page.waitForTimeout(150);
  check((await es()) === '23/123', `mudar o consumo recalcula o ponto de pedido (${await es()})`);
  await page.locator('input[data-calc="tr"]').fill('abc'); await page.waitForTimeout(150);
  check((await es()) === '—/—' && /Preencha os três campos/.test(await texto()), 'valor inválido não quebra a conta e explica o que falta');
  // exercício ABC (módulo 4)
  await page.evaluate(() => { location.hash = '#/treinamento/estoque/4'; }); await page.waitForTimeout(500);
  const linhas = page.locator('select[data-abc]');
  const nL = await linhas.count();
  const gabarito = { 'Camisa de time oficial': 'A', 'Camisa básica branca': 'A', 'Cropped canelado': 'A', 'Short jeans': 'B', 'Camisa gola polo': 'B', 'Short moletom cinza': 'C', 'Camisa tie-dye': 'C', 'Embalagens': 'C', 'Camisa retrô': 'C', 'Chaveiro': 'C' };
  for (let i = 0; i < nL; i++) { const nome = (await page.locator('[data-abc-linha]').nth(i).locator('[data-abc-nome]').innerText()).trim(); await page.locator('select[data-abc]').nth(i).selectOption(i === 0 ? (gabarito[nome] === 'A' ? 'C' : 'A') : gabarito[nome]); await page.waitForTimeout(60); }
  await page.getByRole('button', { name: 'Conferir' }).click(); await page.waitForTimeout(250);
  const pl = await page.locator('[data-abc-placar]').innerText().catch(() => '');
  check(nL === 10 && pl === '9 de 10 classes certas' && /✗ era/.test(await texto()) && /Resolução/.test(await texto()) && /45%/.test(await texto()) && /80%/.test(await texto()), `Curva ABC: confere cada linha, aponta o erro e mostra a resolução com % acumulado (${pl})`);
  // busca geral encontra um módulo
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Buscar em todo o Hangar' }).click(); await page.waitForTimeout(200);
  await page.locator('#hg-busca').fill('ponto de pedido'); await page.waitForTimeout(400);
  check(/Treinamentos/i.test(await texto()) && /Treinamento Gestão de Estoque · módulo 5/.test(await texto()), 'busca geral acha os módulos do treinamento');
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
}
// ---- Edital de Gerência: os 14 conteúdos do edital, cada um com as perguntas do banco, ver e simulado por conteúdo ----
{
  await menu(page, 'Capacitação', 'Edital de Gerência');
  const conts = page.locator('[data-edital-conteudo]');
  check(/#\/edital-gerencia$/.test(await page.evaluate(() => location.hash)) && (await conts.count()) === 14
    && /São 14 conteúdos e 510 perguntas/.test(await page.locator('[data-edital-intro]').innerText()), 'Capacitação › Edital de Gerência abre os 14 conteúdos do edital, com 510 perguntas do banco');
  await conts.nth(2).locator('[data-edital-ver]').click(); await page.waitForTimeout(400);
  check(/#\/questoes$/.test(await page.evaluate(() => location.hash)) && /3\. Sucesso do Cliente/.test(await page.locator('[data-q-busca-titulo]').innerText())
    && /10 leis do CS/.test(await page.locator('[data-q-lista], #q-lista').first().innerText()) && (await page.locator('[data-q-selo-edital]').count()) > 0,
    '"Ver as perguntas" do conteúdo 3 abre no banco as perguntas de Sucesso do Cliente, com as novas do edital marcadas');
  await page.locator('[data-q-voltar-edital]').click(); await page.waitForTimeout(300);
  check((await conts.count()) === 14, '"← Voltar ao edital" volta para a lista de conteúdos');
  await conts.nth(4).locator('[data-edital-simulado]').click(); await page.waitForTimeout(400);
  check(/5\. Metodologias Ágeis/.test(await page.locator('[data-q-sim-titulo]').innerText()) && /Questão 1 de 10/.test(await page.locator('[data-q-pos]').innerText()),
    '"Simulado deste conteúdo" sorteia 10 perguntas do conteúdo');
  await page.evaluate(() => { location.hash = '#/edital-gerencia'; }); await page.waitForTimeout(400);
  await page.locator('[data-edital-simulado-geral]').click(); await page.waitForTimeout(400);
  check(/todos os conteúdos/.test(await page.locator('[data-q-sim-titulo]').innerText()) && /Questão 1 de 20/.test(await page.locator('[data-q-pos]').innerText()),
    '"Simulado do edital" sorteia 20 perguntas de todos os conteúdos');
  await page.getByRole('button', { name: '← Sair do simulado' }).click(); await page.waitForTimeout(200);
}

// ---- Oficinas de Escopos (grupos, tabelas, exercício com gabarito), slides dos treinamentos ----
{
  const VERCEL = 'https://hangar-produtiva.vercel.app/materiais/';
  await page.evaluate(() => { location.hash = '#/treinamentos'; }); await page.waitForTimeout(400);
  const grupos = (await page.locator('[data-treino-grupo] h2').allInnerTexts()).map((x) => x.trim());
  const nCards = await page.locator('[data-treino-card]').count();
  check(grupos.join('|') === 'Treinamentos de escopo (PTPJ)|Oficina de Escopos' && nCards === 5, `lista de treinamentos em 2 grupos, com 5 treinamentos (${grupos.join(' / ')}; ${nCards})`);
  const hrefs = await page.locator('a[data-treino-slides-card]').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  const comSlides = ['ptpj-2026-2-gestao-de-estoque.pdf', 'oficina-de-escopos-analise-de-mercado.pdf', 'oficina-de-escopos-processos.pdf', 'oficina-de-escopos-financas.pdf', 'oficina-de-escopos-estoque.pdf'];
  check(hrefs.length === 5 && comSlides.every((f) => hrefs.includes(VERCEL + f)), `treinamentos com slides têm o botão "Slides (PDF)" (do disco, o link vai para a Vercel): ${hrefs.length} de 5`);
  await page.locator('[data-treino-card]', { hasText: 'Oficina de Escopos: Finanças' }).getByRole('button', { name: /Começar/ }).click(); await page.waitForTimeout(400);
  check(/#\/treinamento\/oficina-financas\/1$/.test(await page.evaluate(() => location.hash)) && /MÓDULO 1 DE 7/.test(await texto()) && /Projeto orientado à decisão/.test(await page.locator('[data-bloco-tabela] [data-tabela]').first().innerText()), 'Oficina de Finanças abre no módulo 1, com a tabela preenchida');
  await page.evaluate(() => { location.hash = '#/treinamento/oficina-financas/3'; }); await page.waitForTimeout(500);
  const gab = page.locator('[data-ex-gabarito]').first();
  check(!(await gab.evaluate((d) => d.open)) && !(await gab.locator('p').first().isVisible()) && /Clínica de exames/.test(await page.locator('[data-bloco-exercicio]').first().innerText())
    && /Ecocardiograma/.test(await page.locator('[data-bloco-exercicio] [data-tabela]').first().innerText()), 'exercício da oficina mostra os dados e começa com o gabarito fechado');
  await gab.locator('summary').click(); await page.waitForTimeout(200);
  check(await gab.evaluate((d) => d.open) && /R\$ 8\.600/.test(await gab.innerText()), '"Ver gabarito" abre a resolução (resultado de R$ 8.600)');
  await page.evaluate(() => { location.hash = '#/treinamento/oficina-financas/5'; }); await page.waitForTimeout(500);
  const gabPav = page.locator('[data-bloco-exercicio]', { hasText: 'Pavimax' }).locator('[data-ex-gabarito]');
  await gabPav.locator('summary').click(); await page.waitForTimeout(200);
  check(/Saldo final[\s\S]*−34/.test(await gabPav.locator('[data-tabela]').innerText()), 'exercício da Pavimax abre o gabarito com o fluxo de caixa (junho em −34)');
  await page.evaluate(() => { location.hash = '#/treinamento/oficina-processos/1'; }); await page.waitForTimeout(500);
  check((await page.locator('a[data-treino-slides]').getAttribute('href')) === VERCEL + 'oficina-de-escopos-processos.pdf' && /PDF · 40 páginas/.test(await texto()), 'Oficina de Processos tem o atalho "Estudar pelos slides" com o PDF da oficina');
  await page.evaluate(() => { location.hash = '#/treinamento/estoque/1'; }); await page.waitForTimeout(500);
  check((await page.locator('a[data-treino-slides]').getAttribute('href')) === VERCEL + 'ptpj-2026-2-gestao-de-estoque.pdf' && /PDF · 68 páginas/.test(await texto()), 'Gestão de Estoque (PTPJ) tem o atalho "Estudar pelos slides" com o PDF do PTPJ 2026.2');
}
await page.getByRole('button', { name: 'Monitoramento do Hangar (só administradores)' }).click(); await page.waitForTimeout(400);
check(/#\/monitoramento$/.test(await page.evaluate(() => location.hash)), 'botão de monitoramento no topo do Hangar abre #/monitoramento');
check(/só funciona no endereço da Vercel/.test(await texto()) && (await page.locator('#mon-senha').count()) === 0, 'fora da Vercel o monitoramento avisa e não pede senha');

check(erros.length === 0, erros.length ? `erros de página: ${erros.slice(0, 3).join(' | ')}` : 'nenhum erro de JavaScript');

const shot = join(dirname(alvo), basename(alvo, '.html') + '-smoke.png');
await page.goto(pathToFileURL(alvo).href); await page.waitForTimeout(600);
await page.screenshot({ path: shot, fullPage: false });
console.log(`screenshot: ${shot}`);
await browser.close();
if (falhas.length) { console.error(`\n${falhas.length} falha(s).`); process.exit(1); }
console.log('\nsmoke ok.');
