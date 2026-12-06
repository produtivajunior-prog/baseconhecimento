class Component extends DCLogic {
  state = {
    screen: 'home',
    query: '',
    filters: { tipo: [], area: [], escopo: [], complexidade: [], status: [], freq: [], responsavel: [] },
    cardStyle: 'detalhado',
    selId: null,
    escopoId: null,
    caseId: null,
    caseQuery: '',
    caseFilters: { escopo: [], segmento: [], ano: [], ferramenta: [] },
    casesLocais: this.carregarLocal('hangar.casesLocais', []),
    capas: this.carregarLocal('hangar.capas', {}),
    videoForm: null,
    videoPlay: null,
    embedBloqueado: false,
    formCase: this.formCaseVazio(),
    caseEditandoId: null,
    treinoId: null, treinoMod: 0, treinoProg: this.carregarLocal('hangar.treinos', {}),
    qAba: 'banco', qArea: 'todas', qTemas: [], qStatus: 'todas', qOrigem: 'todas', qPag: 1, qAbertas: {}, qFixos: {}, qSoIds: null, qCaderno: 'salvas',
    qProg: this.carregarLocal('hangar.questoes', {}), qSalvas: this.carregarLocal('hangar.questoes.salvas', {}),
    qSimArea: 'todas', qSimQtd: 20, qSessao: null, qMostrar: false,
    calcEs: { cm: '100', sigma: '20', tr: '0,5', nivel: '95' }, abcResp: {}, abcConferido: false,
    caseErro: '',
    caseFiltroFerr: '',
    filtrosAbertos: false,
    trilhaFeitos: this.carregarLocal('hangar.trilha', []),
    saberFeitos: this.carregarLocal('hangar.saber', {}),
    escopoBusca: '',
    glossQuery: '',
    buscaMais: {},
    eu: this.carregarLocal('hangar.eu', {}),
    open: {},
    rating: null,
    feedback: '',
    anexosId: null,
    confirm: null,
    feedbackEnviado: false,
    recoKey: null,
    toast: null,
    mon: { senha: '', dias: 7, dados: null, carregando: false, erro: '' },
    form: this.carregarLocal('hangar.formRascunho', null) || this.formVazio(),
    extra: this.carregarLocal('hangar.extra', []),
    doc: null,
    aiDocInput: '',
    aiLoading: false,
    aiError: '',
    cadMode: 'ia',
    aiToolInput: '',
    aiToolNome: '',
    aiToolLoading: false,
    aiToolError: '',
    applyInput: '',
    applyLoading: false,
    applyError: '',
    applyResult: null,
    applyOpen: false,
    // cadastro — modelo padrão de ferramenta
    modelos: this.carregarLocal('hangar.modelos', []).concat(this.defaultModelos()),
    modeloNome: '',
    modeloFile: null,
    modeloLoading: false,
    modeloError: ''
  };

  // Modelos-padrão de ferramenta já registrados (formato lido de um anexo).
  // Cada modelo define o LAYOUT e os blocos/quadrantes que a IA preenche.
  // Conteúdo em src/data/modelos.json.
  defaultModelos() { return structuredClone(DADOS.modelos); }

  // Conteúdo em src/data/documento-padrao.json.
  // Clonado a cada chamada: o editor de documentação altera o objeto retornado.
  defaultDoc() { return structuredClone(DADOS.documentoPadrao); }

  DATA = DADOS.ferramentas;

  PROBLEMAS = DADOS.problemas;

  // Escopos (linhas de serviço) com etapas ordenadas — src/data/escopos.json.
  ESCOPOS = DADOS.escopos;

  // Banco de cases — src/data/cases.json (publicados) + os que este navegador cadastrou (localStorage).
  CASES = DADOS.cases;
  // Trilha do primeiro projeto e glossário — src/data/trilha.json.
  TRILHA = DADOS.trilha || { passos: [], glossario: [] };
  TREINOS = DADOS.treinamentos || [];
  // Página "Edital de Gerência" (src/data/edital-gerencia.json): os conteúdos do edital e as perguntas do banco de cada um.
  EDITAL = DADOS.editalGerencia || { conteudos: [] };
  GRUPOS_NAV = [
    { key:'home', label:'Início', telas:['home'] },
    { key:'biblioteca', label:'Biblioteca', telas:['biblioteca','conteudo','recomendar'] },
    { key:'escopos', label:'Escopos', telas:['escopos'] },
    { key:'cases', label:'Cases', telas:['cases','case','novo-case'] },
    { key:'capacitacao', label:'Capacitação', sub:[{ key:'treinamentos', label:'Treinamentos' }, { key:'questoes', label:'Questões do PSGP' }, { key:'edital', label:'Edital de Gerência' }] },
    { key:'produtiva', label:'A Produtiva', sub:[{ key:'comece', label:'Comece aqui' }, { key:'produtiva', label:'Como funciona' }, { key:'auxilios', label:'Auxílios e reembolsos' }] },
    { key:'cadastrar', label:'Cadastrar', sub:[{ key:'cadastro', label:'Ferramentas e escopos' }, { key:'docs', label:'Gerar documentação' }] },
  ].map(g => ({ ...g, telas: g.telas || g.sub.map(x => x.key) }));
  QUESTOES = DADOS.questoes || { areas: [], cards: [], imagens: {} };
  // Página "Como funciona a Produtiva" — src/data/produtiva.json.
  PRODUTIVA = DADOS.produtiva || { oQueE: { atuacao: [] }, areas: [], fluxo: { passos: [] }, membro: { itens: [] } };

  // Persistência local: sem backend, o que o membro cadastra fica neste navegador. Tudo em try/catch:
  // sem localStorage (modo privado, file:// bloqueado) o app segue funcionando, só não lembra.
  carregarLocal(chave, padrao) { try { const v = (typeof localStorage !== 'undefined') && localStorage.getItem(chave); return v ? JSON.parse(v) : padrao; } catch (e) { return padrao; } }
  salvarLocal(chave, valor) { try { if (typeof localStorage !== 'undefined') { localStorage.setItem(chave, JSON.stringify(valor)); return true; } } catch (e) {} return false; }
  // Capa trocada num case já publicado fica só neste navegador (hangar.capas) até o CIEP publicar o JSON novo.
  // O vídeo de um case publicado não se troca pelo site: só o CIEP altera, no cases.json.
  allCases() {
    const capas = this.state.capas || {};
    // Case que o CIEP já publicou deixa de aparecer como cópia local (senão ficaria duplicado).
    // Exceção: edição feita aqui (edicaoLocal) substitui o publicado até o CIEP publicar uma versão igual ou mais nova.
    const publicados = new Map(this.CASES.map(c => [c.id, c])); const edicoes = {};
    const locais = this.state.casesLocais.filter(c => {
      const pub = publicados.get(c.id); if (!pub) return true;
      if (c.edicaoLocal && (c.atualizado || '') >= (pub.atualizado || '')) edicoes[c.id] = c;
      return false;
    });
    return locais.map(c => ({ ...c, local: true }))
      .concat(this.CASES.map(c => edicoes[c.id] ? { ...edicoes[c.id], edicaoLocal: true } : capas[c.id] ? { ...c, foto: capas[c.id], capaLocal: true } : c));
  }

  // Link de vídeo → URL embutível. YouTube e Drive; qualquer outro fica só como link.
  embedDe(url) {
    const u = String(url || '').trim();
    let m = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/.exec(u);
    if (m) return 'https://www.youtube.com/embed/' + m[1];
    m = /drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/.exec(u);
    if (m) return 'https://drive.google.com/file/d/' + m[1] + '/preview';
    return '';
  }
  // Miniatura e origem do vídeo, para a capa do player. Se a miniatura não carregar, fica o degradê.
  videoInfo(url) {
    const u = String(url || '').trim();
    let m = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/.exec(u);
    if (m) return { fonte: 'YouTube', thumb: 'https://i.ytimg.com/vi/' + m[1] + '/hqdefault.jpg' };
    m = /drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/.exec(u);
    if (m) return { fonte: 'Google Drive', thumb: 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w1280' };
    return { fonte: 'Link externo', thumb: '' };
  }
  // Foto do case → URL que um <img> consegue mostrar. Data URL (enviada do computador) passa direto;
  // link do Drive vira a miniatura pública do arquivo (precisa de acesso, como os documentos); outro https fica como está.
  fotoSrc(url) {
    const u = String(url || '').trim();
    if (!u) return '';
    if (/^data:image\//.test(u)) return u;
    const m = /drive\.google\.com\/(?:file\/d\/|open\?(?:.*&)?id=|uc\?(?:.*&)?id=|thumbnail\?(?:.*&)?id=)([A-Za-z0-9_-]+)/.exec(u);
    if (m) return 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w1600';
    return u;
  }
  // Lê a foto escolhida e devolve uma data URL nítida e leve para ir dentro do case (JSON único):
  // até 2000px no maior lado; WebP de alta qualidade quando o navegador suporta (texto e logos ficam
  // limpos, arquivo pequeno), senão JPEG. Se passar de ~900 KB, reduz as dimensões em vez de
  // degradar a qualidade (JPEG baixo borrava capas com texto, como slides de case).
  lerFoto(file) {
    return new Promise((resolve, reject) => {
      if (!file || !/^image\//.test(file.type || '')) return reject(new Error('Escolha um arquivo de imagem (JPG, PNG ou WebP).'));
      const r = new FileReader();
      r.onerror = () => reject(new Error('Não consegui ler o arquivo.'));
      r.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Não consegui abrir essa imagem.'));
        img.onload = () => {
          try {
            const LIMITE = 900000;
            const gerar = (maxLado) => {
              const esc = Math.min(1, maxLado / Math.max(img.width, img.height, 1));
              const w = Math.max(1, Math.round(img.width * esc)), h = Math.max(1, Math.round(img.height * esc));
              const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
              const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
              ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); ctx.drawImage(img, 0, 0, w, h);
              const webp = cv.toDataURL('image/webp', 0.9);
              if (/^data:image\/webp/.test(webp) && webp.length <= LIMITE) return webp;
              for (const q of [0.92, 0.85, 0.78]) { const jpg = cv.toDataURL('image/jpeg', q); if (jpg.length <= LIMITE) return jpg; }
              return null;
            };
            let out = null;
            for (const lado of [2000, 1600, 1280, 1024]) { out = gerar(lado); if (out) break; }
            resolve(out || gerar(800) || document.createElement('canvas').toDataURL());
          } catch (e) { reject(new Error('Não consegui processar a imagem.')); }
        };
        img.src = String(r.result);
      };
      r.readAsDataURL(file);
    });
  }
  receberFoto(file) {
    this.lerFoto(file).then(
      (dados) => { this.setState(st => ({ formCase: { ...st.formCase, fotoDados: dados }, caseErro: '' })); this.showToast('Foto pronta. Ela vai junto no arquivo do case.'); },
      (err) => this.setState({ caseErro: err.message }));
  }
  onFotoArquivo(e) { const f = e && e.target && e.target.files && e.target.files[0]; if (f) this.receberFoto(f); try { e.target.value = ''; } catch (x) {} }
  onFotoDrop(e) { if (e && e.preventDefault) e.preventDefault(); const f = e && e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f) this.receberFoto(f); }
  onFotoDragOver(e) { if (e && e.preventDefault) e.preventDefault(); }
  // ---- Foto de capa direto da galeria ou da ficha (sem abrir o formulário)
  escolherCapa(id, e) {
    if (e && e.stopPropagation) e.stopPropagation();
    this._capaAlvo = id;
    if (typeof document === 'undefined') return;
    const el = document.getElementById('hangar-capa-input'); if (el) el.click();
  }
  onCapaArquivo(e) {
    const f = e && e.target && e.target.files && e.target.files[0]; const id = this._capaAlvo;
    try { e.target.value = ''; } catch (x) {}
    if (!f || !id) return;
    this.lerFoto(f).then((url) => this.aplicarCapa(id, url), (err) => this.showToast(err.message));
  }
  aplicarCapa(id, url) {
    const local = this.state.casesLocais.find(c => c.id === id);
    if (local) {
      const casesLocais = this.state.casesLocais.map(c => c.id === id ? { ...c, foto: url ? { url, legenda: (c.foto && c.foto.legenda) || '' } : null } : c);
      const ok = this.salvarLocal('hangar.casesLocais', casesLocais);
      this.setState({ casesLocais });
      this.showToast(!ok ? 'A capa aparece agora, mas não coube na memória deste navegador: baixe o case para não perder.'
        : url ? 'Capa atualizada. Baixe o case de novo e envie ao CIEP para publicar a foto para todos.' : 'Capa removida.', ok ? 'ok' : 'erro');
      return;
    }
    const capas = { ...(this.state.capas || {}) };
    if (url) capas[id] = { url, legenda: '' }; else delete capas[id];
    const ok = this.salvarLocal('hangar.capas', capas);
    this.setState({ capas });
    this.showToast(!ok ? 'A capa aparece agora, mas não coube na memória deste navegador: baixe o case para não perder.'
      : url ? 'Capa salva neste navegador. Baixe o case (.json) e envie ao CIEP para publicar a foto para todos.' : 'Capa removida.', ok ? 'ok' : 'erro');
  }
  removerCapa(id, e) { this.pedirConfirmacao({ titulo:'Remover a capa?', texto:'A foto de capa deste case vai ser removida.', ok:() => this.aplicarCapa(id, '') }, e); }
  // ---- Vídeo da equipe num case que ainda só existe neste navegador: o vídeo sobe no Drive/YouTube e aqui entra só o link.
  // Case publicado não tem essa opção: ninguém troca o vídeo de todos pelo site.
  abrirVideoForm(c) {
    if (!c.local) return;
    const v = c.video || {};
    this.setState({ videoForm: { id: c.id, url: v.url || '', quem: v.quem || 'Gerente e consultores', duracao: v.duracao || '', erro: '' } });
  }
  setVideoForm(k, e) { const val = e && e.target ? e.target.value : ''; this.setState(st => ({ videoForm: st.videoForm ? { ...st.videoForm, [k]: val, erro: '' } : null })); }
  salvarVideoForm() {
    const f = this.state.videoForm; if (!f) return;
    const url = f.url.trim();
    if (!/^https:\/\//.test(url)) { this.setState({ videoForm: { ...f, erro: 'Cole o link completo, começando com https:// (Drive ou YouTube).' } }); return; }
    this.aplicarVideo(f.id, { url, quem: f.quem.trim(), duracao: f.duracao.trim() });
  }
  videoFormVals(s, caseSel) {
    const f = s.videoForm && caseSel && s.videoForm.id === caseSel.id ? s.videoForm : null;
    const prev = f ? this.embedDe(f.url) : '';
    return { videoFormAberto: !!f, videoFormFechado: !f, vf: f || { url: '', quem: '', duracao: '', erro: '' },
      vfPreview: prev, hasVfPreview: !!prev && !s.embedBloqueado, vfReconhecido: !!prev && !!s.embedBloqueado, vfFonte: f ? this.videoInfo(f.url).fonte : '', vfLinkSemEmbed: !!(f && /^https:\/\//.test(f.url.trim()) && !prev), hasVfErro: !!(f && f.erro),
      vfUrl: (e) => this.setVideoForm('url', e), vfQuem: (e) => this.setVideoForm('quem', e), vfDuracao: (e) => this.setVideoForm('duracao', e),
      vfSalvar: () => this.salvarVideoForm(), vfCancelar: () => this.setState({ videoForm: null }) };
  }
  aplicarVideo(id, video) {
    if (!this.state.casesLocais.some(c => c.id === id)) return;
    const casesLocais = this.state.casesLocais.map(c => c.id === id ? { ...c, video } : c);
    const ok = this.salvarLocal('hangar.casesLocais', casesLocais);
    this.setState({ casesLocais, videoForm: null });
    this.showToast(!ok ? 'O vídeo aparece agora, mas não coube na memória deste navegador: baixe o case para não perder.'
      : video ? 'Vídeo salvo. Baixe o case (.json) e envie ao CIEP para publicar para todos.' : 'Vídeo removido.', ok ? 'ok' : 'erro');
  }
  abrirSeletorFoto() { if (typeof document === 'undefined') return; const el = document.getElementById('hangar-foto-input'); if (el) el.click(); }
  removerFoto() { this.setState(st => ({ formCase: { ...st.formCase, fotoDados: '', fotoLink: '', fotoLegenda: '' } })); }

  // Documento em PDF anexado direto (sem passar pelo Drive): vira data URL dentro do próprio case.
  // Sem compressão possível (não é imagem), por isso o limite de tamanho é mais apertado.
  DOC_PDF_MAX = 8 * 1024 * 1024;
  lerPdf(file) {
    return new Promise((resolve, reject) => {
      if (!file || !/^application\/pdf$/.test(file.type || '') && !/\.pdf$/i.test(file.name || '')) return reject(new Error('Escolha um arquivo PDF.'));
      if (file.size > this.DOC_PDF_MAX) return reject(new Error('PDF maior que 8 MB — use o link do Drive em vez de anexar.'));
      const r = new FileReader();
      r.onerror = () => reject(new Error('Não consegui ler o arquivo.'));
      r.onload = () => resolve(String(r.result));
      r.readAsDataURL(file);
    });
  }
  receberDocPdf(idx, file) {
    this.lerPdf(file).then(
      (dados) => this.setState(st => ({ formCase: { ...st.formCase, documentos: st.formCase.documentos.map((x, j) => j === idx ? { ...x, url: dados, nome: x.nome.trim() || file.name } : x) }, caseErro: '' })),
      (err) => this.setState({ caseErro: err.message }));
  }
  onDocPdfArquivo(idx, e) { const f = e && e.target && e.target.files && e.target.files[0]; if (f) this.receberDocPdf(idx, f); try { e.target.value = ''; } catch (x) {} }
  abrirSeletorDocPdf(idx) { if (typeof document === 'undefined') return; const el = document.getElementById('hangar-doc-pdf-' + idx); if (el) el.click(); }
  removerDocPdf(idx) { this.setState(st => ({ formCase: { ...st.formCase, documentos: st.formCase.documentos.map((x, j) => j === idx ? { ...x, url: '' } : x) } })); }

  // Onde não há seletor de mês (Safari), a data é digitada: "02/2026" e "19/03/2026" viram "2026-02" e "2026-03-19".
  dataCase(s) {
    const t = String(s || '').trim(); let m;
    if ((m = /^(\d{1,2})[\/.\-](\d{4})$/.exec(t))) return m[2] + '-' + m[1].padStart(2, '0');
    if ((m = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/.exec(t))) return m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
    return t;
  }
  slugDe(t) { return this.normaliza(t).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  soDigitos(t) { return String(t || '').replace(/\D/g, ''); }
  abrirLink(url) { if (url && typeof window !== 'undefined') window.open(url, '_blank', 'noopener'); }
  // Chrome bloqueia window.open direto para "data:" (anti-phishing); vira Blob primeiro, como o material da reunião já fazia.
  abrirDataUrl(url) {
    const m = /^data:([^;]+);base64,([\s\S]*)$/.exec(url || '');
    if (!m) { this.abrirLink(url); return; }
    try {
      const bin = atob(m[2]);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const blobUrl = URL.createObjectURL(new Blob([bytes], { type: m[1] }));
      this.abrirLink(blobUrl);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    } catch (e) { this.abrirLink(url); }
  }
  baixarArquivo(nome, conteudo, mime) {
    if (typeof document === 'undefined') return false;
    // o smoke (tools/smoke.mjs) lê o último download daqui; não existe outro jeito de capturá-lo em file://
    if (typeof window !== 'undefined') window.__hangarUltimoDownload = { nome, json: String(conteudo) };
    try {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([conteudo], { type: mime }));
      a.download = nome; document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      return true;
    } catch (e) { return false; }
  }

  // ---- Material para a reunião com o cliente: uma página HTML pronta para imprimir com as perguntas-chave,
  // o passo a passo, as entradas e, quando a ferramenta tem modelo em canvas, o canvas em branco.
  esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c])); }
  materialReuniao(it) {
    const e = (t) => this.esc(t);
    const lista = (arr) => (arr || []).filter(x => x && x !== '—');
    const modelo = this.state.modelos.find(m => m.toolId === it.id && m.layout === 'canvas' && (m.blocos || []).length);
    const linhas = '<div class="linhas"><span></span><span></span><span></span></div>';
    const perguntas = lista(it.perguntas).map((q, i) => '<li><b>' + (i + 1) + '.</b> ' + e(q) + linhas + '</li>').join('');
    const passos = lista(it.passos).map((q) => '<li><span class="cb"></span>' + e(q) + '</li>').join('');
    const entradas = lista(it.entradas).map((q) => '<li><span class="cb"></span>' + e(q) + '</li>').join('');
    const cuidados = lista(it.cuidados).map((q) => '<li>' + e(q) + '</li>').join('');
    const quando = lista(it.quandoUsar).map((q) => '<li>' + e(q) + '</li>').join('');
    const canvas = modelo ? '<section class="pagina"><h2>' + e(modelo.nome || it.nome) + ' — canvas em branco</h2><div class="canvas">' +
      modelo.blocos.map((b) => '<div class="bloco" style="grid-column:' + e(b.gc || 'auto') + ';grid-row:' + e(b.gr || 'auto') + '"><b>' + e(b.titulo) + '</b>' + (b.dica ? '<small>' + e(b.dica) + '</small>' : '') + '</div>').join('') +
      '</div></section>' : '';
    return '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>' + e(it.nome) + ' — material para a reunião</title><style>' +
      '@page{size:A4;margin:16mm}body{font:12.5pt/1.45 -apple-system,"Segoe UI",Roboto,sans-serif;color:#172A30;margin:0;padding:24px;max-width:190mm}' +
      'h1{font-size:22pt;margin:0 0 4px}h2{font-size:13pt;margin:22px 0 8px;color:#1E7C92;text-transform:uppercase;letter-spacing:.04em}' +
      '.meta{display:flex;gap:18px;flex-wrap:wrap;margin:14px 0 6px;font-size:11pt;color:#5E747B}.meta span{border-bottom:1px solid #9DAEB4;min-width:150px;padding:0 4px 2px}' +
      'ul,ol{margin:0;padding-left:0;list-style:none}li{margin:0 0 8px;page-break-inside:avoid}.cb{display:inline-block;width:11px;height:11px;border:1.5px solid #3C545B;border-radius:3px;margin:0 8px -1px 0}' +
      '.linhas span{display:block;border-bottom:1px solid #C9DBE0;height:20px}.linhas{margin:4px 0 2px 18px}' +
      '.pagina{page-break-before:always}.canvas{display:grid;grid-template-columns:repeat(10,1fr);grid-auto-rows:minmax(58mm,auto);gap:3mm;margin-top:8px}' +
      '.bloco{border:1.5px solid #3C545B;border-radius:6px;padding:6px 8px;font-size:10pt}.bloco b{display:block}.bloco small{display:block;color:#7C9097;font-size:8pt;line-height:1.3;margin-top:2px}' +
      '.print{position:fixed;top:12px;right:12px;border:none;background:#3DAFC7;color:#fff;font:600 11pt sans-serif;padding:9px 14px;border-radius:9px;cursor:pointer}@media print{.print{display:none}body{padding:0}}' +
      '</style></head><body><button class="print" onclick="window.print()">Imprimir</button>' +
      '<div style="font-size:9.5pt;color:#8AA0A7;letter-spacing:.06em;text-transform:uppercase">Hangar · Produtiva Júnior · material para a reunião</div>' +
      '<h1>' + e(it.nome) + '</h1><div style="color:#5E747B">' + e(it.descricao || '') + '</div>' +
      '<div class="meta"><span>Cliente: </span><span>Data: </span><span>Consultor(a): </span></div>' +
      (it.objetivo ? '<h2>Objetivo</h2><p>' + e(it.objetivo) + '</p>' : '') +
      (quando ? '<h2>Quando usar</h2><ul>' + quando + '</ul>' : '') +
      (entradas ? '<h2>O que levar / pedir ao cliente</h2><ul>' + entradas + '</ul>' : '') +
      (perguntas ? '<h2>Perguntas-chave</h2><ol>' + perguntas + '</ol>' : '') +
      (passos ? '<h2>Passo a passo</h2><ul>' + passos + '</ul>' : '') +
      (cuidados ? '<h2>Cuidados</h2><ul>' + cuidados.replace(/<li>/g, '<li>• ') + '</ul>' : '') +
      canvas + '</body></html>';
  }
  abrirMaterial(it) {
    const html = this.materialReuniao(it);
    if (typeof window !== 'undefined') window.__hangarUltimoMaterial = { nome: this.slugDe(it.nome) + '-reuniao.html', html };
    try { this.abrirLink(URL.createObjectURL(new Blob([html], { type: 'text/html' }))); this.showToast('Material aberto em outra aba. Use Ctrl+P para imprimir.'); }
    catch (e) { this.showToast('Não consegui abrir aqui. Use "Baixar (.html)".', 'erro'); }
  }
  baixarMaterial(it) {
    const html = this.materialReuniao(it); const nome = this.slugDe(it.nome) + '-reuniao.html';
    if (typeof window !== 'undefined') window.__hangarUltimoMaterial = { nome, html };
    const ok = this.baixarArquivo(nome, html, 'text/html');
    this.showToast(ok ? 'Arquivo ' + nome + ' gerado. Abra e imprima.' : 'Não consegui gerar o arquivo aqui.', ok ? 'ok' : 'erro');
  }
  // ---- Roteiro do Diagnóstico Inicial de um escopo (PPGP 2026): o que saber, riscos, entregáveis e etapas.
  roteiroEscopo(esc) {
    const e = (t) => this.esc(t);
    const linhas = '<div class="linhas"><span></span><span></span></div>';
    const saber = (esc.saber || []).map((q, i) => '<li><b>' + (i + 1) + '.</b> ' + e(q) + linhas + '</li>').join('');
    const riscos = (esc.riscos || []).map((q) => '<li><span class="cb"></span>' + e(q) + '</li>').join('');
    const entreg = (esc.entregaveis || []).map((q) => '<li>• ' + e(q.nome) + '</li>').join('');
    let frente = null;
    const etapas = (esc.etapas || []).map((q) => { const h = q.frente && q.frente !== frente ? '<li class="fr">' + e(q.frente) + '</li>' : ''; frente = q.frente || frente; return h + '<li><b>' + q.ordem + '.</b> ' + e(q.nome) + '</li>'; }).join('');
    const estudar = (esc.estudar || []).map((q) => '<li><span class="cb"></span>' + e(q.nome) + '</li>').join('');
    const pdf = (esc.fontes || []).find(f => f.tipo === 'pdf');
    const md = (esc.fontes || []).find(f => f.tipo === 'md');
    return '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>' + e(esc.nome) + ' — roteiro do Diagnóstico Inicial</title><style>' +
      '@page{size:A4;margin:16mm}body{font:12.5pt/1.45 -apple-system,"Segoe UI",Roboto,sans-serif;color:#172A30;margin:0;padding:24px;max-width:190mm}' +
      'h1{font-size:22pt;margin:0 0 4px}h2{font-size:13pt;margin:22px 0 8px;color:#1E7C92;text-transform:uppercase;letter-spacing:.04em}' +
      '.meta{display:flex;gap:18px;flex-wrap:wrap;margin:14px 0 6px;font-size:11pt;color:#5E747B}.meta span{border-bottom:1px solid #9DAEB4;min-width:150px;padding:0 4px 2px}' +
      'ul,ol{margin:0;padding-left:0;list-style:none}li{margin:0 0 8px;page-break-inside:avoid}.cb{display:inline-block;width:11px;height:11px;border:1.5px solid #3C545B;border-radius:3px;margin:0 8px -1px 0}' +
      '.linhas span{display:block;border-bottom:1px solid #C9DBE0;height:20px}.linhas{margin:4px 0 2px 18px}.cols{columns:2;column-gap:10mm}.fr{font-weight:700;color:#5E747B;margin-top:6px}' +
      '.risco{background:#FBF1E0;border-radius:8px;padding:10px 14px}.nota{color:#8AA0A7;font-size:9.5pt;margin-top:24px}' +
      '.print{position:fixed;top:12px;right:12px;border:none;background:#3DAFC7;color:#fff;font:600 11pt sans-serif;padding:9px 14px;border-radius:9px;cursor:pointer}@media print{.print{display:none}body{padding:0}}' +
      '</style></head><body><button class="print" onclick="window.print()">Imprimir</button>' +
      '<div style="font-size:9.5pt;color:#8AA0A7;letter-spacing:.06em;text-transform:uppercase">Hangar · Produtiva Júnior · roteiro do Diagnóstico Inicial</div>' +
      '<h1>' + e(esc.nome) + '</h1><div style="color:#5E747B">' + e(esc.descricao || '') + '</div>' +
      '<div class="meta"><span>Cliente: </span><span>Data: </span><span>Gerente: </span><span>Consultores: </span></div>' +
      (saber ? '<h2>O que precisamos saber do cliente</h2><ol>' + saber + '</ol>' : '') +
      (riscos ? '<h2>Pontos de risco — alinhe na reunião</h2><div class="risco"><ul>' + riscos + '</ul></div>' : '') +
      (entreg ? '<h2>O que vamos entregar</h2><ul class="cols">' + entreg + '</ul>' : '') +
      (etapas ? '<h2>Como o projeto acontece</h2><ul class="cols">' + etapas + '</ul>' : '') +
      (estudar ? '<h2>Para a equipe estudar antes</h2><ul>' + estudar + '</ul>' : '') +
      '<div class="nota">Fonte: ' + e([md ? md.nome : '', pdf ? 'Revisão dos Escopos (PPGP 2026)' : ''].filter(Boolean).join(' e ') || 'Hangar') + '.</div></body></html>';
  }
  abrirRoteiro(esc) {
    const html = this.roteiroEscopo(esc); const nome = this.slugDe(esc.nome) + '-diagnostico-inicial.html';
    if (typeof window !== 'undefined') window.__hangarUltimoMaterial = { nome, html };
    try { this.abrirLink(URL.createObjectURL(new Blob([html], { type: 'text/html' }))); this.showToast('Roteiro aberto em outra aba. Use Ctrl+P para imprimir.'); }
    catch (e) { this.showToast('Não consegui abrir aqui. Use "Baixar (.html)".', 'erro'); }
  }
  baixarRoteiro(esc) {
    const html = this.roteiroEscopo(esc); const nome = this.slugDe(esc.nome) + '-diagnostico-inicial.html';
    if (typeof window !== 'undefined') window.__hangarUltimoMaterial = { nome, html };
    const ok = this.baixarArquivo(nome, html, 'text/html');
    this.showToast(ok ? 'Arquivo ' + nome + ' gerado. Abra e imprima.' : 'Não consegui gerar o arquivo aqui.', ok ? 'ok' : 'erro');
  }
  // Checklist "O que saber" marcado durante a reunião: fica no navegador, por escopo.
  toggleSaber(escopoId, i) {
    this.setState(st => {
      const atual = new Set((st.saberFeitos || {})[escopoId] || []);
      atual.has(i) ? atual.delete(i) : atual.add(i);
      const saberFeitos = { ...(st.saberFeitos || {}), [escopoId]: [...atual] };
      this.salvarLocal('hangar.saber', saberFeitos);
      return { saberFeitos };
    });
  }
  limparSaber(escopoId) { this.pedirConfirmacao({ titulo:'Desmarcar o checklist?', texto:'Todos os itens de "O que saber" deste escopo voltam a ficar pendentes.', label:'Desmarcar', ok:() => this.limparSaberAgora(escopoId) }); }
  limparSaberAgora(escopoId) { this.setState(st => { const saberFeitos = { ...(st.saberFeitos || {}), [escopoId]: [] }; this.salvarLocal('hangar.saber', saberFeitos); return { saberFeitos }; }); }
  irPara(id) { if (typeof document === 'undefined') return; const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior:'smooth', block:'start' }); }
  // Índice cliente → escopos em que ele aparece como case de referência no PPGP 2026.
  clientesPPGP() {
    if (!this._clientes) {
      this._clientes = {};
      for (const e of this.ESCOPOS) for (const c of (e.casesReferencia||[])) {
        if (c.tipo === 'cronograma') continue;
        const k = this.normaliza(c.nome);
        (this._clientes[k] = this._clientes[k] || { nome:c.nome, escopos:[] }).escopos.push(e);
      }
    }
    return this._clientes;
  }

  linhas(t) { return String(t || '').split('\n').map(x => x.trim()).filter(Boolean); }
  // Aceita "2026-03" (mar 2026) e "2026-03-19" (19 mar 2026).
  fmtMes(s) { const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(s || ''); if (!m) return s || ''; const meses = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez']; return (m[3] ? +m[3] + ' ' : '') + meses[+m[2]-1] + ' ' + m[1]; }

  formCaseVazio() {
    const eu = this.carregarLocal('hangar.eu', {});
    return { cliente:'', segmento:'', porte:'', cidade:'', escopoId:'', escopoNome:'', inicio:'', fim:'', duracaoDias:'',
      gerenteNome:'', gerenteEmail:'', gerenteZap:'', c1Nome:'', c1Email:'', c1Zap:'', c2Nome:'', c2Email:'', c2Zap:'', c3Nome:'', c3Email:'', c3Zap:'',
      resumo:'', desafio:'', solucao:'', resultados:'', aprendizados:'', depoimento:'', tags:'',
      ferramentas:[], documentos:[{ nome:'', tipo:(DADOS.taxonomia.documentosCase||[])[3] || 'Outro', url:'' }],
      fotoDados:'', fotoLink:'', fotoLegenda:'',
      videoUrl:'', videoQuem:'Gerente e consultores', videoDuracao:'',
      meuNome: eu.nome || '', meuEmail: eu.email || '' };
  }
  validarCase(f) {
    if (!f.cliente.trim()) return 'Informe o nome do cliente.';
    if (!f.segmento.trim()) return 'Informe o segmento do cliente.';
    if (!f.escopoId && !f.escopoNome.trim()) return 'Escolha o escopo do projeto (ou descreva em "Outro").';
    if (!f.gerenteNome.trim() || !f.c1Nome.trim() || !f.c2Nome.trim()) return 'A equipe precisa de 1 gerente e pelo menos 2 consultores com nome.';
    if (!f.c3Nome.trim() && (f.c3Email.trim() || f.c3Zap.trim())) return 'Informe o nome do consultor 3 (ou apague o e-mail e o WhatsApp dele).';
    if (f.resumo.trim().length < 20) return 'Escreva um resumo do projeto com pelo menos duas frases.';
    for (const d of [f.inicio, f.fim]) if (d && !/^\d{4}-(0[1-9]|1[0-2])(-\d{2})?$/.test(this.dataCase(d))) return 'Datas do projeto no formato mês/ano, ex.: 03/2026.';
    const emails = [f.gerenteEmail, f.c1Email, f.c2Email, f.c3Email, f.meuEmail].filter(Boolean);
    if (emails.some(e => !/^[^@\s]+@produtivajunior\.com\.br$/.test(e.trim()))) return 'Use e-mails @produtivajunior.com.br na equipe.';
    for (const z of [f.gerenteZap, f.c1Zap, f.c2Zap, f.c3Zap]) { const d = this.soDigitos(z); if (z && (d.length < 10 || d.length > 13)) return 'WhatsApp com DDD, só números (ex.: 84 99999-0000).'; }
    for (const d of f.documentos) { if ((d.nome || d.url) && !/^https:\/\//.test(d.url || '') && !/^data:application\/pdf/.test(d.url || '')) return 'Cada documento precisa de um link https (Drive) ou de um PDF anexado.'; }
    if (f.videoUrl && !/^https:\/\//.test(f.videoUrl.trim())) return 'O link do vídeo precisa começar com https://.';
    if (!f.fotoDados && f.fotoLink && !/^https:\/\//.test(f.fotoLink.trim())) return 'O link da foto precisa começar com https:// (Drive).';
    if (!f.meuNome.trim()) return 'Diga quem está cadastrando (seu nome).';
    return '';
  }
  montarCase(f) {
    const inicio = this.dataCase(f.inicio), fim = this.dataCase(f.fim);
    const ano = (fim || inicio || this.hoje()).slice(0, 4);
    const escopo = this.ESCOPOS.find(e => e.id === f.escopoId);
    const pessoa = (n, e, z) => ({ nome: n.trim(), email: (e || '').trim(), whatsapp: this.soDigitos(z) });
    return {
      id: [this.slugDe(f.cliente), ano, this.slugDe(escopo ? escopo.nome : f.escopoNome)].filter(Boolean).join('-'),
      cliente: f.cliente.trim(), segmento: f.segmento.trim(), porte: f.porte || '', cidade: f.cidade.trim(),
      escopoId: escopo ? escopo.id : null, escopoNome: escopo ? escopo.nome : f.escopoNome.trim(),
      periodo: { inicio, fim }, duracaoDias: f.duracaoDias ? Number(f.duracaoDias) : null, duracaoUteis: !!f.duracaoDias,
      equipe: { gerente: pessoa(f.gerenteNome, f.gerenteEmail, f.gerenteZap), consultores: [pessoa(f.c1Nome, f.c1Email, f.c1Zap), pessoa(f.c2Nome, f.c2Email, f.c2Zap)].concat(f.c3Nome.trim() ? [pessoa(f.c3Nome, f.c3Email, f.c3Zap)] : []) },
      resumo: f.resumo.trim(), desafio: f.desafio.trim(), solucao: f.solucao.trim(),
      resultados: this.linhas(f.resultados), aprendizados: this.linhas(f.aprendizados),
      ferramentas: f.ferramentas.slice(),
      documentos: f.documentos.filter(d => d.url).map(d => ({ nome: d.nome.trim() || (/^data:/.test(d.url) ? 'Documento.pdf' : (d.tipo || 'Documento')), tipo: d.tipo, url: d.url.trim() })),
      foto: (f.fotoDados || f.fotoLink.trim()) ? { url: f.fotoDados || f.fotoLink.trim(), legenda: (f.fotoLegenda || '').trim() } : null,
      video: f.videoUrl.trim() ? { url: f.videoUrl.trim(), quem: f.videoQuem.trim(), duracao: f.videoDuracao.trim() } : null,
      depoimentoCliente: f.depoimento.trim(), tags: f.tags.split(',').map(x => x.trim()).filter(Boolean),
      cadastradoPor: pessoa(f.meuNome, f.meuEmail), atualizado: this.hoje(),
    };
  }
  // Case editado mantém o id (o arquivo substitui o anterior no CIEP), quem cadastrou e os campos que o formulário não tem.
  montarCaseFinal(f) {
    const c = this.montarCase(f); const id = this.state.caseEditandoId;
    if (!id) return c;
    const { local, capaLocal, edicaoLocal, editadoPor, ...orig } = this.allCases().find(x => x.id === id) || {};
    const cadastrou = orig.cadastradoPor && orig.cadastradoPor.nome ? orig.cadastradoPor : c.cadastradoPor;
    const final = { ...orig, ...c, id, cadastradoPor: cadastrou };
    if (this.normaliza(c.cadastradoPor.nome) !== this.normaliza(cadastrou.nome)) final.editadoPor = c.cadastradoPor;
    return final;
  }
  publishCase() {
    const f = this.state.formCase;
    const erro = this.validarCase(f);
    if (erro) { this.setState({ caseErro: erro }); return; }
    const editando = this.state.caseEditandoId;
    const c = this.montarCaseFinal(f);
    if (editando && this.CASES.some(x => x.id === editando)) c.edicaoLocal = true;
    const casesLocais = [c].concat(this.state.casesLocais.filter(x => x.id !== c.id));
    const guardou = this.salvarLocal('hangar.casesLocais', casesLocais);
    const eu = { nome: f.meuNome.trim(), email: f.meuEmail.trim() };
    this.salvarLocal('hangar.eu', eu);
    this.setState({ casesLocais, eu, caseErro: '', formCase: this.formCaseVazio(), caseEditandoId: null });
    // Sem espaço no navegador (fotos grandes) o case fica só nesta sessão: avisa para baixar já.
    this.showToast(!guardou ? 'O navegador não guardou o case (sem espaço). Baixe o arquivo agora para não perder.'
      : editando ? 'Alterações salvas neste navegador. Baixe o case de novo e envie ao CIEP para atualizar para todos.'
      : 'Case salvo neste navegador. Baixe o arquivo e envie ao CIEP para publicar para todos.', guardou ? 'ok' : 'erro');
    this.openCase(c.id);
  }
  // Caminho inverso de montarCase: o case salvo volta para o formulário para completar depois (documentos, vídeo, foto…).
  caseParaForm(c) {
    const vazio = this.formCaseVazio(); const eq = c.equipe || {}; const cons = eq.consultores || [];
    const p = (x) => ({ nome: (x && x.nome) || '', email: (x && x.email) || '', zap: (x && x.whatsapp) || '' });
    const g = p(eq.gerente), c1 = p(cons[0]), c2 = p(cons[1]), c3 = p(cons[2]);
    const foto = c.foto && c.foto.url ? c.foto : null;
    const docs = (c.documentos || []).map(d => ({ nome: d.nome || '', tipo: d.tipo || 'Outro', url: d.url || '' }));
    return { ...vazio,
      cliente: c.cliente || '', segmento: c.segmento || '', porte: c.porte || '', cidade: c.cidade || '',
      escopoId: c.escopoId && this.escopoPorId(c.escopoId) ? this.escopoPorId(c.escopoId).id : '', escopoNome: c.escopoId && this.escopoPorId(c.escopoId) ? '' : (c.escopoNome || ''),
      inicio: (c.periodo || {}).inicio || '', fim: (c.periodo || {}).fim || '', duracaoDias: c.duracaoDias ? String(c.duracaoDias) : '',
      gerenteNome: g.nome, gerenteEmail: g.email, gerenteZap: g.zap, c1Nome: c1.nome, c1Email: c1.email, c1Zap: c1.zap,
      c2Nome: c2.nome, c2Email: c2.email, c2Zap: c2.zap, c3Nome: c3.nome, c3Email: c3.email, c3Zap: c3.zap,
      resumo: c.resumo || '', desafio: c.desafio || '', solucao: c.solucao || '',
      resultados: (c.resultados || []).join('\n'), aprendizados: (c.aprendizados || []).join('\n'),
      depoimento: c.depoimentoCliente || '', tags: (c.tags || []).join(', '), ferramentas: (c.ferramentas || []).slice(),
      documentos: docs.length ? docs : vazio.documentos,
      fotoDados: foto && /^data:/.test(foto.url) ? foto.url : '', fotoLink: foto && !/^data:/.test(foto.url) ? foto.url : '', fotoLegenda: (foto && foto.legenda) || '',
      videoUrl: (c.video && c.video.url) || '', videoQuem: (c.video && c.video.quem) || vazio.videoQuem, videoDuracao: (c.video && c.video.duracao) || '',
      meuNome: vazio.meuNome || ((c.cadastradoPor || {}).nome || ''), meuEmail: vazio.meuNome ? vazio.meuEmail : ((c.cadastradoPor || {}).email || '') };
  }
  formCaseTemAlgo(f) {
    const vazio = this.formCaseVazio();
    return Object.keys(f).some(k => !/^(meuNome|meuEmail)$/.test(k) && JSON.stringify(f[k]) !== JSON.stringify(vazio[k]));
  }
  editarCase(id) {
    const c = this.allCases().find(x => x.id === id); if (!c) return;
    const ir = () => { if (typeof window !== 'undefined') window.scrollTo(0, 0); };
    if (this.state.caseEditandoId === id) { this.setState({ screen: 'novo-case', caseErro: '' }); ir(); return; }
    const abrir = () => { this.setState({ formCase: this.caseParaForm(c), caseEditandoId: id, caseErro: '', screen: 'novo-case' }); ir(); };
    const f = this.state.formCase;
    if (!this.formCaseTemAlgo(f)) { abrir(); return; }
    this.pedirConfirmacao({ titulo: 'Trocar o que está no formulário?', texto: 'O formulário de case tem um cadastro em andamento (', destaque: f.cliente.trim() || 'sem nome',
      textoFim: '). Editar este case substitui o que está lá.', label: 'Editar mesmo assim', ok: abrir });
  }
  cancelarEdicaoCase() {
    const id = this.state.caseEditandoId;
    this.setState({ formCase: this.formCaseVazio(), caseEditandoId: null, caseErro: '' });
    if (id && this.allCases().some(x => x.id === id)) this.openCase(id); else this.nav('cases');
  }
  // Gera o arquivo do case para enviar ao CIEP. Guarda o último em window para o smoke conferir.
  baixarJson(c) {
    const { local, capaLocal, edicaoLocal, ...limpo } = c;
    const json = JSON.stringify(limpo, null, 2);
    const nome = 'case-' + limpo.id + '.json';
    if (typeof document === 'undefined') return;
    const ok = this.baixarArquivo(nome, json, 'application/json');
    this.showToast(ok ? 'Arquivo ' + nome + ' gerado. Envie ao CIEP.' : 'Não consegui gerar o arquivo aqui. Use "Copiar JSON".', ok ? 'ok' : 'erro');
  }
  copiarJson(c) {
    const { local, capaLocal, edicaoLocal, ...limpo } = c;
    const json = JSON.stringify(limpo, null, 2);
    const ok = () => this.showToast('JSON do case copiado. Cole numa mensagem para o CIEP.');
    const falhou = () => this.showToast('Não consegui copiar automaticamente. Use "Baixar case (.json)".', 'erro');
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) navigator.clipboard.writeText(json).then(ok, falhou);
      else falhou();
    } catch (e) { falhou(); }
  }
  openCase(id) { this.setState({ screen:'case', caseId:id, videoForm:null, videoPlay:null }); if(typeof window!=='undefined') window.scrollTo(0,0); }
  openNovoCase(prefill) {
    const pre = prefill && typeof prefill === 'object' && !prefill.target ? prefill : null;
    if (this.state.caseEditandoId) this.setState({ caseEditandoId: null, formCase: this.formCaseVazio() });
    const f = this.state.caseEditandoId ? this.formCaseVazio() : this.state.formCase;
    // Só preenche o que está vazio: um rascunho em andamento de outro cliente não é apagado.
    const outro = pre && pre.cliente && f.cliente.trim() && this.normaliza(f.cliente.trim()) !== this.normaliza(pre.cliente);
    const formCase = pre && !outro ? { ...f, cliente: f.cliente || pre.cliente || '', escopoId: f.escopoId || pre.escopoId || '' } : f;
    this.setState({ screen:'novo-case', caseErro:'', formCase });
    if (outro) this.showToast('Você já tem um case em andamento (' + f.cliente + '). Ele foi mantido; use "Limpar" para começar o de ' + pre.cliente + '.');
    if(typeof window!=='undefined') window.scrollTo(0,0);
  }
  // Ações que apagam algo passam por aqui: { titulo, texto, destaque?, textoFim?, label, ok }. Esc ou "Cancelar" fecham.
  pedirConfirmacao(cfg, e) { if (e && e.stopPropagation) e.stopPropagation(); this.setState({ confirm: { label:'Remover', ...cfg } }); }
  cancelarConfirmacao() { this.setState({ confirm:null }); }
  confirmar() { const c = this.state.confirm; this.setState({ confirm:null }); if (c && typeof c.ok === 'function') c.ok(); }
  pedirRemoverCase(id, e) {
    const c = this.allCases().find(x => x.id === id) || {};
    if (c.edicaoLocal) { this.pedirConfirmacao({ titulo:'Desfazer suas alterações?', texto:'O case de ', destaque:c.cliente || '', textoFim:' volta a ficar como foi publicado pelo CIEP. O que você editou neste navegador se perde.', label:'Desfazer', ok:() => this.removerCase(id) }, e); return; }
    this.pedirConfirmacao({ titulo:'Remover case?', texto:'O case de ', destaque:c.cliente || '', textoFim:' vai ser apagado deste navegador. Se ele ainda não foi enviado ao CIEP, essa cópia se perde.', ok:() => this.removerCase(id) }, e);
  }
  // Só remove do navegador de quem cadastrou: sem backend, não existe "publicado para todos" a desfazer daqui.
  removerCase(id) {
    const casesLocais = this.state.casesLocais.filter(c => c.id !== id);
    this.salvarLocal('hangar.casesLocais', casesLocais);
    const publicado = this.CASES.some(c => c.id === id);
    this.setState({ casesLocais, confirm:null, screen: publicado ? 'case' : 'cases', caseId: publicado ? id : null, caseEditandoId: this.state.caseEditandoId === id ? null : this.state.caseEditandoId });
    if (typeof window !== 'undefined') window.scrollTo(0,0);
    this.showToast(publicado ? 'Alterações desfeitas: o case voltou a ficar como o CIEP publicou.' : 'Case removido deste navegador.');
  }

  decorateCase(c) {
    const escopo = c.escopoId ? this.escopoPorId(c.escopoId) : null;
    const escopoNome = escopo ? escopo.nome : (c.escopoNome || 'Escopo não informado');
    const g = escopo ? (this.TAXONOMIA.gruposEscopo[escopo.grupo] || {}) : {};
    const eq = c.equipe || {}; const cons = eq.consultores || [];
    const escopoRotulo = escopo ? escopo.nome : (c.escopoNome || 'o projeto');
    const msg = (x) => 'Oi ' + (x.nome || '').split(' ')[0] + ', vi o case ' + (c.cliente || '') + ' no Hangar e queria tirar uma dúvida sobre ' + escopoRotulo + '.';
    const equipe = [{ ...(eq.gerente||{}), papel:'Gerente' }].concat(cons.map(x => ({ ...x, papel:'Consultor' })))
      .filter(x => x.nome).map(x => {
        const zap = this.soDigitos(x.whatsapp); const zapIntl = zap ? ((zap.length <= 11) ? '55' + zap : zap) : '';
        return { ...x, iniciais: this.initials(x.nome), hasEmail: !!x.email, hasZap: !!zap, hasContato: !!(x.email || zap),
          emailUrl: x.email ? 'mailto:' + x.email + '?subject=' + encodeURIComponent('Dúvida sobre o case ' + (c.cliente || '') + ' (Hangar)') + '&body=' + encodeURIComponent(msg(x)) : '',
          zapUrl: zap ? 'https://wa.me/' + zapIntl + '?text=' + encodeURIComponent(msg(x)) : '' };
      });
    const hasContatos = equipe.some(x => x.hasContato);
    const ferramentas = (c.ferramentas || []).map(fid => this.allData().find(d => d.id === fid)).filter(Boolean).map(d => this.decorate(d));
    // Dentro do artifact, window.open não abre para a maioria dos visitantes: link https vira <a href> de verdade.
    const docs = (c.documentos || []).map(d => {
      const isPdf = /^data:/.test(d.url || ''); const isLink = /^https:\/\//.test(d.url || '');
      const nomeEhUrl = /^https?:\/\//.test(d.nome || '');
      return { ...d, nome: nomeEhUrl ? (d.tipo || 'Documento') : d.nome, ext: this.extOf(nomeEhUrl ? { tipo: d.tipo } : d),
        isPdf, isLink, href: isLink ? d.url : '', btnLabel: isPdf ? 'Abrir PDF' : /canva\.(link|com)\//.test(d.url || '') ? 'Abrir no Canva' : /drive\.google|docs\.google/.test(d.url || '') ? 'Abrir no Drive' : 'Abrir link',
        abrir: (e) => { if(e&&e.stopPropagation)e.stopPropagation(); this.abrirDataUrl(d.url); } };
    });
    const video = c.video && c.video.url ? c.video : null;
    const embed = video ? this.embedDe(video.url) : '';
    const vInfo = video ? this.videoInfo(video.url) : { fonte: '', thumb: '' };
    const foto = c.foto && c.foto.url ? c.foto : null;
    const fotoSrc = foto ? this.fotoSrc(foto.url) : '';
    // Sem foto, a galeria mostra um cartão na cor do grupo do escopo com as iniciais do cliente.
    const inicial = this.initials(c.cliente || '?');
    const placeholderBg = 'linear-gradient(150deg,' + (g.bg || '#ECEFF7') + ' 0%,' + (g.cor || '#4E5E96') + ' 160%)';
    const periodoFmt = [this.fmtMes((c.periodo||{}).inicio), this.fmtMes((c.periodo||{}).fim)].filter(Boolean).join(' – ');
    const ano = ((c.periodo||{}).fim || (c.periodo||{}).inicio || c.atualizado || '').slice(0, 4);
    return { ...c, escopoNome, escopoCor: g.cor || '#4E5E96', escopoBg: g.bg || '#ECEFF7', hasEscopo: !!escopo,
      abrirEscopo: () => { if (escopo) this.openEscopo(escopo.id); },
      equipe, equipeResumo: equipe.map(x => x.nome.split(' ')[0]).join(', '), hasContatos,
      ferramentas, hasFerramentas: ferramentas.length > 0, docs, nDocs: docs.length, hasDocs: docs.length > 0,
      video, hasVideo: !!video, videoEmbed: embed, hasVideoEmbed: !!embed, videoLink: video ? video.url : '',
      foto, hasFoto: !!fotoSrc, semFoto: !fotoSrc, fotoSrc, fotoLegenda: foto ? (foto.legenda || '') : '', hasFotoLegenda: !!(foto && foto.legenda), inicial, placeholderBg,
      periodoFmt: periodoFmt || (ano ? String(ano) : ''), ano, duracaoFmt: c.duracaoDias ? c.duracaoDias + (c.duracaoUteis ? ' dias úteis' : ' dias') : '',
      resultados: c.resultados || [], hasResultados: !!(c.resultados && c.resultados.length), resultadoDestaque: (c.resultados && c.resultados[0]) || c.resumo,
      aprendizados: c.aprendizados || [], hasAprendizados: !!(c.aprendizados && c.aprendizados.length),
      hasDesafio: !!c.desafio, hasSolucao: !!c.solucao, hasDepoimento: !!c.depoimentoCliente,
      tags: c.tags || [], hasTags: !!(c.tags && c.tags.length), local: !!c.local,
      cadastradoTexto: 'Cadastrado por ' + ((c.cadastradoPor||{}).nome || '—') + (c.editadoPor && c.editadoPor.nome ? ' · editado por ' + c.editadoPor.nome : '') + ' · ' + this.fmtData(c.atualizado),
      editar: () => this.editarCase(c.id), edicaoLocal: !!c.edicaoLocal,
      // O que ainda falta no case (para completar depois pelo "Editar case")
      ...(() => { const f = [!docs.length && 'documentos', !video && 'vídeo da equipe', !fotoSrc && 'foto de capa', !(c.resultados && c.resultados.length) && 'resultados'].filter(Boolean);
        return { hasPendencias: f.length > 0, pendenciasTexto: f.length ? 'Ainda falta: ' + f.join(', ').replace(/, ([^,]*)$/, ' e $1') + '.' : '' }; })(),
      open: () => this.openCase(c.id), baixar: (e) => { if(e&&e.stopPropagation)e.stopPropagation(); this.baixarJson(c); }, copiar: () => this.copiarJson(c),
      escolherCapa: (e) => this.escolherCapa(c.id, e), removerCapa: (e) => this.removerCapa(c.id, e),
      capaLabel: fotoSrc ? 'Trocar capa' : 'Adicionar capa', capaLabelFicha: fotoSrc ? 'Trocar foto de capa' : 'Adicionar foto de capa',
      podeRemoverCapa: c.local ? !!fotoSrc : !!c.capaLocal, capaLocal: !!c.capaLocal,
      videoFonte: vInfo.fonte,
      // Foto do case entra como <img> (data URL tem ';' e quebraria o style); sem foto, a miniatura do vídeo vai no fundo.
      posterFoto: fotoSrc, hasPosterFoto: !!fotoSrc,
      posterImagem: !fotoSrc && vInfo.thumb ? "url('" + vInfo.thumb + "')" : 'none',
      posterGradiente: 'linear-gradient(140deg,#123640 0%,#1B5664 55%,' + (g.cor || '#2E8FA6') + ' 150%)',
      mostrarPlayer: !!embed && this.state.videoPlay === c.id && !this.state.embedBloqueado,
      mostrarPoster: !(!!embed && this.state.videoPlay === c.id && !this.state.embedBloqueado),
      posterTocaAqui: !!embed && !this.state.embedBloqueado, posterAbreFora: !embed || !!this.state.embedBloqueado,
      videoPlayerSrc: embed ? embed + (/youtube/.test(embed) ? '?autoplay=1&rel=0' : '') : '',
      tocarVideo: () => this.setState({ videoPlay: c.id }),
      posterRodapeAqui: [video && video.quem, video && video.duracao, 'clique para assistir'].filter(Boolean).join(' · '),
      posterRodapeFora: [video && video.quem, video && video.duracao, 'abre ' + (vInfo.fonte === 'Link externo' ? 'o link' : 'no ' + vInfo.fonte) + ' ↗'].filter(Boolean).join(' · '),
      podeEditarVideo: !!c.local || !!c.edicaoLocal, semVideoEditavel: !video && (!!c.local || !!c.edicaoLocal), alteracaoLocal: !!c.capaLocal || !!c.edicaoLocal,
      avisoLocal: c.edicaoLocal ? 'Suas alterações neste case só existem neste navegador.' : 'A capa nova só existe neste navegador.',
      desfazerEdicao: (e) => this.pedirRemoverCase(c.id, e),
      podeRemoverVideo: (!!c.local || !!c.edicaoLocal) && !!video, videoMeta: video ? [video.quem, video.duracao].filter(Boolean).join(' · ') : '',
      abrirVideoForm: () => this.abrirVideoForm(c), removerVideo: () => this.pedirConfirmacao({ titulo:'Remover o vídeo?', texto:'O vídeo deste case vai ser removido.', ok:() => this.aplicarVideo(c.id, null) }),
      remover: (e) => this.pedirRemoverCase(c.id, e) };
  }
  // Textos do case que a busca lê (o primeiro é o título; os seguintes servem para o trecho do resultado).
  textosCase(c) {
    const escopo = c.escopoId ? this.escopoPorId(c.escopoId) : null;
    const eq = c.equipe || {};
    return [c.cliente, c.resumo, c.desafio, c.solucao, ...(c.resultados||[]), ...(c.aprendizados||[]), c.depoimentoCliente,
      c.segmento, c.porte, c.cidade, escopo ? escopo.nome : c.escopoNome, ...(c.tags||[]), (eq.gerente||{}).nome, ...((eq.consultores||[]).map(x=>x.nome)),
      ...((c.ferramentas||[]).map(fid => (this.allData().find(d=>d.id===fid)||{}).nome)), ...((c.documentos||[]).map(d=>d.nome))];
  }
  // Texto completo do case (sem acento e sem caixa), usado na busca de Cases e na da Biblioteca.
  caseBate(c, termos) { return this.bateTermos(this.normaliza(this.textosCase(c).join(' ')), termos); }

  // ---- Busca geral
  // Cada palavra digitada precisa aparecer, em qualquer ordem, sem acento e sem caixa ("custo setor" acha
  // "custeio por setor"). Palavras vazias (de, da, para…) só contam quando a busca é só delas.
  PALAVRAS_VAZIAS = new Set(['a','o','as','os','e','de','da','do','das','dos','em','no','na','nos','nas','um','uma','para','por','com','que']);
  termosDe(q) {
    const t = this.normaliza(q).split(/[\s,;:/]+/).filter(Boolean);
    const uteis = t.filter(x => !this.PALAVRAS_VAZIAS.has(x));
    return uteis.length ? uteis : t;
  }
  bateTermos(hay, termos) { return termos.every(t => hay.includes(t)); }
  // Relevância: o termo no título vale mais que no corpo; título igual ou que começa com a busca, mais ainda.
  pontuar(titulo, hay, termos, frase) {
    const tit = this.normaliza(titulo);
    let p = tit === frase ? 100 : tit.startsWith(frase) ? 50 : tit.includes(frase) ? 30 : 0;
    for (const t of termos) if (tit.includes(t)) p += 10;
    if (hay.includes(frase)) p += 3;
    // quem cita o termo mais vezes vem antes (até 10 pontos)
    let n = 0; for (const t of termos) { let i = hay.indexOf(t); while (i >= 0 && n < 10) { n++; i = hay.indexOf(t, i + t.length); } }
    return p + n;
  }
  // Trecho em volta da primeira ocorrência, com o termo separado para aparecer destacado.
  trechoDe(textos, termos) {
    for (const bruto of textos) {
      const txt = String(bruto || '').replace(/\s+/g, ' ').trim(); if (!txt) continue;
      const n = this.normaliza(txt);
      for (const t of termos) {
        const i = n.indexOf(t); if (i < 0) continue;
        // sem correspondência letra a letra (caractere que muda de tamanho ao normalizar): trecho sem destaque
        if (n.length !== txt.length) return { antes: txt.length > 150 ? txt.slice(0, 150) + '…' : txt, achado: '', depois: '' };
        const ini = Math.max(0, i - 40), fim = Math.min(txt.length, i + t.length + 110);
        return { antes: (ini > 0 ? '…' : '') + txt.slice(ini, i), achado: txt.slice(i, i + t.length), depois: txt.slice(i + t.length, fim) + (fim < txt.length ? '…' : '') };
      }
    }
    return null;
  }
  // Todas as strings de um objeto do JSON (para auxílios, áreas…), menos ids, links e metadados.
  textosDe(x) {
    if (x == null) return [];
    if (typeof x === 'string') return [x];
    if (Array.isArray(x)) return x.flatMap(v => this.textosDe(v));
    if (typeof x === 'object') return Object.keys(x).filter(k => !/^(id|origem|url|tela|cor|bg|pendente|_comentario)$/.test(k)).flatMap(k => this.textosDe(x[k]));
    return [];
  }
  // Vai para outra tela e rola até a seção (a tela precisa renderizar antes).
  irParaTela(tela, ancora, extra) {
    this.setState({ screen: tela, ...(extra || {}) });
    if (typeof window !== 'undefined') { window.scrollTo(0, 0); if (ancora) setTimeout(() => this.irPara(ancora), 80); }
  }
  // Tudo do Hangar que bate com a busca, fora as ferramentas (que a Biblioteca já lista): escopos, glossário,
  // trilha, Como funciona, Auxílios e problemas do Recomendar. Cada grupo vem ordenado por relevância.
  buscaGeral(q) {
    const termos = this.termosDe(q); const frase = termos.join(' ');
    if (!frase || frase.length < 2) return [];
    const P = this.PRODUTIVA; const gruposEsc = this.TAXONOMIA.gruposEscopo || {};
    const fontes = [
      { key:'escopos', label:'Escopos', itens: this.ESCOPOS.map(e => ({ titulo: e.nome, sub: 'Escopo · ' + ((gruposEsc[e.grupo] || {}).label || e.grupo),
          textos: [e.nome, e.descricao, ...(e.etapas||[]).map(x=>x.nome), ...(e.entregaveis||[]).map(x=>x.nome), ...(e.estudar||[]).map(x=>x.nome), ...(e.saber||[]), ...(e.riscos||[]), ...(e.casesReferencia||[]).map(x=>x.nome)],
          extra: [...(e.etapas||[]), ...(e.entregaveis||[]), ...(e.estudar||[])].flatMap(x => (x.ferramentas||[]).map(fid => (this.allData().find(d=>d.id===fid)||{}).nome)),
          open: () => this.openEscopo(e.id) })) },
      { key:'glossario', label:'Glossário', itens: (this.TRILHA.glossario || []).map(g => ({ titulo: g.sigla + (g.nome ? ' — ' + g.nome : ''), sub: 'Glossário',
          textos: [g.sigla, g.nome, g.definicao], open: () => this.irParaTela('comece', 'glossario', { glossQuery: g.sigla }) })) },
      { key:'questoes', label:'Questões do PSGP', itens: this.QUESTOES.cards.map(c => ({ titulo: c.pergunta, sub: 'Questão · ' + this.qNomeArea(c) + this.qSufixoOrigem(c),
          textos: [c.pergunta, c.resposta], open: () => this.qAbrirBusca(c.id) })) },
      { key:'treinamentos', label:'Treinamentos', itens: this.TREINOS.flatMap(t => (t.modulos || []).map((m, i) => ({ titulo: m.titulo, sub: 'Treinamento ' + t.titulo + ' · módulo ' + (i + 1),
          textos: [m.titulo, m.resumo, ...this.textosDe(m.blocos), ...(m.quiz || []).map(q => q.pergunta)], open: () => this.abrirTreino(t.id, i) }))) },
      { key:'trilha', label:'Comece aqui', itens: (this.TRILHA.passos || []).map((p, i) => ({ titulo: p.titulo, sub: 'Comece aqui · passo ' + (i + 1),
          textos: [p.titulo, p.texto], open: () => this.irParaTela('comece', 'trilha-' + p.id) })) },
      { key:'produtiva', label:'Como funciona a Produtiva', itens: [
          ...(P.oQueE && P.oQueE.titulo ? [{ titulo: P.oQueE.titulo, sub: 'Como funciona', textos: [P.oQueE.titulo, P.oQueE.texto, ...this.textosDe(P.oQueE.atuacao)], open: () => this.irParaTela('produtiva', 'prod-oquee') }] : []),
          ...(P.areas || []).map(a => ({ titulo: a.nome, sub: 'Como funciona · área', textos: [a.nome, ...this.textosDe({ ...a, nome: undefined })], open: () => this.irParaTela('produtiva', 'area-' + a.id) })),
          ...((P.fluxo || {}).passos || []).map(f => ({ titulo: f.titulo, sub: 'Como funciona · fluxo do projeto · ' + f.quem, textos: [f.titulo, f.texto, f.quem], open: () => this.irParaTela('produtiva', 'prod-fluxo') })),
          ...((P.membro || {}).itens || []).map(m => ({ titulo: m.titulo, sub: 'Como funciona · ' + (m.area || 'acompanhamento'), textos: [m.titulo, m.texto, m.area], open: () => this.irParaTela('produtiva', 'prod-membro') })),
        ] },
      { key:'auxilios', label:'Auxílios', itens: ((P.auxilios || {}).itens || []).map(x => ({ titulo: x.titulo, sub: 'Auxílios',
          textos: [x.titulo, ...this.textosDe({ ...x, titulo: undefined })], open: () => this.irParaTela('auxilios', 'aux-' + x.id) })) },
      { key:'recomendar', label:'Qual ferramenta usar?', itens: this.PROBLEMAS.map(p => ({ titulo: p.label, sub: 'Recomendar · ' + (p.ids||[]).length + ' ferramentas sugeridas',
          textos: [p.label], extra: (p.ids||[]).map(id => (this.allData().find(d=>d.id===id)||{}).nome), open: () => this.setState({ screen:'recomendar', recoKey:p.key }) })) },
    ];
    return fontes.map(f => {
      const achados = f.itens.map(it => {
        const hay = this.normaliza(it.textos.concat(it.extra || []).join(' '));
        if (!this.bateTermos(hay, termos)) return null;
        // o trecho só aparece quando o termo não está no título (aí mostra onde ele foi achado)
        const noTitulo = termos.every(t => this.normaliza(it.titulo).includes(t));
        const tr = noTitulo ? null : this.trechoDe(it.textos.slice(1).concat(it.extra || []), termos);
        return { titulo: it.titulo, sub: it.sub, open: it.open, pontos: this.pontuar(it.titulo, hay, termos, frase),
          hasTrecho: !!tr, antes: tr ? tr.antes : '', achado: tr ? tr.achado : '', depois: tr ? tr.depois : '' };
      }).filter(Boolean).sort((a, b) => b.pontos - a.pontos);
      return { key: f.key, label: f.label, todos: achados };
    }).filter(g => g.todos.length);
  }
  computeCases() {
    const f = this.state.caseFilters; const q = this.termosDe(this.state.caseQuery);
    return this.allCases().filter(c => {
      const escopoKey = c.escopoId || ('outro:' + (c.escopoNome || ''));
      const ano = ((c.periodo||{}).fim || (c.periodo||{}).inicio || c.atualizado || '').slice(0, 4);
      if (f.escopo.length && !f.escopo.includes(escopoKey)) return false;
      if (f.segmento.length && !f.segmento.includes(c.segmento)) return false;
      if (f.ano.length && !f.ano.includes(ano)) return false;
      if (f.ferramenta.length && !(c.ferramentas||[]).some(x => f.ferramenta.includes(x))) return false;
      if (q.length && !this.caseBate(c, q)) return false;
      return true;
    });
  }
  buildCaseFilters() {
    const todos = this.allCases(); const f = this.state.caseFilters;
    const conta = (lista, chave) => { const m = new Map(); for (const c of lista) for (const v of chave(c)) if (v) m.set(v, (m.get(v)||0)+1); return m; };
    const grupos = [
      { key:'escopo', label:'Escopo', conta: conta(todos, c => [c.escopoId || ('outro:' + (c.escopoNome||''))]), rotulo: v => v.startsWith('outro:') ? v.slice(6) : ((this.escopoPorId(v)||{}).nome || v) },
      { key:'segmento', label:'Segmento', conta: conta(todos, c => [c.segmento]), rotulo: v => v },
      { key:'ano', label:'Ano', conta: conta(todos, c => [((c.periodo||{}).fim || (c.periodo||{}).inicio || c.atualizado || '').slice(0,4)]), rotulo: v => v },
      { key:'ferramenta', label:'Ferramenta usada', conta: conta(todos, c => c.ferramentas||[]), rotulo: v => (this.allData().find(d=>d.id===v)||{}).nome || v },
    ];
    return grupos.map(g => ({ key:g.key, label:g.label, options: [...g.conta.entries()].sort((a,b)=>b[1]-a[1]).map(([v,n]) => {
      const active = f[g.key].includes(v);
      return { value:v, label:g.rotulo(v), count:n, active, inactive:!active, toggle: () => this.setState(s => { const arr = s.caseFilters[g.key]; return { caseFilters: { ...s.caseFilters, [g.key]: arr.includes(v) ? arr.filter(x=>x!==v) : arr.concat(v) } }; }) };
    }) })).filter(g => g.options.length);
  }

  // Enums e estilos vêm de src/data/taxonomia.json. Nenhuma lista literal aqui:
  // filtro, formulário, chips, cores e o schema do prompt derivam de TAXONOMIA.
  TAXONOMIA = DADOS.taxonomia;
  TIPO_STYLE = DADOS.taxonomia.tipos;
  COMPLEX_STYLE = DADOS.taxonomia.complexidade;
  STATUS_COLOR = DADOS.taxonomia.status;
  ANEXO_STYLE = DADOS.taxonomia.anexos;

  // Valores "vivos" de um enum da taxonomia (sem os marcados como legado do MVP).
  vivos(obj) { return Array.isArray(obj) ? obj.slice() : Object.keys(obj).filter(k => !(obj[k] && obj[k].legado)); }
  // Lê DADOS direto: é chamado no inicializador de `state`, antes dos outros campos existirem.
  formVazio() { return { nome:'', tipo:'Ferramenta', categoria:this.vivos(DADOS.taxonomia.categorias)[0], descricao:'', objetivo:'', problema:'', complexidade:'Médio', tempo:'', responsavel:'' }; }
  hoje() { return new Date().toISOString().slice(0,10); }
  fmtData(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s||'');
    if (!m) return s||'';
    const meses = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
    return (+m[3])+' '+meses[+m[2]-1]+' '+m[1];
  }
  // `responsavel` é {nome,email} no acervo real e string nos itens herdados/criados em sessão.
  respNome(r) { return typeof r === 'string' ? r : ((r && r.nome) || ''); }
  respEmail(r) { return (r && typeof r === 'object' && r.email) || ''; }
  normaliza(t) { return String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(); }

  // Índice ferramenta → [{escopo, etapa}], derivado de escopos.json. A relação é N:N e
  // nunca é gravada dentro da ferramenta — a fonte é sempre a etapa do escopo.
  usoDe(id) {
    if (!this._uso) {
      this._uso = {};
      for (const e of this.ESCOPOS) for (const et of (e.etapas||[])) for (const fid of (et.ferramentas||[])) {
        (this._uso[fid] = this._uso[fid] || []).push({ escopoId:e.id, escopoNome:e.nome, grupo:e.grupo, etapaId:et.id, etapaNome:et.nome, ordem:et.ordem, open:()=>this.openEscopo(e.id) });
      }
    }
    return this._uso[id] || [];
  }

  // Todos os vínculos de uma ferramenta com os escopos do PPGP 2026: etapa, entregável e "o que estudar".
  // usoDe (só etapas) continua sendo a medida de "mapeada em mais etapas"; aqui é o que a ficha mostra.
  vinculosDe(id) {
    if (!this._vinc) {
      this._vinc = {};
      for (const e of this.ESCOPOS) {
        const add = (fid, v) => { const por = (this._vinc[fid] = this._vinc[fid] || {}); (por[e.id] = por[e.id] || { escopo:e, etapas:[], entregaveis:[], estudar:[] })[v.k].push(v.x); };
        for (const et of (e.etapas||[])) for (const fid of (et.ferramentas||[])) add(fid, { k:'etapas', x:et });
        for (const en of (e.entregaveis||[])) for (const fid of (en.ferramentas||[])) add(fid, { k:'entregaveis', x:en });
        for (const es of (e.estudar||[])) for (const fid of (es.ferramentas||[])) add(fid, { k:'estudar', x:es });
      }
    }
    const ordem = this.ESCOPOS.map(e => e.id);
    return Object.values(this._vinc[id] || {}).sort((a,b) => ordem.indexOf(a.escopo.id) - ordem.indexOf(b.escopo.id)).map(v => {
      const partes = [];
      if (v.etapas.length) partes.push((v.etapas.length === 1 ? 'etapa ' : 'etapas ') + v.etapas.map(x => x.ordem).join(', '));
      if (v.entregaveis.length) partes.push(v.entregaveis.length === 1 ? 'entregável' : v.entregaveis.length + ' entregáveis');
      if (v.estudar.length) partes.push('o que estudar');
      return { escopoId:v.escopo.id, escopoNome:v.escopo.nome, detalhe:partes.join(' · '),
        dica: v.etapas.map(x => x.ordem + '. ' + x.nome).concat(v.entregaveis.map(x => 'Entregável: ' + x.nome)).join('\n'),
        open:()=>this.openEscopo(v.escopo.id) };
    });
  }
  // Escopos fundidos ou renomeados (ex.: gamificacao e cultura-gamificacao-prosel → cultura-organizacional) guardam o id antigo em
  // antigosIds: links e cases antigos continuam abrindo o escopo certo.
  escopoPorId(id) { return this.ESCOPOS.find(e => e.id === id) || this.ESCOPOS.find(e => (e.antigosIds||[]).includes(id)) || null; }

  allData() { return this.state.extra.concat(this.DATA); }
  initials(name) { return (name||'').split(' ').filter(w=>w.length>2).slice(0,2).map(w=>w[0]).join('').toUpperCase() || 'C'; }
  extOf(a) { const m=(a.nome||'').match(/\.([a-z0-9]+)$/i); return m?m[1].toUpperCase():(this.ANEXO_STYLE[a.tipo]?this.ANEXO_STYLE[a.tipo].ext:'DOC'); }

  decorate(it) {
    const ts = this.TIPO_STYLE[it.tipo] || this.TIPO_STYLE['Ferramenta'];
    const cs = this.COMPLEX_STYLE[it.complexidade] || this.COMPLEX_STYLE['Médio'];
    const uso = this.usoDe(it.id);
    const vinc = this.vinculosDe(it.id);
    return {
      ...it,
      tipoBg: ts.bg, tipoColor: ts.color, visualBg: ts.visual,
      complexBg: cs.bg, complexColor: cs.color,
      statusColor: this.STATUS_COLOR[it.status] || '#9DAEB4',
      categoriaCor: (this.TAXONOMIA.categorias[it.categoria]||{}).cor || '#1E7C92',
      initial: (it.nome||'?')[0].toUpperCase(),
      quandoResumo: (it.quandoUsar && it.quandoUsar[0]) || '',
      hasQuando: !!(it.quandoUsar && it.quandoUsar[0] && it.quandoUsar[0] !== '—'),
      anexosCount: (it.anexos||[]).length, hasAnexos: (it.anexos||[]).length > 0,
      respNome: this.respNome(it.responsavel), respEmail: this.respEmail(it.responsavel),
      atualizadoFmt: this.fmtData(it.atualizado),
      // criada neste navegador (Cadastrar, IA ou Documentação): ainda não foi publicada pelo CIEP
      local: /^novo-/.test(String(it.id || '')),
      usoEmEscopos: vinc, usoCount: uso.length, hasUso: vinc.length>0, semUso: vinc.length===0,
      usoResumo: vinc.length ? (vinc.length===1 ? vinc[0].escopoNome : vinc.length+' escopos') : 'Sem escopo vinculado',
      open: () => this.openContent(it.id),
      openAnexos: (e) => { if(e&&e.stopPropagation)e.stopPropagation(); this.setState({ anexosId: it.id }); },
    };
  }

  openContent(id) {
    this.setState({ screen:'conteudo', selId:id, open:{quando:true,problema:true,passos:true,io:false,perguntas:false,cuidados:false,exemplos:false}, rating:null, feedback:'', feedbackEnviado:false, applyInput:'', applyResult:null, applyError:'', applyLoading:false, applyOpen:false });
    if (typeof window!=='undefined') window.scrollTo(0,0);
  }

  async generateApply() {
    const sel = this.allData().find(d=>d.id===this.state.selId); if (!sel) return;
    const inp = (this.state.applyInput||'').trim();
    if (inp.length < 8) { this.setState({ applyError:'Cole os insumos do projeto para preencher a ferramenta.' }); return; }
    if (!this.iaDisponivel()) { this.setState({ applyError:this.IA_INDISPONIVEL }); return; }
    this.setState({ applyLoading:true, applyError:'' });
    // Existe um modelo-padrão registrado para esta ferramenta? Então a IA segue exatamente esse formato.
    const modelo = this.state.modelos.find(m => m.toolId === sel.id);
    let schema, prompt;
    if (modelo) {
      const titulos = modelo.blocos.map(b=>'"'+b.titulo+'"').join(', ');
      const guia = modelo.blocos.map(b=>'- '+b.titulo+(b.dica?(': '+b.dica):'')).join('\n');
      schema = '{"titulo":string,"blocos":[{"titulo":string,"itens":[strings curtas e concretas]}]}';
      prompt = 'Você é um consultor sênior da Produtiva Júnior. Preencha a ferramenta "'+sel.nome+'" para o caso abaixo SEGUINDO EXATAMENTE o modelo-padrão registrado "'+modelo.nome+'" (lido do anexo '+modelo.fonte+'). Devolva EXATAMENTE estes blocos, nesta ordem, com estes títulos: '+titulos+'. Para cada bloco preencha de 3 a 5 itens curtos, concretos e específicos para ESTE caso (não explicações genéricas). Referência de cada bloco:\n'+guia+'\n\nResponda SOMENTE com JSON válido e COMPLETO neste formato: '+schema+'. Frases bem curtas para caber inteiro.\n\nInsumos do projeto:\n'+inp;
    } else {
      schema = '{"titulo":string,"blocos":[{"titulo":string,"itens":[strings curtas e concretas]}]}';
      prompt = 'Você é um consultor sênior da Produtiva Júnior. Aplique a ferramenta "'+sel.nome+'" ('+sel.descricao+') ao caso/projeto descrito abaixo e devolva a ferramenta JÁ PREENCHIDA, específica e concreta para ESTE caso (não explicações genéricas da ferramenta). Objetivo da ferramenta: '+sel.objetivo+'. Cada bloco é uma parte, quadrante ou seção da ferramenta, preenchido com itens concretos extraídos dos insumos. Responda SOMENTE com JSON válido e COMPLETO neste formato: '+schema+'. Use frases curtas para caber inteiro.\n\nInsumos do projeto:\n'+inp;
    }
    try {
      const out = await window.claude.complete({ messages:[{ role:'user', content: prompt }] });
      const j = this.parseAIJson(out);
      let blocos = (j.blocos||[]).map(b=>({ titulo:b.titulo||'', itens:Array.isArray(b.itens)?b.itens:[] }));
      let layout = 'list';
      if (modelo) {
        // alinha a saída com os blocos/posições do modelo-padrão (mantém o layout do anexo)
        layout = modelo.layout;
        blocos = modelo.blocos.map((mb,i) => {
          const match = blocos.find(b => (b.titulo||'').toLowerCase().includes(mb.titulo.toLowerCase().split(' ')[0])) || blocos[i] || {};
          return { titulo: mb.titulo, itens: Array.isArray(match.itens)?match.itens:[], gc: mb.gc, gr: mb.gr };
        });
      }
      this.setState({ applyLoading:false, applyResult:{ titulo:(modelo?modelo.nome:(j.titulo||sel.nome)), blocos, layout, modeloNome: modelo?modelo.nome:'', modeloFonte: modelo?modelo.fonte:'' }, applyOpen:true });
    } catch(e) {
      this.setState({ applyLoading:false, applyError:'Não consegui preencher agora. Tente refinar os insumos e gerar de novo.' });
    }
  }
  // "Baixar" do resultado da IA: a ferramenta preenchida vira um HTML imprimível, como o material para a reunião.
  aplicacaoHtml(it, ar) {
    const e = (t) => this.esc(t);
    const blocos = (ar.blocos || []);
    const corpo = ar.layout === 'canvas'
      ? '<div class="canvas">' + blocos.map((b) => '<div class="bloco" style="grid-column:' + e(b.gc || 'auto') + ';grid-row:' + e(b.gr || 'auto') + '"><b>' + e(b.titulo) + '</b><ul>' + (b.itens || []).map((x) => '<li>' + e(x) + '</li>').join('') + '</ul></div>').join('') + '</div>'
      : blocos.map((b) => '<section><h2>' + e(b.titulo) + '</h2><ul>' + (b.itens || []).map((x) => '<li>' + e(x) + '</li>').join('') + '</ul></section>').join('');
    return '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>' + e(ar.titulo || it.nome) + ' — preenchida</title><style>' +
      '@page{size:A4;margin:16mm}body{font:12.5pt/1.45 -apple-system,"Segoe UI",Roboto,sans-serif;color:#172A30;margin:0;padding:24px;max-width:190mm}' +
      'h1{font-size:22pt;margin:0 0 4px}h2{font-size:13pt;margin:22px 0 8px;color:#1E7C92;text-transform:uppercase;letter-spacing:.04em}.aviso{font-size:10.5pt;color:#5E747B;margin:0 0 18px}' +
      'ul{margin:0;padding-left:18px}li{margin:0 0 6px;page-break-inside:avoid}' +
      '.canvas{display:grid;grid-template-columns:repeat(10,1fr);gap:6px;margin-top:14px}.bloco{border:1px solid #9DAEB4;border-radius:6px;padding:8px 10px;min-height:120px;page-break-inside:avoid}.bloco b{display:block;font-size:10pt;color:#1E7C92;text-transform:uppercase;margin-bottom:6px}.bloco ul{padding-left:14px;font-size:10.5pt}' +
      '@media print{body{padding:0}}</style></head><body><h1>' + e(ar.titulo || it.nome) + '</h1>' +
      '<p class="aviso">Ferramenta: ' + e(it.nome) + (ar.modeloNome ? ' · formato do modelo-padrão ' + e(ar.modeloNome) : '') + ' · gerada por IA a partir dos seus insumos em ' + e(this.fmtData(this.hoje())) + '. Revise antes de usar no projeto.</p>' +
      corpo + '</body></html>';
  }
  baixarAplicacao() {
    const sel = this.allData().find(d => d.id === this.state.selId); const ar = this.state.applyResult;
    if (!sel || !ar) { this.showToast('Gere a ferramenta preenchida antes de baixar.', 'erro'); return; }
    const nome = this.slugDe(sel.nome) + '-preenchida.html';
    const ok = this.baixarArquivo(nome, this.aplicacaoHtml(sel, ar), 'text/html');
    this.showToast(ok ? 'Arquivo ' + nome + ' gerado. Abra e imprima ou salve em PDF.' : 'Não consegui gerar o arquivo aqui.', ok ? 'ok' : 'erro');
  }
  // "Esse conteúdo foi útil?": abre o e-mail para quem cuida da ferramenta, com a avaliação e a sugestão prontas.
  enviarFeedback() {
    const sel = this.allData().find(d => d.id === this.state.selId); if (!sel) return;
    const para = this.respEmail(sel.responsavel) || 'produtivajunior@gmail.com';
    const nota = this.state.rating === 'up' ? 'Útil' : this.state.rating === 'down' ? 'Nem tanto' : 'Sem avaliação';
    const link = typeof location !== 'undefined' ? location.href : '';
    const corpo = 'Ferramenta: ' + sel.nome + '\nAvaliação: ' + nota + '\n\n' + (this.state.feedback || '').trim() + '\n\n' + link;
    this.abrirLink('mailto:' + para + '?subject=' + encodeURIComponent('Hangar · feedback sobre ' + sel.nome) + '&body=' + encodeURIComponent(corpo));
    this.setState({ feedbackEnviado:true });
  }
  // Ritual trimestral: quem revisa o quê e até quando. Fonte: revisao.proximaRevisao (promover.mjs preenche).
  revisoesVals() {
    const hoje = this.hoje(); const em30 = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    const itens = [...this.DATA.filter(f => f.revisao && f.revisao.proximaRevisao).map(f => ({ it: f, tipo: f.tipo, open: () => this.openContent(f.id) })),
      ...this.ESCOPOS.filter(e => e.revisao && e.revisao.proximaRevisao).map(e => ({ it: e, tipo: 'Escopo', open: () => this.openEscopo(e.id) }))]
      .map(({ it, tipo, open }) => { const px = it.revisao.proximaRevisao; const vencido = px < hoje; return { id: it.id, nome: it.nome, tipo, open, px, dataFmt: this.fmtData(px), vencido, proximo: !vencido && px <= em30,
        respNome: this.respNome(it.responsavel), respEmail: this.respEmail(it.responsavel), cor: vencido ? '#B23B47' : (px <= em30 ? '#9A6B17' : '#2E7D52'), bg: vencido ? '#FCF3F4' : (px <= em30 ? '#FBF1E0' : '#E7F4EC'), rotulo: vencido ? 'vencida' : (px <= em30 ? 'vence em breve' : 'em dia') }; })
      .sort((a, b) => a.px.localeCompare(b.px));
    const vencidos = itens.filter(x => x.vencido).length, proximos = itens.filter(x => x.proximo).length;
    return { revisoes: itens.slice(0, 8), hasRevisoes: itens.length > 0, revisoesTotal: itens.length, revisoesVencidas: vencidos, revisoesProximas: proximos,
      revisoesResumo: itens.length ? (vencidos ? vencidos + ' com revisão vencida' : 'nada vencido') + ' · ' + proximos + ' vence' + (proximos === 1 ? '' : 'm') + ' nos próximos 30 dias · ' + itens.length + ' conteúdos com dono e data' : '' };
  }
  trilhaVals(s, data, dec) {
    const feitos = new Set(s.trilhaFeitos || []);
    const passos = (this.TRILHA.passos || []).map((p, i) => {
      const feito = feitos.has(p.id);
      return { ...p, n: i + 1, feito, pendente: !feito, hasAcao: !!p.acao, acaoLabel: p.acao ? p.acao.label : '',
        ir: () => { if (p.acao) this.irTela(p.acao.tela); },
        toggle: () => this.setState(st => { const set = new Set(st.trilhaFeitos || []); set.has(p.id) ? set.delete(p.id) : set.add(p.id); const lista = [...set]; this.salvarLocal('hangar.trilha', lista); return { trilhaFeitos: lista }; }) };
    });
    // ferramentas essenciais: as mapeadas em mais etapas dos escopos; sem escopos, as de uso frequente
    const porUso = data.map(d => ({ d, n: this.usoDe(d.id).length })).filter(x => x.n > 0).sort((a, b) => b.n - a.n).slice(0, 5).map(x => x.d);
    const essenciais = (porUso.length ? porUso : data.filter(d => d.freq === 'Alta').slice(0, 5)).map(dec);
    const q = this.termosDe(s.glossQuery || '');
    const glossario = (this.TRILHA.glossario || []).filter(g => !q.length || this.bateTermos(this.normaliza(g.sigla + ' ' + (g.nome || '') + ' ' + g.definicao), q))
      .map(g => ({ ...g, hasNome: !!g.nome, nome: g.nome || '' }));
    return { trilhaPassos: passos, trilhaFeitos: passos.filter(p => p.feito).length, trilhaTotal: passos.length, trilhaPct: passos.length ? Math.round(100 * passos.filter(p => p.feito).length / passos.length) : 0,
      trilhaCompleta: passos.length > 0 && passos.every(p => p.feito), essenciais, hasEssenciais: essenciais.length > 0,
      glossario, semGlossario: glossario.length === 0, glossQuery: s.glossQuery, onGlossQuery: (e) => this.setState({ glossQuery: e.target.value }) };
  }
  // Ações de conteúdo ({tela, label}) da trilha e da página Como funciona
  irTela(tela) { if (tela === 'novo-case') this.openNovoCase(); else this.nav(tela); }
  abrirGrupoEscopo(grupo) {
    this.setState({ screen:'escopos', escopoId:null, escopoBusca:'' });
    setTimeout(() => this.irPara('grupo-' + this.slugDe(grupo)), 60);
  }
  produtivaVals() {
    const P = this.PRODUTIVA; const g = this.TAXONOMIA.gruposEscopo;
    const atuacao = ((P.oQueE || {}).atuacao || []).map(a => {
      const esc = this.ESCOPOS.filter(e => e.grupo === a.grupo); const cor = (g[a.grupo] || {});
      return { ...a, cor: cor.cor || '#1E7C92', bg: cor.bg || '#EAF6F9', nEscopos: esc.length,
        resumoEscopos: esc.length + (esc.length === 1 ? ' escopo' : ' escopos'), escopos: esc.map(e => e.nome).join(' · '),
        abrir: () => this.abrirGrupoEscopo(a.grupo) };
    });
    const paleta = [['#EAF6F9','#1E7C92'],['#EFEDFB','#6A5FB0'],['#E9F4EE','#39795B'],['#FBF0E7','#A5632B'],['#FBE9EA','#B23B47']];
    const areas = (P.areas || []).map((a, i) => ({ ...a, n: i + 1, bg: paleta[i % paleta.length][0], cor: paleta[i % paleta.length][1], iniciais: this.initials(a.nome),
      subnucleos: a.subnucleos || [], hasSub: !!(a.subnucleos && a.subnucleos.length),
      irArea: () => this.irPara('area-' + a.id) }));
    const passos = ((P.fluxo || {}).passos || []).map((f, i, arr) => ({ ...f, n: i + 1, num: (i < 9 ? '0' : '') + (i + 1), hasAcao: !!f.acao, acaoLabel: f.acao ? f.acao.label : '',
      ir: () => { if (f.acao) this.irTela(f.acao.tela); }, linhaBg: i === arr.length - 1 ? 'transparent' : '#DCE7EB' }));
    return { prodOQueE: P.oQueE || {}, prodAtuacao: atuacao, prodNAtuacao: atuacao.length, prodAreas: areas, prodNAreas: areas.length,
      prodFluxo: P.fluxo || {}, prodPassos: passos, prodMembro: P.membro || {}, prodMembroItens: ((P.membro || {}).itens || []),
      prodAuxilios: P.auxilios || {}, hasProdAuxilios: !!(P.auxilios && (P.auxilios.itens || []).length),
      prodAuxItens: ((P.auxilios || {}).itens || []).map(x => ({ ...x,
        valores: (x.valores || []).map(v => ({ ...v, hasObs: !!v.obs, obs: v.obs || '' })), hasValores: !!(x.valores && x.valores.length),
        quando: x.quando || [], hasQuando: !!(x.quando && x.quando.length),
        passos: (x.passos || []).map((t, i) => ({ t, n: i + 1 })), hasPassos: !!(x.passos && x.passos.length),
        regras: x.regras || [], hasRegras: !!(x.regras && x.regras.length),
        colunas: (x.passos || []).length && (x.regras || []).length ? '1fr 1fr' : '1fr',
        hasModelo: !!x.modelo, modeloTitulo: x.modelo ? x.modelo.titulo : '', modeloTexto: x.modelo ? x.modelo.texto : '',
        // títulos das seções: cada auxílio pode trocar o padrão (ex.: o PIPJ mostra "A fórmula, passo a passo")
        rotuloQuando: x.rotuloQuando || 'Quando vale', rotuloPassos: x.rotuloPassos || 'Como pedir', rotuloRegras: x.rotuloRegras || 'Regras importantes',
        hasLink: !!(x.link && x.link.url), linkUrl: x.link ? x.link.url : '', linkRotulo: x.link ? x.link.rotulo : '',
        ir: () => this.irPara('aux-' + x.id) })),
      prodIrOQueE: () => this.irPara('prod-oquee'), prodIrAreas: () => this.irPara('prod-areas'), prodIrFluxo: () => this.irPara('prod-fluxo'), prodIrMembro: () => this.irPara('prod-membro'),
      goProdutiva: () => this.nav('produtiva'), goAuxilios: () => this.nav('auxilios') };
  }
  // Grupo do menu: volta para a última subaba usada naquele grupo (ou a primeira).
  abrirGrupo(g) {
    if (!g.sub) return this.nav(g.key);
    const ult = (this.state.subUltima || {})[g.key];
    this.abrirSub(g.sub.some(x => x.key === ult) ? ult : g.sub[0].key);
  }
  abrirSub(key) {
    const g = this.GRUPOS_NAV.find(x => x.sub && x.sub.some(y => y.key === key));
    if (g) this.setState(st => ({ subUltima: { ...(st.subUltima || {}), [g.key]: key } }));
    if (key === 'treinamentos') this.abrirTreinamentos(); else if (key === 'docs') this.goDocs(); else this.nav(key);
  }
  nav(screen) { this.setState({ screen, escopoId: screen==='escopos' ? null : this.state.escopoId, caseId: screen==='cases' ? null : this.state.caseId }); if(typeof window!=='undefined') window.scrollTo(0,0); }

  // ---- Rotas na URL (#/biblioteca, #/ferramenta/pmmc, #/escopo/<id>, #/case/<id>…)
  // Dá botão "voltar" do navegador, link compartilhável e F5 que volta para a mesma tela. Funciona em file://.
  hashDe(s) {
    switch (s.screen) {
      case 'biblioteca': return '#/biblioteca';
      case 'conteudo': return s.selId ? '#/ferramenta/' + s.selId : '#/biblioteca';
      case 'escopos': return s.escopoId ? '#/escopo/' + s.escopoId : '#/escopos';
      case 'cases': return '#/cases';
      case 'case': return s.caseId ? '#/case/' + s.caseId : '#/cases';
      case 'novo-case': return s.caseEditandoId ? '#/case/' + s.caseEditandoId + '/editar' : '#/cases/novo';
      case 'cadastro': return '#/cadastrar';
      case 'docs': return '#/docs';
      case 'recomendar': return '#/recomendar';
      case 'comece': return '#/comece';
      case 'produtiva': return '#/produtiva';
      case 'auxilios': return '#/auxilios';
      case 'questoes': return '#/questoes';
      case 'edital': return '#/edital-gerencia';
      case 'treinamentos': return s.treinoId ? '#/treinamento/' + s.treinoId + '/' + ((s.treinoMod || 0) + 1) : '#/treinamentos';
      case 'monitoramento': return '#/monitoramento';
      default: return '#/';
    }
  }
  aplicarHash() {
    if (typeof location === 'undefined') return;
    const h = decodeURIComponent(location.hash || '').replace(/^#\/?/, '');
    const [tela, id, acao] = h.split('/');
    const idOk = (lista, x) => x && lista.some(i => i.id === x);
    if (tela === 'biblioteca') this.nav('biblioteca');
    else if (tela === 'ferramenta' && idOk(this.allData(), id)) this.openContent(id);
    else if (tela === 'escopos') this.nav('escopos');
    else if (tela === 'escopo' && this.escopoPorId(id)) this.openEscopo(this.escopoPorId(id).id);
    else if (tela === 'cases' && id === 'novo') this.openNovoCase();
    else if (tela === 'cases') this.nav('cases');
    else if (tela === 'case' && idOk(this.allCases(), id) && acao === 'editar') this.editarCase(id);
    else if (tela === 'case' && idOk(this.allCases(), id)) this.openCase(id);
    else if (tela === 'cadastrar') this.nav('cadastro');
    else if (tela === 'docs') this.goDocs();
    else if (tela === 'recomendar') this.nav('recomendar');
    else if (tela === 'comece') this.nav('comece');
    else if (tela === 'produtiva') this.nav('produtiva');
    else if (tela === 'auxilios') this.nav('auxilios');
    else if (tela === 'questoes') this.nav('questoes');
    else if (tela === 'edital-gerencia') this.nav('edital');
    else if (tela === 'treinamentos') this.setState({ screen: 'treinamentos', treinoId: null });
    else if (tela === 'treinamento' && this.TREINOS.some(t => t.id === id)) this.abrirTreino(id, (Number(acao) || 1) - 1);
    else if (tela === 'monitoramento') this.abrirMonitoramento();
    else if (this.state.screen !== 'home') this.nav('home');
  }
  componentDidMount() {
    if (typeof window === 'undefined') return;
    this._onHash = () => { if (this._hashPropria) { this._hashPropria = false; return; } this.aplicarHash(); };
    window.addEventListener('hashchange', this._onHash);
    // Onde a página não pode embutir Drive/YouTube (CSP do host), o player some e a capa passa a abrir o vídeo em nova aba.
    this._onCsp = (e) => {
      const alvo = String((e && (e.blockedURI || e.blockedURL)) || '');
      if (/frame-src|child-src/.test(String((e && e.effectiveDirective) || '')) || /youtube|drive\.google/.test(alvo)) {
        if (!this.state.embedBloqueado) this.setState({ embedBloqueado: true, videoPlay: null });
      }
    };
    document.addEventListener('securitypolicyviolation', this._onCsp);
    // "/" foca a busca da tela; Esc fecha a janela de anexos
    this._onKey = (e) => {
      const alvo = e.target || {}; const digitando = /^(INPUT|TEXTAREA|SELECT)$/.test(alvo.tagName || '') || alvo.isContentEditable;
      if (e.key === 'Escape' && this.state.anexosId) this.setState({ anexosId: null });
      if (e.key === 'Escape' && this.state.confirm) this.setState({ confirm: null });
      if (e.key === 'Escape' && this.state.applyOpen) this.setState({ applyOpen: false });
      if (e.key === '/' && !digitando) { const el = document.querySelector('main input[placeholder]'); if (el) { e.preventDefault(); el.focus(); } }
    };
    window.addEventListener('keydown', this._onKey);
    if (location.hash && location.hash !== '#/') this.aplicarHash();
    this.iniciarContagem();
    this.mostrarAbaAtiva();
  }
  componentDidUpdate() {
    if (typeof location === 'undefined') return;
    const h = this.hashDe(this.state);
    if (location.hash !== h && !(h === '#/' && !location.hash)) { this._hashPropria = true; location.hash = h; }
    this.contarVisita();
    this.mostrarAbaAtiva();
  }
  // No celular o menu do topo e as subabas rolam de lado: ao trocar de tela, traz a aba ativa para a área visível.
  mostrarAbaAtiva() {
    if (typeof document === 'undefined' || this._abaVista === this.state.screen) return;
    this._abaVista = this.state.screen;
    setTimeout(() => document.querySelectorAll('header nav.hg-nav, nav.hg-subnav').forEach(nav => {
      const b = nav.querySelector('button[aria-current="page"]');
      if (!b || nav.scrollWidth <= nav.clientWidth) return;
      const n = nav.getBoundingClientRect(), r = b.getBoundingClientRect();
      if (r.left < n.left || r.right > n.right) nav.scrollLeft += (r.left - n.left) - (n.width - r.width) / 2;
    }), 0);
  }
  // Contagem de acessos (Vercel Web Analytics): só no domínio da Vercel, onde existe /_vercel/insights.
  // No Coolify e no arquivo local nada é carregado. Sem cookies; cada tela conta como uma página.
  iniciarContagem() {
    if (!/\.vercel\.app$/.test(location.hostname) || window.va) return;
    window.va = function () { (window.vaq = window.vaq || []).push(arguments); };
    const s = document.createElement('script');
    s.defer = true; s.src = '/_vercel/insights/script.js'; s.dataset.disableAutoTrack = '1';
    document.head.appendChild(s);
    // Espera a tela do link (#/escopo/…) se aplicar para não contar a Home antes dela.
    setTimeout(() => { this._contando = true; this.contarVisita(); }, 0);
    // Tempo só conta com a aba visível; ao fechar a aba, registra o da última tela.
    document.addEventListener('visibilitychange', () => { const t = this._telaAtual; if (!t) return; if (document.hidden) { t.ms += Date.now() - t.desde; t.desde = 0; } else if (!t.desde) t.desde = Date.now(); });
    window.addEventListener('pagehide', () => this.contarTempo());
  }
  contarVisita() {
    if (!this._contando) return;
    const h = this.hashDe(this.state);
    if (h === this._ultimaContada) return;
    this._ultimaContada = h;
    this.contarTempo();
    if (h === '#/monitoramento') return; // a tela dos administradores não entra na conta
    const path = '/' + h.replace(/^#\/?/, '');
    const route = path.replace(/^\/(ferramenta|escopo|case|treinamento)\/.+/, '/$1/[id]');
    window.va('pageview', { route, path });
    this._telaAtual = { tela: path.split('/')[1] || 'inicio', desde: Date.now(), ms: 0 };
  }
  // Plano grátis da Vercel não tem eventos: o tempo vai como visita técnica /_tempo/<tela> com rota /_tempo/<faixa>,
  // que a tela de monitoramento separa das visitas reais. Menos de 3 s (só passou pela tela) não é enviado.
  contarTempo() {
    const t = this._telaAtual; this._telaAtual = null;
    if (!t) return;
    const seg = (t.ms + (t.desde ? Date.now() - t.desde : 0)) / 1000;
    if (seg < 3) return;
    const faixa = seg < 10 ? '3-10s' : seg < 30 ? '10-30s' : seg < 60 ? '30s-1min' : seg < 180 ? '1-3min' : seg < 600 ? '3-10min' : seg < 1800 ? '10-30min' : '30min+';
    window.va('pageview', { route: '/_tempo/' + faixa, path: '/_tempo/' + t.tela });
  }
  // ===== Monitoramento (só administradores): lê /api/monitoramento, que existe só no endereço da Vercel =====
  monDisponivel() { return typeof location !== 'undefined' && /\.vercel\.app$/.test(location.hostname); }
  monSenhaGuardada() { try { return sessionStorage.getItem('hangar.adminSenha') || ''; } catch (e) { return ''; } }
  abrirMonitoramento() {
    this.nav('monitoramento');
    const senha = this.monSenhaGuardada();
    if (senha && !this.state.mon.dados && !this.state.mon.carregando) this.carregarMonitoramento(senha, this.state.mon.dias);
  }
  async carregarMonitoramento(senha, dias) {
    if (!this.monDisponivel() || !senha) return;
    this.setState(st => ({ mon: { ...st.mon, carregando: true, erro: '', dias } }));
    let erro = '', dados = null;
    try {
      const r = await fetch('/api/monitoramento?dias=' + dias, { headers: { 'x-hangar-senha': senha }, cache: 'no-store' });
      const corpo = await r.json().catch(() => ({}));
      if (r.ok && corpo.total) dados = corpo; else erro = corpo.erro || 'Não foi possível carregar os números agora.';
      if (r.status === 401) { try { sessionStorage.removeItem('hangar.adminSenha'); } catch (e) {} }
      else if (dados) { try { sessionStorage.setItem('hangar.adminSenha', senha); } catch (e) {} }
    } catch (e) { erro = 'Sem conexão com o servidor do Hangar. Tente de novo.'; }
    this.setState(st => ({ mon: { ...st.mon, carregando: false, erro, dados: dados || (erro && st.mon.dados && !/Senha/.test(erro) ? st.mon.dados : null), senha: dados ? '' : st.mon.senha, atualizado: dados ? new Date() : st.mon.atualizado } }));
  }
  sairMonitoramento() {
    try { sessionStorage.removeItem('hangar.adminSenha'); } catch (e) {}
    this.setState({ mon: { senha: '', dias: 7, dados: null, carregando: false, erro: '' } });
  }
  monRotuloTela(tela) {
    return ({ inicio: 'Início', biblioteca: 'Biblioteca', ferramenta: 'Ficha de ferramenta', escopos: 'Escopos', escopo: 'Escopo aberto',
      cases: 'Banco de cases', case: 'Ficha de case', cadastrar: 'Cadastrar', docs: 'Documentação', recomendar: 'Recomendar',
      comece: 'Comece aqui', produtiva: 'Como funciona', auxilios: 'Auxílios', treinamentos: 'Treinamentos', treinamento: 'Treinamento', questoes: 'Questões' })[tela] || tela;
  }
  // "/escopo/estruturacao-comercial" → { tipo: 'Escopo', nome: 'Estruturação Comercial' }
  monRotuloPagina(path) {
    const [, tela = '', id = ''] = String(path || '/').split('/');
    if (tela === 'ferramenta') { const d = this.allData().find(x => x.id === id); return { tipo: 'Ferramenta', nome: d ? d.nome : id }; }
    if (tela === 'escopo') { const e = this.escopoPorId(id); return { tipo: 'Escopo', nome: e ? e.nome : id }; }
    if (tela === 'case') { const c = this.allCases().find(x => x.id === id); return { tipo: 'Case', nome: c ? c.cliente : id }; }
    if (tela === 'cases' && id === 'novo') return { tipo: 'Tela', nome: 'Novo case' };
    if (tela === 'treinamento') { const t = this.TREINOS.find(x => x.id === id); return { tipo: 'Treinamento', nome: t ? t.titulo : id }; }
    return { tipo: 'Tela', nome: this.monRotuloTela(tela || 'inicio') };
  }
  monDuracao(seg) {
    if (!seg) return '—';
    if (seg < 60) return Math.round(seg) + ' s';
    const m = Math.floor(seg / 60), r = Math.round(seg % 60);
    return m < 60 ? m + ' min' + (r ? ' ' + r + ' s' : '') : Math.floor(m / 60) + ' h ' + (m % 60) + ' min';
  }
  monitoramentoVals(s) {
    const m = s.mon, d = m.dados;
    const num = (n) => Number(n || 0).toLocaleString('pt-BR');
    const pctDe = (v, max) => max ? Math.max(2, Math.round(v / max * 100)) : 0;
    const linhas = (lista, rot, n) => { const l = (lista || []).slice(0, n || 6); const max = Math.max(1, ...l.map(x => x.visitas)); const tot = l.reduce((a, x) => a + x.visitas, 0) || 1;
      return l.map(x => ({ nome: x.outros ? 'Outros' : rot ? rot(x.nome) : (x.nome || 'Desconhecido'), visitas: num(x.visitas), visitantes: num(x.visitantes), pct: pctDe(x.visitas, max), parte: Math.round(x.visitas / tot * 100) + '%' })); };
    const variacao = (agora, antes) => { if (!antes) return agora ? 'novo no período' : 'sem visitas antes'; const v = Math.round((agora - antes) / antes * 100); return (v > 0 ? '▲ +' : v < 0 ? '▼ ' : '= ') + v + '% vs período anterior'; };
    const periodos = [{ d: 1, l: 'Últimas 24 h' }, { d: 7, l: '7 dias' }, { d: 30, l: '30 dias' }].map(p => ({ label: p.l, ativo: m.dias === p.d,
      bg: m.dias === p.d ? '#163B45' : '#fff', cor: m.dias === p.d ? '#fff' : '#3C545B', ir: () => this.carregarMonitoramento(this.monSenhaGuardada(), p.d) }));
    const base = { monDisponivel: this.monDisponivel(), monIndisponivel: !this.monDisponivel(), monCarregando: m.carregando, monErro: m.erro, hasMonErro: !!m.erro,
      monPedeSenha: this.monDisponivel() && !d, monTemDados: !!d, monSenha: m.senha, monPeriodos: periodos,
      onMonSenha: (e) => { const v = e.target.value; this.setState(st => ({ mon: { ...st.mon, senha: v } })); },
      onMonSenhaKey: (e) => { if (e.key === 'Enter') this.carregarMonitoramento(this.state.mon.senha, this.state.mon.dias); },
      monEntrar: () => this.carregarMonitoramento(this.state.mon.senha, this.state.mon.dias),
      monAtualizar: () => this.carregarMonitoramento(this.monSenhaGuardada(), m.dias), monSair: () => this.sairMonitoramento(),
      monBotaoEntrar: m.carregando ? 'Entrando…' : 'Entrar' };
    if (!d) return base;
    const telasConteudo = (d.paginas || []).filter(p => /^\/(ferramenta|escopo|case|treinamento)\//.test(p.nome));
    const serieMax = Math.max(1, ...d.serie.map(p => p.visitas));
    const fmtT = (iso) => { const t = new Date(iso); return d.periodo.dias === 1 ? String((t.getUTCHours() + 21) % 24).padStart(2, '0') + 'h' : String(t.getUTCDate()).padStart(2, '0') + '/' + String(t.getUTCMonth() + 1).padStart(2, '0'); };
    const horaMax = Math.max(1, ...d.porHora);
    const horaPico = d.porHora.indexOf(Math.max(...d.porHora));
    const tempoMax = Math.max(1, ...d.tempo.telas.map(t => t.mediaSeg));
    const faixaMax = Math.max(1, ...d.tempo.faixas.map(f => f.n));
    const usoPct = Math.min(100, Math.round(d.usoMes.eventos / d.usoMes.limite * 100));
    return { ...base,
      monKpis: [
        { rotulo: 'Visitas', valor: num(d.total.visitas), detalhe: variacao(d.total.visitas, d.anterior.visitas) },
        { rotulo: 'Visitantes', valor: num(d.total.visitantes), detalhe: variacao(d.total.visitantes, d.anterior.visitantes) },
        { rotulo: 'Telas por visitante', valor: d.total.visitantes ? (d.total.visitas / d.total.visitantes).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) : '—', detalhe: 'quanto cada pessoa navega' },
        { rotulo: 'Tempo médio por tela', valor: this.monDuracao(d.tempo.mediaSeg), detalhe: d.tempo.n ? 'aprox., em ' + num(d.tempo.n) + ' telas medidas' : 'ainda sem medições' } ],
      monSerieTitulo: d.periodo.dias === 1 ? 'Visitas por hora' : 'Visitas por dia',
      monSerie: d.serie.map((p, i) => ({ rotulo: i % Math.ceil(d.serie.length / 12) === 0 ? fmtT(p.t) : '', alt: p.visitas ? pctDe(p.visitas, serieMax) : 0,
        titulo: fmtT(p.t) + ': ' + num(p.visitas) + ' visitas, ' + num(p.visitantes) + ' visitantes' })),
      monHoras: d.porHora.map((v, h) => ({ rotulo: h % 3 === 0 ? String(h).padStart(2, '0') + 'h' : '', alt: v ? pctDe(v, horaMax) : 0, titulo: String(h).padStart(2, '0') + 'h: ' + num(v) + ' visitas' })),
      monHoraPico: d.total.visitas ? 'Pico às ' + String(horaPico).padStart(2, '0') + 'h (horário de Brasília)' : 'Sem visitas no período',
      monTelas: linhas(d.telas.filter(t => !/^\/_tempo/.test(t.nome)), (r) => this.monRotuloTela(String(r || '/').split('/')[1] || 'inicio'), 13),
      monConteudos: (() => { const l = telasConteudo.slice(0, 12); const max = Math.max(1, ...l.map(x => x.visitas));
        return l.map(x => { const r = this.monRotuloPagina(x.nome); return { ...r, visitas: num(x.visitas), visitantes: num(x.visitantes), pct: pctDe(x.visitas, max) }; }); })(),
      hasMonConteudos: telasConteudo.length > 0, semMonConteudos: telasConteudo.length === 0,
      monTempo: d.tempo.telas.slice(0, 13).map(t => ({ nome: this.monRotuloTela(t.tela), media: this.monDuracao(t.mediaSeg), n: num(t.n), pct: pctDe(t.mediaSeg, tempoMax) })),
      hasMonTempo: d.tempo.n > 0, semMonTempo: !d.tempo.n,
      monFaixas: d.tempo.faixas.map(f => ({ faixa: f.faixa.replace('min', ' min').replace('-', '–'), n: num(f.n), pct: f.n ? pctDe(f.n, faixaMax) : 0 })),
      monPublico: [
        { titulo: 'Aparelho', itens: linhas(d.aparelhos, (n) => ({ desktop: 'Computador', mobile: 'Celular', tablet: 'Tablet' })[n] || n || 'Desconhecido') },
        { titulo: 'Origem', itens: linhas(d.origens, (n) => n || 'Direto (link, favorito)') },
        { titulo: 'Navegador', itens: linhas(d.navegadores) }, { titulo: 'Sistema', itens: linhas(d.sistemas) },
        { titulo: 'País', itens: linhas(d.paises, (n) => ({ BR: 'Brasil', US: 'Estados Unidos', PT: 'Portugal' })[n] || n || 'Desconhecido') } ],
      monUso: num(d.usoMes.eventos) + ' de ' + num(d.usoMes.limite) + ' eventos', monUsoPct: usoPct, monUsoCor: usoPct >= 80 ? '#C9942A' : '#3DAFC7',
      monUsoAlerta: usoPct >= 80, monUsoTexto: 'Desde o dia 1 deste mês. Cada visita e cada medição de tempo contam um evento; no plano grátis a Vercel pausa a contagem ao chegar no limite e guarda só 1 mês de histórico.',
      monAtualizado: m.atualizado ? 'Atualizado às ' + m.atualizado.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '' };
  }
  // ===== Questões (src/data/questoes.json: baralho Anki do PSGP + perguntas das sabatinas, com origem "sabatinas") =====
  // Banco em lista (10 por página) com filtro de área, temas, origem e status; Simulado (uma por vez); Meu caderno (salvas e para revisar).
  // Progresso neste navegador: hangar.questoes = { <id>: nível } (0 = errei, 1 = quase, 2–4 = acertei; cada acerto seguido sobe 1)
  // e hangar.questoes.salvas = { <id>: true }. As perguntas são abertas: "Ver resposta" mostra o gabarito e a pessoa marca como foi.
  qNomeArea(c) { const a = this.QUESTOES.areas.find(x => x.id === c.area); const t = a && (a.temas || []).find(x => x.id === c.tema); return (a ? a.nome : '') + (t ? ' › ' + t.nome : ''); }
  qCodigo(c) { return 'Q' + c.id.slice(-6); }
  qDaOrigem(c, o) { return o === 'sabatinas' ? c.origem === 'sabatinas' : o === 'edital' ? c.origem === 'edital' : o === 'anki' ? !c.origem : true; }
  qSufixoOrigem(c) { return c.origem === 'sabatinas' ? ' · Sabatinas' : c.origem === 'edital' ? ' · Edital' : ''; }
  qEmbaralhar(a) { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; }
  qStatusDe(n) { return n === undefined ? 'nao' : n === 0 ? 'errei' : n === 1 ? 'quase' : 'acertei'; }
  // Questões que aparecem na lista. As que a pessoa acabou de marcar (qFixos) continuam na lista até mudar o filtro,
  // para não sumirem da tela no meio do estudo (ex.: filtro "Não respondidas").
  qFiltradas(s) {
    const prog = s.qProg || {}, salvas = s.qSalvas || {}, fixos = s.qFixos || {};
    const cs = this.QUESTOES.cards;
    if (s.qSoIds) return cs.filter(c => s.qSoIds.includes(c.id));
    if (s.qAba === 'caderno') return cs.filter(c => fixos[c.id] || (s.qCaderno === 'revisar' ? prog[c.id] === 0 || prog[c.id] === 1 : salvas[c.id]));
    const temas = s.qTemas || [];
    return cs.filter(c => (s.qArea === 'todas' || c.area === s.qArea) && (!temas.length || temas.includes(c.tema)) && this.qDaOrigem(c, s.qOrigem)
      && (fixos[c.id] || s.qStatus === 'todas' || this.qStatusDe(prog[c.id]) === s.qStatus));
  }
  qFiltro(mudanca) { this.setState(st => ({ ...mudanca, qPag: 1, qFixos: {}, qSoIds: null, qSoTitulo: null, qAbertas: mudanca.qAba && mudanca.qAba !== st.qAba ? {} : st.qAbertas })); }
  qNota(id, nota) {
    const prog = { ...(this.state.qProg || {}) }; const antes = prog[id];
    prog[id] = nota === 'acertei' ? (antes === undefined ? 2 : Math.min(4, Math.max(2, antes + 1))) : nota === 'quase' ? 1 : 0;
    this.salvarLocal('hangar.questoes', prog);
    this.setState(st => ({ qProg: prog, qFixos: { ...(st.qFixos || {}), [id]: true } }));
  }
  qSalvar(id) {
    const salvas = { ...(this.state.qSalvas || {}) };
    if (salvas[id]) delete salvas[id]; else salvas[id] = true;
    this.salvarLocal('hangar.questoes.salvas', salvas);
    this.setState(st => ({ qSalvas: salvas, qFixos: { ...(st.qFixos || {}), [id]: true } }));
    if (this.showToast) this.showToast(salvas[id] ? 'Salva em Meu caderno.' : 'Removida de Meu caderno.');
  }
  qAbrirBusca(id) {
    this.setState({ screen: 'questoes', qAba: 'banco', qSoIds: [id], qSoTitulo: null, qAbertas: {}, qPag: 1, qSessao: null });
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
  }
  // Simulado: perguntas aleatórias da área escolhida, uma por vez, com o percentual de acerto no fim.
  qComecarSimulado() {
    const s = this.state; const pool = this.QUESTOES.cards.filter(c => s.qSimArea === 'todas' || (s.qSimArea === 'sabatinas' ? c.origem === 'sabatinas' : c.area === s.qSimArea));
    const ids = this.qEmbaralhar(pool).slice(0, s.qSimQtd).map(c => c.id);
    this.setState({ qSessao: { fila: ids, feitas: 0, total: ids.length, placar: { acertei: 0, quase: 0, errei: 0 }, fim: ids.length === 0 }, qMostrar: false });
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
  }
  // Edital de Gerência: abre no banco só as perguntas de um conteúdo, ou um simulado com elas (até 10, ou 20 no geral).
  editalIds(c) {
    const areas = new Set(c.areas || []), temas = new Set(c.temas || []), excT = new Set(c.excetoTemas || []);
    const ids = new Set(c.ids || []), exc = new Set(c.exceto || []);
    return this.QUESTOES.cards.filter(k => { const at = k.area + '/' + (k.tema || '');
      return !exc.has(k.id) && ((areas.has(k.area) && !excT.has(at)) || temas.has(at) || ids.has(k.id)); }).map(k => k.id);
  }
  qVerConteudo(ids, titulo) {
    this.setState({ screen: 'questoes', qAba: 'banco', qSoIds: ids, qSoTitulo: titulo, qAbertas: {}, qFixos: {}, qPag: 1, qSessao: null });
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
  }
  qSimuladoDe(ids, titulo, qtd) {
    const fila = this.qEmbaralhar(ids).slice(0, qtd);
    this.setState({ screen: 'questoes', qAba: 'simulado', qSoIds: null, qSoTitulo: null, qMostrar: false,
      qSessao: { fila, feitas: 0, total: fila.length, placar: { acertei: 0, quase: 0, errei: 0 }, fim: fila.length === 0, titulo, doEdital: true } });
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
  }
  editalVals(s) {
    const prog = s.qProg || {};
    const conteudos = (this.EDITAL.conteudos || []).map((c, i) => {
      const ids = this.editalIds(c); const ok = ids.filter(id => (prog[id] || 0) >= 2).length;
      const titulo = 'Edital de Gerência › ' + (i + 1) + '. ' + c.nome;
      return { id: c.id, n: i + 1, nome: c.nome, resumo: c.resumo || '', total: ids.length, acertei: ok, pct: ids.length ? Math.round(ok / ids.length * 100) : 0,
        progressoTexto: ok + ' de ' + ids.length + ' acertadas', verTxt: 'Ver as ' + ids.length + ' perguntas',
        ver: () => this.qVerConteudo(ids, titulo), simulado: () => this.qSimuladoDe(ids, titulo, 10) };
    });
    const todas = [...new Set((this.EDITAL.conteudos || []).flatMap(c => this.editalIds(c)))];
    const ok = todas.filter(id => (prog[id] || 0) >= 2).length;
    return { edTitulo: this.EDITAL.titulo || 'Edital de Gerência', edDescricao: this.EDITAL.descricao || '', edConteudos: conteudos, edNConteudos: conteudos.length,
      edTotal: todas.length, edAcertei: ok, edPct: todas.length ? Math.round(ok / todas.length * 100) : 0,
      edSimuladoGeral: () => this.qSimuladoDe(todas, 'Edital de Gerência › todos os conteúdos', 20), edIrQuestoes: () => this.nav('questoes') };
  }
  qResponderSimulado(nota) {
    const ses = this.state.qSessao; if (!ses || !ses.fila.length) return;
    this.qNota(ses.fila[0], nota);
    const fila = ses.fila.slice(1);
    this.setState({ qSessao: { ...ses, fila, feitas: ses.feitas + 1, placar: { ...ses.placar, [nota]: ses.placar[nota] + 1 }, fim: fila.length === 0 }, qMostrar: false });
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
  }
  questoesVals(s) {
    const Q = this.QUESTOES; const prog = s.qProg || {}; const salvas = s.qSalvas || {};
    const POR_PAG = 10;
    const STATUS = { nao: { txt: 'Não respondida', cor: '#5E747B', bg: '#F3F7F8' }, errei: { txt: 'Errei', cor: '#9E2F3B', bg: '#FCEDEE' },
      quase: { txt: 'Quase', cor: '#9A6B17', bg: '#FFF8EC' }, acertei: { txt: 'Acertei', cor: '#1F6B43', bg: '#EAF7EE' } };
    const contaStatus = (cs) => { const r = { todas: cs.length, nao: 0, acertei: 0, quase: 0, errei: 0 }; cs.forEach(c => { r[this.qStatusDe(prog[c.id])]++; }); return r; };
    const aba = s.qAba || 'banco';
    const abas = [{ k: 'banco', l: 'Banco de questões' }, { k: 'simulado', l: 'Simulado' }, { k: 'caderno', l: 'Meu caderno' }].map(a => ({
      label: a.l, go: () => this.qFiltro({ qAba: a.k }), ativo: aba === a.k, cor: aba === a.k ? '#1E7C92' : '#6B8289', borda: aba === a.k ? '#1E7C92' : 'transparent', peso: aba === a.k ? '600' : '500' }));
    // filtros do banco
    const areaAtual = Q.areas.find(a => a.id === s.qArea);
    const semOrigem = Q.cards.filter(c => (s.qArea === 'todas' || c.area === s.qArea) && (!(s.qTemas || []).length || s.qTemas.includes(c.tema)));
    const doRecorte = semOrigem.filter(c => this.qDaOrigem(c, s.qOrigem));
    const cont = contaStatus(doRecorte);
    const nEdital = Q.cards.filter(c => c.origem === 'edital').length;
    const origemOps = [['todas', 'Todas'], ['anki', 'Baralho Anki'], ['sabatinas', 'Sabatinas']].concat(nEdital ? [['edital', 'Novas do edital']] : []).map(([k, l]) => { const on = (s.qOrigem || 'todas') === k; return {
      label: l, n: semOrigem.filter(c => this.qDaOrigem(c, k)).length, go: () => this.qFiltro({ qOrigem: k }),
      bg: on ? '#1E7C92' : '#fff', cor: on ? '#fff' : '#3C545B', borda: on ? '#1E7C92' : '#DCE7EB', pressed: on ? 'true' : 'false' }; });
    const statusOps = [['todas', 'Todas'], ['nao', 'Não respondidas'], ['acertei', 'Acertei'], ['quase', 'Quase'], ['errei', 'Errei']].map(([k, l]) => ({
      label: l, n: cont[k], go: () => this.qFiltro({ qStatus: k }), ativo: s.qStatus === k, marca: s.qStatus === k ? '#1E7C92' : '#C9D6DA', miolo: s.qStatus === k ? '#1E7C92' : 'transparent' }));
    const temaOps = ((areaAtual && areaAtual.temas) || []).map(t => { const on = (s.qTemas || []).includes(t.id); return {
      label: t.nome, n: Q.cards.filter(c => c.area === areaAtual.id && c.tema === t.id && this.qDaOrigem(c, s.qOrigem)).length, on,
      go: () => this.qFiltro({ qTemas: on ? s.qTemas.filter(x => x !== t.id) : (s.qTemas || []).concat(t.id) }),
      bg: on ? '#1E7C92' : '#fff', cor: on ? '#fff' : '#3C545B', borda: on ? '#1E7C92' : '#DCE7EB' }; });
    // lista paginada (banco, caderno ou resultado da busca)
    const lista = aba === 'simulado' && !s.qSoIds ? [] : this.qFiltradas(s);
    const paginas = Math.max(1, Math.ceil(lista.length / POR_PAG)); const pag = Math.min(Math.max(1, s.qPag || 1), paginas);
    const ir = (p) => { this.setState({ qPag: p }); if (typeof window !== 'undefined') { const el = document.getElementById('q-lista'); if (el) el.scrollIntoView({ block: 'start' }); } };
    const itens = lista.slice((pag - 1) * POR_PAG, pag * POR_PAG).map((c, k) => {
      const st = STATUS[this.qStatusDe(prog[c.id])]; const aberta = !!(s.qAbertas || {})[c.id]; const n = prog[c.id];
      const nota = (tipo, cor, bg, borda) => { const sel = aberta && this.qStatusDe(n) === tipo && (s.qFixos || {})[c.id];
        return { go: () => this.qNota(c.id, tipo), bg: sel ? cor : bg, cor: sel ? '#fff' : cor, borda: sel ? cor : borda }; };
      return { id: c.id, num: (pag - 1) * POR_PAG + k + 1, codigo: this.qCodigo(c), onde: this.qNomeArea(c), daSabatina: c.origem === 'sabatinas', doEdital: c.origem === 'edital', pergunta: c.pergunta, resposta: c.resposta,
        aviso: c.aviso || '', temAviso: !!c.aviso,
        statusTxt: st.txt, statusCor: st.cor, statusBg: st.bg, aberta, fechada: !aberta,
        imagens: aberta ? (c.imagens || []).map(nm => ({ src: Q.imagens[nm] || '' })).filter(i => i.src) : [],
        ver: () => this.setState(st2 => ({ qAbertas: { ...(st2.qAbertas || {}), [c.id]: true } })),
        ocultar: () => this.setState(st2 => { const a = { ...(st2.qAbertas || {}) }; delete a[c.id]; return { qAbertas: a }; }),
        errei: nota('errei', '#9E2F3B', '#FCEDEE', '#E6AFB5'), quase: nota('quase', '#9A6B17', '#FFF8EC', '#F1DDB4'), acertei: nota('acertei', '#1F6B43', '#EAF7EE', '#8FD0A8'),
        salva: !!salvas[c.id], salvaAria: salvas[c.id] ? 'true' : 'false', salvarTxt: salvas[c.id] ? 'Salva no caderno' : 'Salvar no caderno', salvarFill: salvas[c.id] ? 'currentColor' : 'none', salvarCor: salvas[c.id] ? '#1E7C92' : '#5E747B', salvar: () => this.qSalvar(c.id) };
    });
    const nums = []; for (let p = Math.max(1, pag - 3); p <= Math.min(paginas, pag + 3); p++) nums.push(p);
    // simulado
    const ses = s.qSessao; const emSessao = !!(ses && !ses.fim); const fim = !!(ses && ses.fim);
    const card = emSessao ? Q.cards.find(c => c.id === ses.fila[0]) : null;
    const geral = contaStatus(Q.cards);
    const nRevisar = Q.cards.filter(c => prog[c.id] === 0 || prog[c.id] === 1).length; const nSalvas = Q.cards.filter(c => salvas[c.id]).length;
    const daOrigem = Q.cards.filter(c => this.qDaOrigem(c, s.qOrigem)); const nSabatinas = Q.cards.filter(c => c.origem === 'sabatinas').length;
    const tudo = { qArea: 'todas', qTemas: [], qStatus: 'todas', qOrigem: 'todas' };
    return {
      qTotal: Q.cards.length, qAcertou: geral.acertei, qPctAcertou: Q.cards.length ? Math.round(geral.acertei / Q.cards.length * 100) : 0,
      qNAnki: Q.cards.length - nSabatinas - nEdital, qNSabatinas: nSabatinas, qNEdital: nEdital,
      qOrigensTexto: (Q.cards.length - nSabatinas - nEdital) + ' do baralho Anki da Produtiva' + (nEdital ? ', ' : ' e ') + nSabatinas + ' dos temas que mais se repetem nas sabatinas do trainee'
        + (nEdital ? ' e ' + nEdital + ' escritas para os conteúdos do edital de gerência' : ''),
      qBuscaTitulo: s.qSoTitulo || 'Questão encontrada na busca', qBuscaDoEdital: !!s.qSoTitulo, qVoltarEditalBusca: () => this.setState({ screen: 'edital', qSoIds: null, qSoTitulo: null }),
      qAbas: abas, qAbaBanco: aba === 'banco', qAbaSimulado: aba === 'simulado', qAbaCaderno: aba === 'caderno',
      qDaBusca: !!s.qSoIds, qVerTodas: () => this.qFiltro(tudo), qFiltrosVisiveis: aba === 'banco' && !s.qSoIds,
      qAreaSel: s.qArea, qAreaOps: [{ value: 'todas', label: 'Todas as áreas (' + daOrigem.length + ')' }].concat(Q.areas.map(a => ({ value: a.id, label: a.nome + ' (' + daOrigem.filter(c => c.area === a.id).length + ')' }))),
      qOnArea: (e) => this.qFiltro({ qArea: e.target.value, qTemas: [] }),
      qTemTemas: temaOps.length > 0, qTemaOps: temaOps, qStatusOps: statusOps, qOrigemOps: origemOps,
      qLimpar: () => this.qFiltro(tudo),
      qAchadas: lista.length, qAchadasTxt: lista.length === 1 ? '1 questão' : lista.length.toLocaleString('pt-BR') + ' questões',
      qItens: itens, qListaVazia: lista.length === 0 && (aba !== 'simulado' || !!s.qSoIds),
      qVazioTxt: aba === 'caderno' ? (s.qCaderno === 'revisar' ? 'Nenhuma questão para revisar: as que você marcar como Errei ou Quase aparecem aqui.' : 'Você ainda não salvou nenhuma questão. Use "Salvar no caderno" em qualquer questão do banco.') : 'Nenhuma questão com esses filtros.',
      qTemPaginas: paginas > 1, qPagTxt: 'Página ' + pag + ' de ' + paginas,
      qPagNums: nums.map(p => ({ n: p, go: () => ir(p), bg: p === pag ? '#1E7C92' : '#fff', cor: p === pag ? '#fff' : '#3C545B', borda: p === pag ? '#1E7C92' : '#DCE7EB' })),
      qTemAnterior: pag > 1, qTemProxima: pag < paginas, qAnterior: () => ir(pag - 1), qProxima: () => ir(pag + 1),
      qCadernoOps: [['salvas', 'Salvas', nSalvas], ['revisar', 'Para revisar (errei ou quase)', nRevisar]].map(([k, l, n]) => ({ label: l, n, go: () => this.qFiltro({ qCaderno: k }),
        bg: s.qCaderno === k ? '#1E7C92' : '#fff', cor: s.qCaderno === k ? '#fff' : '#3C545B', borda: s.qCaderno === k ? '#1E7C92' : '#DCE7EB' })),
      qZerar: () => this.pedirConfirmacao({ titulo: 'Zerar o progresso das questões?', texto: 'As marcações de Acertei, Quase e Errei deste navegador serão apagadas. As questões salvas no caderno continuam.', label: 'Zerar', ok: () => { this.salvarLocal('hangar.questoes', {}); this.setState({ qProg: {}, qFixos: {} }); } }),
      qTemProgresso: Object.keys(prog).length > 0,
      // simulado
      qSimConfig: aba === 'simulado' && !emSessao && !fim && !s.qSoIds, qSimEmSessao: aba === 'simulado' && emSessao && !s.qSoIds, qSimFim: aba === 'simulado' && fim && !s.qSoIds,
      qSimAreaSel: s.qSimArea, qSimAreaOps: [{ value: 'todas', label: 'Todas as áreas' }].concat(Q.areas.map(a => ({ value: a.id, label: a.nome })),
        nSabatinas ? [{ value: 'sabatinas', label: 'Só as das sabatinas (' + nSabatinas + ')' }] : []),
      qOnSimArea: (e) => this.setState({ qSimArea: e.target.value }),
      qSimQtds: [10, 20, 30].map(n => ({ n, go: () => this.setState({ qSimQtd: n }), bg: s.qSimQtd === n ? '#1E7C92' : '#fff', cor: s.qSimQtd === n ? '#fff' : '#3C545B', borda: s.qSimQtd === n ? '#1E7C92' : '#DCE7EB' })),
      qComecar: () => this.qComecarSimulado(),
      qPosLinha: ses ? 'Questão ' + (ses.feitas + 1) + ' de ' + ses.total : '',
      qBarra: ses && ses.total ? Math.round(ses.feitas / ses.total * 100) : 0,
      qAviso: card && card.aviso ? card.aviso : '', qTemAviso: !!(card && card.aviso),
      qPergunta: card ? card.pergunta : '', qResposta: card ? card.resposta : '', qOnde: card ? this.qCodigo(card) + ' · ' + this.qNomeArea(card) + this.qSufixoOrigem(card) : '',
      qSimTitulo: ses && ses.titulo ? ses.titulo : '', qTemSimTitulo: !!(ses && ses.titulo), qSimDoEdital: !!(ses && ses.doEdital), qVoltarEdital: () => this.setState({ screen: 'edital', qSessao: null, qMostrar: false, qSoIds: null, qSoTitulo: null }),
      qImagens: card && s.qMostrar ? (card.imagens || []).map(nm => ({ src: Q.imagens[nm] || '' })).filter(i => i.src) : [],
      qMostrar: !!s.qMostrar, qEscondida: !s.qMostrar, qVerResposta: () => this.setState({ qMostrar: true }),
      qAcertei: () => this.qResponderSimulado('acertei'), qQuase: () => this.qResponderSimulado('quase'), qErrei: () => this.qResponderSimulado('errei'),
      qSair: () => this.setState({ qSessao: null, qMostrar: false }),
      qPlacar: ses ? ses.placar : { acertei: 0, quase: 0, errei: 0 },
      qFimNota: ses && ses.total ? Math.round(ses.placar.acertei / ses.total * 100) + '% de acerto' : '',
    };
  }
  // ===== Treinamentos (src/data/treinamentos.json): módulos com conteúdo, teste rápido e exercícios =====
  // Progresso fica neste navegador: hangar.treinos = { <treino>: { quiz: { <módulo>: [opção escolhida por pergunta] } } }
  abrirTreinamentos() { this.setState({ screen: 'treinamentos', treinoId: null }); if (typeof window !== 'undefined') window.scrollTo(0, 0); }
  abrirTreino(id, mod) {
    const t = this.TREINOS.find(x => x.id === id); if (!t) return;
    const n = Math.max(0, Math.min((t.modulos || []).length - 1, Number(mod) || 0));
    this.setState({ screen: 'treinamentos', treinoId: id, treinoMod: n });
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
  }
  responderTreino(treino, mod, q, op) {
    const prog = { ...(this.state.treinoProg || {}) }; const t = { ...(prog[treino] || {}) }; const quiz = { ...(t.quiz || {}) };
    const resp = (quiz[mod] || []).slice(); if (resp[q] !== undefined && resp[q] !== null) return; // resposta não muda: refaça o teste
    resp[q] = op; quiz[mod] = resp; t.quiz = quiz; prog[treino] = t;
    this.salvarLocal('hangar.treinos', prog); this.setState({ treinoProg: prog });
  }
  refazerTesteTreino(treino, mod) {
    const prog = { ...(this.state.treinoProg || {}) }; const t = { ...(prog[treino] || {}) }; const quiz = { ...(t.quiz || {}) };
    delete quiz[mod]; t.quiz = quiz; prog[treino] = t;
    this.salvarLocal('hangar.treinos', prog); this.setState({ treinoProg: prog });
  }
  // Situação de um treinamento: módulos com teste respondido por inteiro e acertos.
  treinoSituacao(t, prog) {
    const quiz = ((prog || {})[t.id] || {}).quiz || {};
    const mods = (t.modulos || []).map(m => { const r = quiz[m.id] || []; const n = (m.quiz || []).length;
      const respondidas = (m.quiz || []).filter((_, i) => r[i] !== undefined && r[i] !== null).length;
      const acertos = (m.quiz || []).filter((q, i) => r[i] === q.correta).length;
      return { feito: n > 0 && respondidas === n, iniciado: respondidas > 0, acertos, n }; });
    const feitos = mods.filter(x => x.feito).length;
    return { mods, feitos, total: mods.length, acertos: mods.reduce((a, x) => a + x.acertos, 0), perguntas: mods.reduce((a, x) => a + x.n, 0) };
  }
  numBr(v) { const n = Number(String(v || '').trim().replace(/\./g, '').replace(',', '.')); return isFinite(n) ? n : NaN; }
  fmtNum(n, casas) { return Number(n).toLocaleString('pt-BR', { maximumFractionDigits: casas === undefined ? 2 : casas, minimumFractionDigits: 0 }); }
  // Curva ABC do exercício: valor = qtd × custo, ordena, % acumulado e classe pelos cortes (padrão 80/90).
  abcResolucao(ex) {
    const itens = (ex.itens || []).map((x, i) => ({ ...x, idx: i, valor: x.qtd * x.custo }));
    const total = itens.reduce((a, x) => a + x.valor, 0) || 1; const [ca, cb] = ex.cortes || [80, 90];
    let acum = 0;
    return itens.slice().sort((a, b) => b.valor - a.valor).map(x => { const pct = x.valor / total * 100; acum += pct;
      return { ...x, pct, acum, classe: acum <= ca + 1e-9 ? 'A' : acum <= cb + 1e-9 ? 'B' : 'C' }; });
  }
  // PDFs de materiais/ (slides de treinamento). No site, o caminho é do próprio servidor (Vercel ou
  // Coolify); com o Hangar.html aberto do disco (file://), o link vai para a publicação da Vercel.
  urlMaterial(arq) { return !arq ? '' : (typeof location !== 'undefined' && /^https?:$/.test(location.protocol) ? '/' : 'https://hangar-produtiva.vercel.app/') + arq; }
  infoMaterial(x) { return x ? 'PDF · ' + x.paginas + ' páginas · ' + String(x.mb).replace('.', ',') + ' MB' : ''; }
  // tabela de um bloco (colunas + linhas de texto) no formato que o template percorre
  tabelaVals(tb) { return tb ? { cols: tb.colunas || [], rows: (tb.linhas || []).map(l => ({ cels: l })) } : { cols: [], rows: [] }; }
  treinoVals(s) {
    const prog = s.treinoProg || {}; const brl = (v) => 'R$ ' + this.fmtNum(v, 2);
    const treinosLista = this.TREINOS.map(t => { const sit = this.treinoSituacao(t, prog);
      return { ...t, nModulos: sit.total, minutos: (t.modulos || []).reduce((a, m) => a + (m.minutos || 0), 0),
        progressoTexto: sit.feitos ? sit.feitos + ' de ' + sit.total + ' módulos concluídos' : 'Ainda não começou',
        pct: sit.total ? Math.round(sit.feitos / sit.total * 100) : 0, botao: sit.feitos === sit.total && sit.total ? 'Rever' : sit.feitos || sit.mods.some(m => m.iniciado) ? 'Continuar' : 'Começar',
        temSlides: !!t.slides, slidesUrl: this.urlMaterial((t.slides || {}).arquivo), slidesInfo: this.infoMaterial(t.slides),
        abrir: () => { const prox = sit.mods.findIndex(m => !m.feito); this.abrirTreino(t.id, prox < 0 ? 0 : prox); } }; });
    // grupos na ordem em que aparecem em treinamentos.json
    const GRUPO_DESC = { 'Treinamentos de escopo (PTPJ)': 'Para consultores: o escopo do conceito à entrega, com exercícios e teste rápido em cada módulo.',
      'Oficina de Escopos': 'Para gerentes e para quem estuda para o PSGP: como usar os dados do cliente para decidir e entregar mais do que o escopo pede.' };
    const treinoGrupos = [];
    treinosLista.forEach(x => { const nome = x.grupo || 'Outros treinamentos'; let g = treinoGrupos.find(y => y.nome === nome);
      if (!g) { g = { nome, descricao: GRUPO_DESC[nome] || '', hasDescricao: !!GRUPO_DESC[nome], itens: [] }; treinoGrupos.push(g); } g.itens.push(x); });
    const t = s.treinoId ? this.TREINOS.find(x => x.id === s.treinoId) : null;
    const base = { treinosLista, treinoGrupos, hasTreinos: treinosLista.length > 0, treinoListaVisivel: !t, treinoAberto: !!t, voltarTreinos: () => this.abrirTreinamentos() };
    if (!t) return base;
    const sit = this.treinoSituacao(t, prog); const i = Math.max(0, Math.min(t.modulos.length - 1, s.treinoMod || 0)); const m = t.modulos[i];
    const resp = ((prog[t.id] || {}).quiz || {})[m.id] || [];
    const escopo = t.escopoId ? this.escopoPorId(t.escopoId) : null;
    const blocos = (m.blocos || []).map(b => ({ ...b, isTexto: b.tipo === 'texto', isLista: b.tipo === 'lista', isFormula: b.tipo === 'formula', isDestaque: b.tipo === 'destaque',
      isTabela: b.tipo === 'tabela', isExercicio: b.tipo === 'exercicio',
      hasTitulo: !!b.titulo, itens: b.itens || [], legenda: b.legenda || [], hasLegenda: !!(b.legenda && b.legenda.length),
      tab: this.tabelaVals(b.tipo === 'tabela' ? b : b.tabela), hasTab: !!(b.tipo === 'tabela' || b.tabela), nota: b.nota || '', hasNota: !!b.nota,
      tarefas: b.tarefas || [], hasTarefas: !!(b.tarefas && b.tarefas.length), gabarito: b.gabarito || '',
      gabTab: this.tabelaVals(b.gabaritoTabela), hasGabTab: !!b.gabaritoTabela }));
    const quiz = (m.quiz || []).map((q, qi) => { const r = resp[qi]; const respondida = r !== undefined && r !== null;
      return { n: qi + 1, pergunta: q.pergunta, respondida, pendente: !respondida, acertou: respondida && r === q.correta, errou: respondida && r !== q.correta, explicacao: q.explicacao,
        opcoes: q.opcoes.map((o, oi) => { const certa = oi === q.correta, escolhida = oi === r;
          return { texto: o, letra: 'ABCDE'[oi], escolher: () => this.responderTreino(t.id, m.id, qi, oi),
            bg: !respondida ? '#fff' : certa ? '#EAF7EE' : escolhida ? '#FCEDEE' : '#fff', borda: !respondida ? '#DCE7EB' : certa ? '#8FD0A8' : escolhida ? '#E6AFB5' : '#EEF3F5',
            cor: !respondida ? '#163B45' : certa ? '#1F6B43' : escolhida ? '#9E2F3B' : '#9DAEB4', cursor: respondida ? 'default' : 'pointer',
            marca: respondida && certa ? '✓' : respondida && escolhida ? '✗' : '' }; }) }; });
    const ms = sit.mods[i];
    // exercícios
    const c = s.calcEs; const z = { '90': 1.28, '95': 1.65, '99': 2.33 }[c.nivel] || 1.65;
    const cm = this.numBr(c.cm), sg = this.numBr(c.sigma), tr = this.numBr(c.tr);
    const calcOk = [cm, sg, tr].every(v => isFinite(v) && v >= 0);
    const es = calcOk ? Math.round(z * sg * Math.sqrt(tr)) : null; const pp = calcOk ? Math.round(cm * tr + es) : null;
    const setCalc = (k) => (e) => { const v = e.target.value; this.setState(st => ({ calcEs: { ...st.calcEs, [k]: v } })); };
    const ex = t.exercicioAbc || { itens: [] }; const resol = this.abcResolucao(ex); const porIdx = {}; resol.forEach(x => { porIdx[x.idx] = x; });
    const abcAcertos = ex.itens.filter((_, k) => s.abcResp[k] === porIdx[k].classe).length;
    const fontes = (t.fontes || []).map(f => ({ ...f, hasUrl: !!f.url, semUrl: !f.url }));
    return { ...base, treino: t, treinoTitulo: t.titulo, treinoSub: t.subtitulo, treinoPublico: t.publico, treinoDuracao: t.duracao,
      treinoPct: sit.total ? Math.round(sit.feitos / sit.total * 100) : 0, treinoProgressoTexto: sit.feitos + ' de ' + sit.total + ' módulos concluídos',
      treinoConcluido: sit.total > 0 && sit.feitos === sit.total, treinoNota: sit.acertos + ' de ' + sit.perguntas + ' acertos nos testes',
      treinoEscopo: escopo ? escopo.nome : '', hasTreinoEscopo: !!escopo, abrirTreinoEscopo: () => { if (escopo) this.openEscopo(escopo.id); },
      treinoFontes: fontes, treinoResponsavel: (t.responsavel || {}).nome || '',
      treinoTemSlides: !!t.slides, treinoSlidesNome: (t.slides || {}).nome || '', treinoSlidesUrl: this.urlMaterial((t.slides || {}).arquivo), treinoSlidesInfo: this.infoMaterial(t.slides),
      treinoModulos: t.modulos.map((x, k) => ({ n: k + 1, titulo: x.titulo, ativo: k === i, feito: sit.mods[k].feito, pendente: !sit.mods[k].feito,
        bg: k === i ? '#EAF6F9' : 'transparent', cor: k === i ? '#163B45' : '#3C545B', peso: k === i ? '600' : '500', ir: () => this.abrirTreino(t.id, k) })),
      modN: i + 1, modTotal: t.modulos.length, modTitulo: m.titulo, modResumo: m.resumo, modMinutos: m.minutos ? '~' + m.minutos + ' min' : '',
      modBlocos: blocos, modFerramentas: (m.ferramentas || []).map(fid => this.allData().find(d => d.id === fid)).filter(Boolean).map(d => ({ nome: d.nome, abrir: () => this.openContent(d.id) })),
      hasModFerramentas: (m.ferramentas || []).length > 0, modCase: m.case ? (this.allCases().find(x => x.id === m.case) || null) : null,
      hasModCase: !!(m.case && this.allCases().some(x => x.id === m.case)), abrirModCase: () => { if (m.case) this.openCase(m.case); },
      modCaseNome: m.case ? ((this.allCases().find(x => x.id === m.case) || {}).cliente || '') : '',
      modQuiz: quiz, hasModQuiz: quiz.length > 0, modQuizFeito: ms.feito, modQuizPlacar: ms.acertos + ' de ' + ms.n + ' certas',
      refazerTeste: () => this.refazerTesteTreino(t.id, m.id),
      s_calcNivel: c.nivel, ultimoModulo: i === t.modulos.length - 1,
      temAnterior: i > 0, temProximo: i < t.modulos.length - 1, irAnterior: () => this.abrirTreino(t.id, i - 1), irProximo: () => this.abrirTreino(t.id, i + 1),
      proximoTitulo: i < t.modulos.length - 1 ? t.modulos[i + 1].titulo : '',
      // calculadora ES/PP
      isExEsPp: m.exercicio === 'es-pp', calcCm: c.cm, calcSigma: c.sigma, calcTr: c.tr, onCalcCm: setCalc('cm'), onCalcSigma: setCalc('sigma'), onCalcTr: setCalc('tr'), onCalcNivel: setCalc('nivel'),
      calcNiveis: [{ v: '90', l: '90% (z = 1,28)' }, { v: '95', l: '95% (z = 1,65)' }, { v: '99', l: '99% (z = 2,33)' }].map(o => ({ value: o.v, label: o.l, selected: o.v === c.nivel })),
      calcOk, calcErro: !calcOk, calcEs: calcOk ? this.fmtNum(es, 0) : '—', calcPp: calcOk ? this.fmtNum(pp, 0) : '—',
      calcConta: calcOk ? 'ES = ' + this.fmtNum(z) + ' × ' + this.fmtNum(sg) + ' × √' + this.fmtNum(tr) + ' ≈ ' + this.fmtNum(es, 0) + '   ·   PP = ' + this.fmtNum(cm) + ' × ' + this.fmtNum(tr) + ' + ' + this.fmtNum(es, 0) + ' ≈ ' + this.fmtNum(pp, 0) : 'Preencha os três campos com números (use vírgula para decimais).',
      // exercício Curva ABC
      isExAbc: m.exercicio === 'abc' && ex.itens.length > 0, abcEnunciado: ex.enunciado || '',
      abcLinhas: ex.itens.map((x, k) => { const r = s.abcResp[k] || ''; const certo = porIdx[k].classe;
        return { nome: x.nome, qtd: this.fmtNum(x.qtd, 0), custo: brl(x.custo), resposta: r,
          opcoes: [{ value: '', label: '—', selected: !r }].concat(['A', 'B', 'C'].map(v => ({ value: v, label: v, selected: r === v }))),
          escolher: (e) => { const v = e.target.value; this.setState(st => ({ abcResp: { ...st.abcResp, [k]: v }, abcConferido: false })); },
          conferido: s.abcConferido, marca: !s.abcConferido ? '' : r === certo ? '✓' : r ? '✗ era ' + certo : 'é ' + certo, marcaCor: r === certo ? '#1F6B43' : r ? '#9E2F3B' : '#7C9097' }; }),
      abcConferir: () => this.setState({ abcConferido: true }), abcLimpar: () => this.setState({ abcResp: {}, abcConferido: false }),
      abcConferido: s.abcConferido, abcPlacar: abcAcertos + ' de ' + ex.itens.length + ' classes certas',
      abcResolucao: resol.map(x => ({ nome: x.nome, valor: brl(x.valor), pct: this.fmtNum(x.pct, 1) + '%', acum: this.fmtNum(x.acum, 1) + '%', classe: x.classe,
        corClasse: { A: '#1E7C92', B: '#9A6B17', C: '#7C9097' }[x.classe] })) };
  }
  componentWillUnmount() {
    if (typeof window === 'undefined') return;
    window.removeEventListener('hashchange', this._onHash); window.removeEventListener('keydown', this._onKey); if (this._onCsp) document.removeEventListener('securitypolicyviolation', this._onCsp);
  }
  openEscopo(id) { this.setState({ screen:'escopos', escopoId:id }); if(typeof window!=='undefined') window.scrollTo(0,0); }

  toggleFilter(group, value) {
    this.setState(s => {
      const arr = s.filters[group];
      const next = arr.includes(value) ? arr.filter(v=>v!==value) : arr.concat(value);
      return { filters: { ...s.filters, [group]: next } };
    });
  }

  computeFiltered() {
    const f = this.state.filters;
    const termos = this.termosDe(this.state.query); const frase = termos.join(' ');
    // clientes dos cases que usaram cada ferramenta: buscar "Aqua Coco" traz as ferramentas daquele projeto
    const clientesPor = {};
    if (termos.length) for (const c of this.allCases()) for (const fid of (c.ferramentas||[])) (clientesPor[fid] = clientesPor[fid] || []).push(c.cliente);
    const pontos = {};
    const lista = this.allData().filter(it => {
      const uso = this.usoDe(it.id);
      if (f.tipo.length && !f.tipo.includes(it.tipo)) return false;
      if (f.area.length && !f.area.includes(it.categoria)) return false;
      if (f.escopo.length && !uso.some(u => f.escopo.includes(u.escopoId))) return false;
      if (f.complexidade.length && !f.complexidade.includes(it.complexidade)) return false;
      if (f.status.length && !f.status.includes(it.status)) return false;
      if (f.freq.length && !f.freq.includes(it.freq)) return false;
      if (f.responsavel.length && !f.responsavel.includes(this.respNome(it.responsavel))) return false;
      if (termos.length) {
        // Busca no conteúdo inteiro da ficha, não só no cabeçalho — sem acento e sem caixa.
        const hay = this.normaliza([
          it.nome, it.descricao, it.problema, it.categoria, it.tipo, this.respNome(it.responsavel), it.objetivo,
          ...(it.quandoUsar||[]), ...(it.quandoNao||[]), ...(it.entradas||[]), ...(it.saidas||[]),
          ...(it.passos||[]), ...(it.perguntas||[]), ...(it.cuidados||[]), ...(it.exemplos||[]),
          ...(it.anexos||[]).map(a=>a.nome), ...uso.map(u=>u.escopoNome+' '+u.etapaNome), ...(clientesPor[it.id]||[]),
        ].join(' '));
        if (!this.bateTermos(hay, termos)) return false;
        pontos[it.id] = this.pontuar(it.nome, hay, termos, frase) + (this.normaliza(it.descricao).includes(frase) ? 5 : 0);
      }
      return true;
    });
    // com busca, o mais relevante primeiro (nome antes de conteúdo); sem busca, a ordem do acervo
    return termos.length ? lista.map((it, i) => ({ it, i })).sort((a, b) => (pontos[b.it.id] - pontos[a.it.id]) || (a.i - b.i)).map(x => x.it) : lista;
  }

  buildFilterGroups() {
    const data = this.allData();
    const tx = this.TAXONOMIA;
    // Os valores vêm da taxonomia (inclusive os legados: opção com contagem zero some sozinha).
    const groups = [
      { key:'tipo', label:'Tipo de conteúdo', values:Object.keys(tx.tipos) },
      { key:'area', label:'Área de aplicação', field:'categoria', values:Object.keys(tx.categorias) },
      { key:'escopo', label:'Usada no escopo', options:this.ESCOPOS.map(e=>({ value:e.id, label:e.nome })), match:(d,v)=>this.vinculosDe(d.id).some(u=>u.escopoId===v) },
      { key:'complexidade', label:'Complexidade', values:Object.keys(tx.complexidade) },
      { key:'status', label:'Status', values:Object.keys(tx.status) },
      { key:'freq', label:'Frequência de uso', values:tx.freq },
    ];
    return groups.map(g => {
      const field = g.field || g.key;
      const opts = (g.options || g.values.map(v=>({ value:v, label:v }))).map(o => {
        const count = data.filter(d => g.match ? g.match(d, o.value) : d[field]===o.value).length;
        const active = this.state.filters[g.key].includes(o.value);
        return { value:o.value, label:o.label, count, active, inactive:!active, toggle: ()=>this.toggleFilter(g.key, o.value) };
      }).filter(o => o.count>0 || o.active);
      return { key:g.key, label:g.label, options:opts };
    });
  }

  buildBlocks(it) {
    const o = this.state.open;
    const mk = (key) => ({ open:!!o[key], chevron: o[key]?'rotate(180deg)':'rotate(0deg)', toggle: ()=>this.setState(s=>({open:{...s.open,[key]:!s.open[key]}})) });
    return [
      { key:'quando', num:'1', title:'Quando usar e quando não usar', isDual:true, isSteps:false, isList:false,
        aLabel:'✓ Use quando', aColor:'#2E7D52', aItems:it.quandoUsar||[],
        bLabel:'✕ Evite quando', bColor:'#B23B47', bItems:it.quandoNao||[],
        hint:(it.quandoUsar||[]).length+' situações', ...mk('quando') },
      { key:'passos', num:'2', title:'Passo a passo de aplicação', isSteps:true, isDual:false, isList:false,
        steps:(it.passos||[]).map((t,i)=>({n:i+1,text:t})), hint:(it.passos||[]).length+' passos', ...mk('passos') },
      { key:'io', num:'3', title:'Entradas e saídas', isDual:true, isSteps:false, isList:false,
        aLabel:'Entradas necessárias', aColor:'#1E7C92', aItems:it.entradas||[],
        bLabel:'Saídas esperadas', bColor:'#39795B', bItems:it.saidas||[],
        hint:'', ...mk('io') },
      { key:'perguntas', num:'4', title:'Perguntas-chave', isList:true, isDual:false, isSteps:false,
        items:it.perguntas||[], marker:'?', hint:(it.perguntas||[]).length+' perguntas', ...mk('perguntas') },
      { key:'cuidados', num:'5', title:'Cuidados e erros comuns', isList:true, isDual:false, isSteps:false,
        items:it.cuidados||[], marker:'!', hint:'', ...mk('cuidados') },
      { key:'exemplos', num:'6', title:'Exemplos de aplicação', isList:true, isDual:false, isSteps:false,
        items:it.exemplos||[], marker:'›', hint:'', ...mk('exemplos') },
    ].map(b => ({ headBg: b.open ? '#FBFDFD' : '#fff', ...b }));
  }

  publish() {
    const f = this.state.form;
    if (!f.nome.trim() || !f.descricao.trim()) { this.showToast('Preencha ao menos nome e descrição.', 'erro'); return; }
    const id = 'novo-'+Date.now();
    const item = {
      id, nome:f.nome, tipo:f.tipo, categoria:f.categoria, complexidade:f.complexidade,
      tempo:f.tempo||'A definir', status:'Em revisão', freq:'Baixa',
      responsavel:f.responsavel||'Núcleo CIEP', atualizado:this.hoje(), revisao:{ status:'rascunho', revisor:null, data:null },
      descricao:f.descricao, objetivo:f.objetivo||'—', problema:f.problema||'—',
      quandoUsar:['Definir durante a revisão do conteúdo'], quandoNao:['—'],
      entradas:['—'], saidas:['—'], passos:['Conteúdo gerado automaticamente a partir do cadastro.'],
      perguntas:['—'], cuidados:['—'], exemplos:['—'], anexos:[]
    };
    this.salvarLocal('hangar.formRascunho', null);
    this.setState(s => { const extra = [item, ...s.extra]; this.salvarLocal('hangar.extra', extra); return { extra, form:this.formVazio() }; });
    this.showToast('Conteúdo salvo neste navegador. Para publicar para todos, envie ao CIEP.');
    setTimeout(()=>this.openContent(id), 1100);
  }

  // window.claude.complete só existe quando o Hangar roda dentro do Claude (claude.ai). No Coolify ou no
  // HTML baixado ela não existe: avisamos isso em vez de um "tente de novo" que nunca vai funcionar.
  iaDisponivel() { return typeof window !== 'undefined' && !!(window.claude && typeof window.claude.complete === 'function'); }
  get IA_INDISPONIVEL() { return 'A IA só funciona quando o Hangar é aberto dentro do Claude (claude.ai). Neste endereço, preencha manualmente.'; }
  salvarRascunhoForm() {
    const f = this.state.form;
    if (!f.nome.trim() && !f.descricao.trim()) { this.showToast('Nada para salvar ainda: preencha pelo menos o nome.'); return; }
    const ok = this.salvarLocal('hangar.formRascunho', f);
    this.showToast(ok ? 'Rascunho salvo neste navegador. Ele volta preenchido quando você abrir o Cadastrar.' : 'Não consegui salvar o rascunho neste navegador.', ok ? 'ok' : 'erro');
  }
  goDocs() { this.setState(st=>({ screen:'docs', doc: st.doc || this.defaultDoc() })); if(typeof window!=='undefined') window.scrollTo(0,0); }

  parseAIJson(text) {
    if (!text) throw new Error('empty');
    let t = String(text).trim();
    const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fence) t = fence[1].trim();
    const a = t.indexOf('{');
    if (a > 0) t = t.slice(a);
    try { return JSON.parse(t); } catch(e) {}
    // salvage truncated JSON: cut to last complete object, then balance brackets
    let s = t;
    const lastBrace = s.lastIndexOf('}');
    if (lastBrace > -1) s = s.slice(0, lastBrace + 1);
    let open = 0, openB = 0, inStr = false, esc = false;
    for (const ch of s) {
      if (esc) { esc = false; continue; }
      if (ch === '\\') { esc = true; continue; }
      if (ch === '"') { inStr = !inStr; continue; }
      if (inStr) continue;
      if (ch === '{') open++; else if (ch === '}') open--;
      else if (ch === '[') openB++; else if (ch === ']') openB--;
    }
    while (openB-- > 0) s += ']';
    while (open-- > 0) s += '}';
    s = s.replace(/,\s*([}\]])/g, '$1');
    return JSON.parse(s);
  }

  async generateDoc() {
    const d = this.state.doc; const inp = (this.state.aiDocInput||'').trim();
    if (inp.length < 8) { this.setState({ aiError:'Descreva a ferramenta com um pouco mais de detalhe.' }); return; }
    if (!this.iaDisponivel()) { this.setState({ aiError:this.IA_INDISPONIVEL }); return; }
    this.setState({ aiLoading:true, aiError:'' });
    const isModelo = d.type === 'modelo';
    const tipoLabel = isModelo ? 'modelo editável (template)' : (d.type==='manual' ? 'manual de uso' : 'metodologia');
    const schema = isModelo
      ? '{"nome":string,"sigla":string,"subtitulo":string curto,"categoria":string,"blocos":[{"titulo":string,"itens":[3 a 4 strings BEM curtas],"w":"normal"|"wide"}]} com 5 a 7 blocos'
      : '{"nome":string,"sigla":string,"subtitulo":string curto,"categoria":string,"intro":string (1 parágrafo de 2 frases),"secoes":[{"grupo":string,"titulo":string,"descricao":string (no máximo 2 frases curtas),"perguntas":[2 strings curtas]}]} com EXATAMENTE 4 seções (no máximo 5) agrupadas logicamente';
    const prompt = 'Você é um consultor sênior da Produtiva Júnior (empresa júnior de consultoria) criando a documentação padronizada de uma ferramenta de consultoria. Com base na descrição macro abaixo, gere uma '+tipoLabel+', em português do Brasil, prática e específica. Responda SOMENTE com JSON válido e COMPLETO, sem comentários, exatamente neste formato: '+schema+'. Seja MUITO conciso (frases curtas) para que a resposta caiba inteira e o JSON feche corretamente.\n\nDescrição macro:\n'+inp;
    try {
      const out = await window.claude.complete({ messages:[{ role:'user', content: prompt }] });
      const j = this.parseAIJson(out);
      const patch = { nome:j.nome||d.nome, sigla:j.sigla||'', subtitulo:j.subtitulo||'', categoria:j.categoria||d.categoria };
      if (isModelo) { patch.blocos = (j.blocos||[]).map(b=>({ titulo:b.titulo||'Bloco', itens:Array.isArray(b.itens)?b.itens:[], w:b.w==='wide'?'wide':'normal' })); }
      else { patch.intro = j.intro||''; patch.secoes = (j.secoes||[]).map(x=>({ grupo:x.grupo||'Geral', titulo:x.titulo||'', descricao:x.descricao||'', perguntas:Array.isArray(x.perguntas)?x.perguntas:[] })); }
      this.updateDoc(patch);
      this.setState({ aiLoading:false });
      this.showToast('Documentação gerada pela IA. Revise e ajuste se quiser.');
    } catch(e) {
      this.setState({ aiLoading:false, aiError:'Não consegui gerar agora. Tente refinar a descrição e gerar de novo.' });
    }
  }

  async generateTool() {
    const inp = (this.state.aiToolInput||'').trim();
    if (inp.length < 8) { this.setState({ aiToolError:'Cole ou descreva o conteúdo da ferramenta primeiro.' }); return; }
    if (!this.iaDisponivel()) { this.setState({ aiToolError:this.IA_INDISPONIVEL }); return; }
    this.setState({ aiToolLoading:true, aiToolError:'' });
    const nomeHint = (this.state.aiToolNome||'').trim();
    const tx = this.TAXONOMIA;
    const en = (arr) => arr.map(v=>'"'+v+'"').join('|');
    const schema = '{"nome":string,"tipo":'+en(this.vivos(tx.tipos))+',"categoria":'+en(this.vivos(tx.categorias))+',"complexidade":'+en(Object.keys(tx.complexidade))+',"tempo":string curto,"descricao":string (1 frase),"objetivo":string (1 frase),"problema":string (1 frase),"quandoUsar":[3 strings curtas],"quandoNao":[2 strings curtas],"entradas":[3 strings curtas],"saidas":[3 strings curtas],"passos":[4 a 5 strings curtas],"perguntas":[3 strings curtas],"cuidados":[2 strings curtas],"exemplos":[2 strings curtas]}';
    const prompt = 'Você é um consultor sênior da Produtiva Júnior. Com base no conteúdo abaixo, estruture uma ferramenta de consultoria para a biblioteca interna, em português do Brasil. Responda SOMENTE com JSON válido e COMPLETO neste formato exato: '+schema+'. Seja específico mas MUITO conciso (frases curtas, itens curtos) para que a resposta caiba inteira e o JSON feche.'+(nomeHint?(' O nome da ferramenta é "'+nomeHint+'".'):'')+'\n\nConteúdo de referência:\n'+inp;
    try {
      const out = await window.claude.complete({ messages:[{ role:'user', content: prompt }] });
      const j = this.parseAIJson(out);
      const id = 'ia-'+Date.now();
      const arr = (v,f)=>Array.isArray(v)&&v.length?v:f;
      const item = {
        id, nome: j.nome || nomeHint || 'Ferramenta gerada', tipo: this.vivos(tx.tipos).includes(j.tipo)?j.tipo:'Ferramenta',
        categoria: this.vivos(tx.categorias).includes(j.categoria)?j.categoria:this.vivos(tx.categorias)[0],
        complexidade: Object.keys(tx.complexidade).includes(j.complexidade)?j.complexidade:'Médio',
        tempo: j.tempo||'A definir', status:'Em revisão', freq:'Baixa',
        responsavel:'Gerado por IA · CIEP', atualizado:this.hoje(), revisao:{ status:'rascunho', revisor:null, data:null },
        descricao: j.descricao||'', objetivo: j.objetivo||'', problema: j.problema||'',
        quandoUsar: arr(j.quandoUsar,['—']), quandoNao: arr(j.quandoNao,['—']),
        entradas: arr(j.entradas,['—']), saidas: arr(j.saidas,['—']), passos: arr(j.passos,['—']),
        perguntas: arr(j.perguntas,['—']), cuidados: arr(j.cuidados,['—']), exemplos: arr(j.exemplos,['—']),
        anexos: [], geradoIA: true
      };
      this.setState(st=>{ const extra = [item, ...st.extra]; this.salvarLocal('hangar.extra', extra); return { extra, aiToolLoading:false, aiToolInput:'', aiToolNome:'' }; });
      this.showToast('Ferramenta gerada por IA e salva neste navegador (em revisão). Envie ao CIEP para publicar.');
      setTimeout(()=>this.openContent(id), 900);
    } catch(e) {
      this.setState({ aiToolLoading:false, aiToolError:'Não consegui gerar agora. Tente refinar o conteúdo e gerar de novo.' });
    }
  }
  // ===== Cadastro de modelo-padrão de ferramenta (lê anexo) =====
  onModeloFile(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const nomeGuess = file.name.replace(/\.[a-z0-9]+$/i,'').replace(/^\[[^\]]*\]\s*/,'').replace(/^(modelo|template)\s*[-–]\s*/i,'').trim();
    this.setState(st=>({ modeloFile:{ name:file.name, type:file.type, size:file.size }, modeloError:'', modeloNome: st.modeloNome || nomeGuess }));
  }
  clearModeloFile() { this.setState({ modeloFile:null }); }

  async readModelo() {
    const f = this.state.modeloFile;
    if (!f) { this.setState({ modeloError:'Anexe a imagem ou o PDF do modelo da ferramenta.' }); return; }
    if (!this.iaDisponivel()) { this.setState({ modeloError:this.IA_INDISPONIVEL }); return; }
    this.setState({ modeloLoading:true, modeloError:'' });
    const nomeHint = (this.state.modeloNome||'').trim() || f.name.replace(/\.[a-z0-9]+$/i,'');
    const schema = '{"nome":string,"sigla":string curto,"layout":"canvas"|"grid","blocos":[{"titulo":string,"dica":string (1 frase do que preencher)}]}';
    const prompt = 'Você é um consultor da Produtiva Júnior cadastrando o MODELO-PADRÃO (formato/layout) de uma ferramenta de consultoria a partir de um anexo enviado (imagem ou PDF) chamado "'+f.name+'"'+(nomeHint?(', referente à ferramenta "'+nomeHint+'"'):'')+'. Extraia o FORMATO da ferramenta: a lista de blocos/quadrantes/seções que a compõem, na ordem do modelo, com uma dica curta do que cada um recebe. Esse formato será usado como PADRÃO para gerar a ferramenta preenchida depois. Use layout "canvas" se a ferramenta é um quadro/canvas de blocos (ex.: Business Model Canvas) e "grid" caso contrário. Responda SOMENTE com JSON válido e COMPLETO neste formato: '+schema+'. Seja conciso.';
    try {
      const out = await window.claude.complete({ messages:[{ role:'user', content: prompt }] });
      const j = this.parseAIJson(out);
      const blocos = (j.blocos||[]).map(b=>({ titulo:b.titulo||'Bloco', dica:b.dica||'' }));
      if (!blocos.length) throw new Error('sem blocos');
      const id = 'mod-'+Date.now();
      const toolMatch = this.allData().find(d => (d.nome||'').toLowerCase() === (j.nome||nomeHint||'').toLowerCase());
      const modelo = { id, toolId: toolMatch?toolMatch.id:null, nome: j.nome||nomeHint||'Modelo de ferramenta', sigla: j.sigla||'', fonte: f.name, layout: j.layout==='canvas'?'canvas':'grid', registrado:'Montado pelo nome do arquivo', blocos };
      this.setState(st=>{ const modelos = [modelo, ...st.modelos]; this.salvarModelosLocais(modelos); return { modelos, modeloLoading:false, modeloFile:null, modeloNome:'' }; });
      this.showToast('Modelo-padrão registrado a partir do nome do arquivo. Confira os blocos na lista abaixo.');
    } catch(e) {
      this.setState({ modeloLoading:false, modeloError:'Não consegui ler o modelo agora. Tente outro arquivo ou ajuste o nome.' });
    }
  }
  removeModelo(id) {
    const m = this.state.modelos.find(x => x.id === id) || {};
    this.pedirConfirmacao({ titulo:'Remover o modelo-padrão?', texto:'A IA volta ao formato genérico para ', destaque:m.nome || 'esta ferramenta', textoFim:'.', ok:() => this.removeModeloAgora(id) });
  }
  removeModeloAgora(id) { this.setState(st=>{ const modelos = st.modelos.filter(m=>m.id!==id); this.salvarModelosLocais(modelos); return { modelos }; }); }
  // só os modelos que o membro registrou vão para o navegador; os do acervo vêm sempre de modelos.json
  salvarModelosLocais(modelos) { const doAcervo = new Set((DADOS.modelos||[]).map(m=>m.id)); this.salvarLocal('hangar.modelos', modelos.filter(m=>!doAcervo.has(m.id))); }

  updateDoc(patch) { this.setState(st=>({ doc: { ...st.doc, ...patch } })); }
  setDocType(t) { this.updateDoc({ type:t }); }
  updateSecao(i, patch) { this.setState(st=>{ const secoes=st.doc.secoes.map((x,idx)=>idx===i?{...x,...patch}:x); return { doc:{...st.doc, secoes} }; }); }
  addSecao() { this.setState(st=>({ doc:{...st.doc, secoes:[...st.doc.secoes, { grupo:'Geral', titulo:'Novo bloco', descricao:'Descreva o que este bloco representa na ferramenta.', perguntas:['Pergunta-chave para o preenchimento?'] }]} })); }
  removeSecao(i) {
    const sec = (this.state.doc && this.state.doc.secoes[i]) || {};
    this.pedirConfirmacao({ titulo:'Remover o bloco?', texto:'O bloco ', destaque:sec.titulo || '', textoFim:' vai sair da documentação.', ok:() => this.removeSecaoAgora(i) });
  }
  removeSecaoAgora(i) { this.setState(st=>({ doc:{...st.doc, secoes: st.doc.secoes.filter((_,idx)=>idx!==i)} })); }
  updateBloco(i, patch) { this.setState(st=>{ const blocos=st.doc.blocos.map((x,idx)=>idx===i?{...x,...patch}:x); return { doc:{...st.doc, blocos} }; }); }
  addBloco() { this.setState(st=>({ doc:{...st.doc, blocos:[...st.doc.blocos, { titulo:'Novo bloco', itens:['Campo de exemplo'], w:'normal' }]} })); }
  removeBloco(i) {
    const b = (this.state.doc && this.state.doc.blocos[i]) || {};
    this.pedirConfirmacao({ titulo:'Remover o bloco?', texto:'O bloco ', destaque:b.titulo || '', textoFim:' vai sair do modelo.', ok:() => this.removeBlocoAgora(i) });
  }
  removeBlocoAgora(i) { this.setState(st=>({ doc:{...st.doc, blocos: st.doc.blocos.filter((_,idx)=>idx!==i)} })); }
  // tipo 'ok' (padrão) ou 'erro'. Um toast novo cancela o timer do anterior; texto longo fica mais tempo na tela.
  showToast(msg, tipo) {
    if (this._toastTimer) clearTimeout(this._toastTimer);
    this.setState({ toast: { msg, tipo: tipo === 'erro' ? 'erro' : 'ok' } });
    this._toastTimer = setTimeout(() => { this._toastTimer = null; this.setState({ toast: null }); }, Math.min(7000, Math.max(2600, String(msg).length * 45)));
  }
  documentoHtml(d) {
    const e = (t) => this.esc(t);
    const isModelo = d.type === 'modelo';
    const tipo = isModelo ? 'Modelo' : (d.type === 'manual' ? 'Manual de uso' : 'Metodologia');
    const intro = String(d.intro || '').split('\n').filter(Boolean).map(p => '<p>' + e(p) + '</p>').join('');
    let corpo = '';
    if (isModelo) {
      corpo = '<div class="grade">' + (d.blocos || []).map(b => '<div class="bloco' + (b.w === 'wide' ? ' wide' : '') + '"><b>' + e(b.titulo) + '</b><ul>' + (b.itens || []).map(i => '<li>' + e(i) + '</li>').join('') + '</ul></div>').join('') + '</div>';
    } else {
      let grupo = null;
      corpo = (d.secoes || []).map((x, i) => {
        const g = x.grupo && x.grupo !== grupo ? '<h2>' + e(x.grupo) + '</h2>' : ''; grupo = x.grupo || grupo;
        return g + '<section><h3>' + String(i + 1).padStart(2, '0') + '. ' + e(x.titulo) + '</h3><p>' + e(x.descricao) + '</p>' +
          ((x.perguntas || []).length ? '<div class="perg"><b>Perguntas-chave</b><ul>' + x.perguntas.map(q => '<li>' + e(q) + '</li>').join('') + '</ul></div>' : '') + '</section>';
      }).join('');
    }
    return '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>' + e(d.nome) + ' — ' + tipo + '</title><style>' +
      '@page{size:A4;margin:16mm}body{font:12pt/1.55 -apple-system,"Segoe UI",Roboto,sans-serif;color:#172A30;margin:0;padding:24px;max-width:190mm}' +
      'h1{font-size:24pt;margin:4px 0}h2{font-size:12pt;margin:24px 0 6px;color:#1E7C92;text-transform:uppercase;letter-spacing:.05em}h3{font-size:13pt;margin:14px 0 4px}' +
      '.sub{color:#5E747B;font-size:13pt}.meta{font-size:9.5pt;color:#8AA0A7;letter-spacing:.06em;text-transform:uppercase}section{page-break-inside:avoid}' +
      '.perg{background:#F6F9FA;border-radius:8px;padding:8px 12px;font-size:11pt}.perg ul,.bloco ul{margin:4px 0 0;padding-left:18px}' +
      '.grade{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px}.bloco{border:1.5px solid #3C545B;border-radius:8px;padding:10px 12px}.bloco.wide{grid-column:1/-1}' +
      '.print{position:fixed;top:12px;right:12px;border:none;background:#3DAFC7;color:#fff;font:600 11pt sans-serif;padding:9px 14px;border-radius:9px;cursor:pointer}@media print{.print{display:none}body{padding:0}}' +
      '</style></head><body><button class="print" onclick="window.print()">Imprimir / salvar PDF</button>' +
      '<div class="meta">Hangar · Produtiva Júnior · ' + e(tipo) + (d.categoria ? ' · ' + e(d.categoria) : '') + '</div>' +
      '<h1>' + e(d.nome) + (d.sigla ? ' (' + e(d.sigla) + ')' : '') + '</h1>' + (d.subtitulo ? '<div class="sub">' + e(d.subtitulo) + '</div>' : '') +
      intro + corpo + '</body></html>';
  }
  exportDoc() {
    const d = this.state.doc; if (!d) return;
    const nome = this.slugDe(d.nome || 'documento') + '-' + (d.type === 'modelo' ? 'modelo' : d.type === 'manual' ? 'manual' : 'metodologia') + '.html';
    const html = this.documentoHtml(d);
    const ok = this.baixarArquivo(nome, html, 'text/html');
    this.showToast(ok ? 'Arquivo ' + nome + ' baixado. Abra e use "Imprimir / salvar PDF".' : 'Não consegui gerar o arquivo aqui.', ok ? 'ok' : 'erro');
  }
  saveDocLibrary() {
    const d = this.state.doc; const isModelo = d.type==='modelo';
    const id = 'doc-'+Date.now();
    const anexoNome = d.nome + (isModelo ? ' — Modelo.xlsx' : (d.type==='manual' ? ' — Manual.pdf' : ' — Metodologia.pdf'));
    const anexoTipo = isModelo ? 'Modelo padrão' : 'Metodologia (PDF)';
    const item = {
      id, nome:d.nome, tipo:(isModelo?'Template':'Metodologia'), categoria:d.categoria||'Processos',
      complexidade:'Médio', tempo:'A definir', status:'Em revisão', freq:'Baixa',
      responsavel:'Núcleo CIEP', atualizado:this.hoje(), revisao:{ status:'rascunho', revisor:null, data:null },
      descricao: d.subtitulo || (d.intro.split('\n')[0]||'Documento gerado pela plataforma.').slice(0,140),
      objetivo: d.intro.split('\n')[0] || '—',
      problema: 'Padronizar a documentação e o uso da ferramenta nos projetos.',
      quandoUsar: isModelo ? ['Ao aplicar a ferramenta no projeto'] : (d.secoes.slice(0,3).map(x=>x.titulo)),
      quandoNao:['—'], entradas:['—'], saidas: isModelo ? d.blocos.map(b=>b.titulo) : ['—'],
      passos: isModelo ? ['Preencha cada bloco do modelo conforme o projeto.'] : d.secoes.map((x,i)=>(i+1<10?'0':'')+(i+1)+'. '+x.titulo),
      perguntas: isModelo ? ['—'] : (d.secoes[0]?d.secoes[0].perguntas:['—']),
      cuidados:['—'], exemplos:['—'],
      anexos:[{nome:anexoNome, tipo:anexoTipo, descricao:'Documento gerado automaticamente pela plataforma.', versao:'v1.0', data:this.hoje()}]
    };
    this.setState(st=>{ const extra = [item, ...st.extra]; this.salvarLocal('hangar.extra', extra); return { extra }; });
    this.showToast('Documentação salva na biblioteca (neste navegador).');
    setTimeout(()=>{ this.openContent(id); }, 1000);
  }

  renderVals() {
    const s = this.state;
    const data = this.allData();
    const dec = (it) => it ? this.decorate(it) : null;

    // nav
    // Menu enxuto: 7 grupos no topo. Grupos com mais de uma tela ganham uma linha de subabas logo abaixo do topo.
    // As telas e os endereços (#/comece, #/auxilios, #/questoes…) continuam os mesmos; só a navegação foi agrupada.
    const grupoAtual = this.GRUPOS_NAV.find(g => g.telas.includes(s.screen)) || null;
    const navItems = this.GRUPOS_NAV.map(g => {
      const active = grupoAtual === g;
      return { label:g.label, go: () => this.abrirGrupo(g), current: active ? 'page' : 'false', bg: active?'#EAF6F9':'transparent', color: active?'#1E7C92':'#5E747B', weight: active?'600':'500' };
    });
    const subnavItens = grupoAtual && grupoAtual.sub ? grupoAtual.sub.map(x => {
      const ativo = s.screen === x.key;
      return { label: x.label, go: () => this.abrirSub(x.key), current: ativo ? 'page' : 'false', cor: ativo ? '#163B45' : '#6B8289', peso: ativo ? '600' : '500', borda: ativo ? '#3DAFC7' : 'transparent' };
    }) : [];

    // home sections — nada de contador fictício: escopos ativos e uso frequente.
    const decEscopo = (e) => {
      const g = this.TAXONOMIA.gruposEscopo[e.grupo] || { cor:'#1E7C92', bg:'#EAF6F9', label:e.grupo };
      const ferrIds = new Set(); for (const et of (e.etapas||[])) for (const f of (et.ferramentas||[])) ferrIds.add(f);
      for (const x of (e.entregaveis||[]).concat(e.estudar||[])) for (const f of (x.ferramentas||[])) ferrIds.add(f);
      const nCases = (e.casesReferencia||[]).filter(c => c.tipo !== 'cronograma').length;
      return { ...e, grupoLabel:g.label, grupoCor:g.cor, grupoBg:g.bg, ativo:e.status==='ativo', despriorizado:e.status!=='ativo',
        statusLabel: e.status==='ativo' ? 'Ativo' : 'Despriorizado',
        nEtapas:(e.etapas||[]).length, nFerr:ferrIds.size, nEntregaveis:(e.entregaveis||[]).length, nCases, respNome:this.respNome(e.responsavel),
        resumo:(e.etapas||[]).length+' etapas · '+(e.entregaveis||[]).length+' entregáveis', pick:()=>this.openEscopo(e.id) };
    };
    const porEscopo = this.ESCOPOS.filter(e=>e.status==='ativo').slice(0,3).map(decEscopo);
    const recomendados = data.filter(d=>d.freq==='Alta' && d.status==='Ativo').slice(0,3).map(dec);

    const quickChips = this.vivos(this.TAXONOMIA.tipos)
      .map(t => ({ label:this.TAXONOMIA.tipos[t].label||t, tipo:t, dot:this.TAXONOMIA.tipos[t].color, go:()=>this.setState({ screen:'biblioteca', filters:{...s.filters, tipo:[t]} }) }))
      .concat([{ label:'Escopos', dot:'#4E5E96', go:()=>this.nav('escopos') }, { label:'Cases', dot:'#B23B47', go:()=>this.nav('cases') }]);

    // cases
    const decCase = (c) => this.decorateCase(c);
    const casesTodos = this.allCases();
    const casesList = this.computeCases().sort((a,b)=>String(b.atualizado||'').localeCompare(String(a.atualizado||''))).map(decCase);
    const casesRecentes = casesTodos.slice().sort((a,b)=>String(b.atualizado||'').localeCompare(String(a.atualizado||''))).slice(0,3).map(decCase);
    const caseFilterGroups = this.buildCaseFilters();
    const caseActiveChips = [];
    caseFilterGroups.forEach(g => g.options.filter(o=>o.active).forEach(o => caseActiveChips.push({ label:o.label, remove:o.toggle })));
    const caseRaw = s.caseId ? casesTodos.find(c => c.id === s.caseId) : null;
    const caseSel = caseRaw ? decCase(caseRaw) : null;
    // formulário de case
    const fcase = s.formCase;
    const setFC = (k) => (e) => this.setState(st => ({ formCase: { ...st.formCase, [k]: e.target.value }, caseErro:'' }));
    const fc = {}; for (const k of ['cliente','segmento','porte','cidade','escopoId','escopoNome','inicio','fim','duracaoDias','gerenteNome','gerenteEmail','gerenteZap','c1Nome','c1Email','c1Zap','c2Nome','c2Email','c2Zap','c3Nome','c3Email','c3Zap','resumo','desafio','solucao','resultados','aprendizados','depoimento','tags','fotoLink','fotoLegenda','videoUrl','videoQuem','videoDuracao','meuNome','meuEmail']) fc[k] = setFC(k);
    const escopoOptions = [{ value:'', label:'Escolha o escopo…' }].concat(this.ESCOPOS.map(e => ({ value:e.id, label:e.nome }))).concat([{ value:'', label:'Outro (descrever abaixo)' }]);
    const porteOptions = [{ value:'', label:'Porte…' }].concat(this.vivos(this.TAXONOMIA.portes || []).map(v => ({ value:v, label:v })));
    const docTipoOptions = this.vivos(this.TAXONOMIA.documentosCase || []).map(v => ({ value:v, label:v }));
    const filtroFerr = this.normaliza(s.caseFiltroFerr);
    const ferrChips = data.filter(d => !filtroFerr || this.normaliza(d.nome).includes(filtroFerr)).map(d => {
      const ativo = fcase.ferramentas.includes(d.id);
      return { id:d.id, nome:d.nome, ativo, inativo:!ativo, bg: ativo?'#EAF6F9':'#fff', border: ativo?'#3DAFC7':'#DCE7EB', color: ativo?'#1E7C92':'#3C545B',
        toggle: () => this.setState(st => ({ formCase: { ...st.formCase, ferramentas: ativo ? st.formCase.ferramentas.filter(x=>x!==d.id) : st.formCase.ferramentas.concat(d.id) } })) };
    });
    const docsRows = fcase.documentos.map((d, i) => { const isPdf = /^data:application\/pdf/.test(d.url || ''); return { ...d, idx:i, n:i+1, isPdf, semPdf:!isPdf,
      setNome: (e) => this.setState(st => ({ formCase: { ...st.formCase, documentos: st.formCase.documentos.map((x,j)=>j===i?{...x,nome:e.target.value}:x) } })),
      setTipo: (e) => this.setState(st => ({ formCase: { ...st.formCase, documentos: st.formCase.documentos.map((x,j)=>j===i?{...x,tipo:e.target.value}:x) } })),
      setUrl: (e) => this.setState(st => ({ formCase: { ...st.formCase, documentos: st.formCase.documentos.map((x,j)=>j===i?{...x,url:e.target.value}:x) } })),
      remove: () => this.setState(st => ({ formCase: { ...st.formCase, documentos: st.formCase.documentos.filter((_,j)=>j!==i) } })),
      pdfKB: isPdf ? Math.round(d.url.length * 0.75 / 1024) : 0,
      anexarPdf: () => this.abrirSeletorDocPdf(i), onPdfArquivo: (e) => this.onDocPdfArquivo(i, e), removerPdf: () => this.removerDocPdf(i),
      tipoOptions: docTipoOptions.map(o => ({ ...o, selected: o.value===d.tipo })) }; });
    const videoPreview = this.embedDe(fcase.videoUrl);
    const fotoPreview = this.fotoSrc(fcase.fotoDados || fcase.fotoLink);
    const fotoFonte = fcase.fotoDados ? 'Foto enviada do seu computador · vai dentro do arquivo do case (' + Math.round(fcase.fotoDados.length * 0.75 / 1024) + ' KB)' : (fcase.fotoLink ? 'Foto pelo link do Drive · quem abrir precisa ter acesso ao arquivo' : '');
    const casePreview = (() => { try { return this.validarCase(fcase) ? null : this.montarCaseFinal(fcase); } catch (e) { return null; } })();

    // escopos
    const gruposEscopo = this.TAXONOMIA.gruposEscopo;
    // busca na tela Escopos: nome, descrição, etapas, entregáveis, o que estudar/saber, riscos, clientes e ferramentas
    const buscaEsc = this.normaliza(s.escopoBusca).trim();
    const nomeFerr = (fid) => (data.find(d => d.id === fid) || {}).nome || '';
    const hayEscopo = (e) => this.normaliza([e.nome, e.descricao, ...(e.etapas||[]).map(x=>x.nome), ...(e.entregaveis||[]).map(x=>x.nome), ...(e.estudar||[]).map(x=>x.nome),
      ...(e.saber||[]), ...(e.riscos||[]), ...(e.casesReferencia||[]).map(x=>x.nome),
      ...[...(e.etapas||[]), ...(e.entregaveis||[]), ...(e.estudar||[])].flatMap(x => (x.ferramentas||[]).map(nomeFerr))].join(' '));
    const termosEsc = this.termosDe(s.escopoBusca);
    const escoposVisiveis = this.ESCOPOS.filter(e => !buscaEsc || this.bateTermos(hayEscopo(e), termosEsc));
    const escoposPorGrupo = Object.keys(gruposEscopo).map(g => ({
      grupo:g, ancora:'grupo-' + this.slugDe(g), label:gruposEscopo[g].label||g, cor:gruposEscopo[g].cor, bg:gruposEscopo[g].bg,
      escopos:escoposVisiveis.filter(e=>e.grupo===g).map(decEscopo),
    })).filter(g => g.escopos.length);
    const escopoRaw = s.escopoId ? this.escopoPorId(s.escopoId) : null;
    const chipFerr = (fid) => { const d = data.find(x => x.id === fid); return d ? { id:d.id, nome:d.nome, open:()=>this.openContent(d.id), emConstrucao: d.status==='Em construção' } : null; };
    const escopoSel = escopoRaw ? (() => {
      const e = escopoRaw;
      const fichas = casesTodos.filter(c => c.escopoId === e.id || (e.antigosIds||[]).includes(c.escopoId));
      const fichaDe = (nome) => casesTodos.find(c => this.normaliza(c.cliente) === this.normaliza(nome));
      const feitos = new Set((s.saberFeitos||{})[e.id] || []);
      const idx = this.clientesPPGP();
      const cron = (e.fontes||[]).find(f => f.tipo === 'drive-sheet' && /^https:\/\//.test(f.url || ''));
      const comFerr = (x) => { const ferramentas = (x.ferramentas||[]).map(chipFerr).filter(Boolean); return { ...x, ferramentas, hasFerramentas: ferramentas.length>0, marcado: !!x.marcado }; };
      const casesRef = (e.casesReferencia||[]).filter(c => c.tipo !== 'cronograma').map(c => {
        const ficha = fichaDe(c.nome);
        const outros = ((idx[this.normaliza(c.nome)] || {}).escopos || []).filter(x => x.id !== e.id);
        return { nome:c.nome, iniciais:this.initials(c.nome), temFicha:!!ficha, semFicha:!ficha,
          abrir: () => { if (ficha) this.openCase(ficha.id); },
          cadastrar: () => this.openNovoCase({ cliente:c.nome, escopoId:e.id }),
          outros: outros.map(x => ({ nome:x.nome, open:()=>this.openEscopo(x.id) })), hasOutros: outros.length>0 };
      });
      const cronogramasRef = (e.casesReferencia||[]).filter(c => c.tipo === 'cronograma').map(c => c.nome);
      const saber = (e.saber||[]).map((q, i) => ({ texto:q, n:i+1, feito:feitos.has(i), pendente:!feitos.has(i), toggle:()=>this.toggleSaber(e.id, i),
        bg: feitos.has(i) ? '#F2FAF5' : '#fff', border: feitos.has(i) ? '#BFE3CD' : '#E7EEF1', cor: feitos.has(i) ? '#5E747B' : '#163B45', risco: feitos.has(i) ? 'line-through' : 'none' }));
      return { ...decEscopo(e),
        cases: fichas.map(decCase), hasCases: fichas.length > 0,
        estudar: (e.estudar||[]).map(comFerr), hasEstudar: (e.estudar||[]).length>0,
        entregaveis: (e.entregaveis||[]).map(comFerr), hasEntregaveis: (e.entregaveis||[]).length>0,
        saber, hasSaber: saber.length>0, nSaberFeitos: saber.filter(x=>x.feito).length, nSaber: saber.length, hasSaberFeitos: feitos.size>0,
        limparSaber: () => this.limparSaber(e.id),
        riscos: (e.riscos||[]), hasRiscos: (e.riscos||[]).length>0,
        casesRef, hasCasesRef: casesRef.length>0, nCasesComFicha: casesRef.filter(c=>c.temFicha).length,
        cronogramasRef, hasCronogramasRef: cronogramasRef.length>0, cronogramasRefTexto: cronogramasRef.join(', '),
        hasCronograma: !!cron, cronogramaUrl: cron ? cron.url : '', cronogramaNome: cron ? cron.nome : '',
        hasMarcados: [...(e.etapas||[]), ...(e.entregaveis||[]), ...(e.estudar||[])].some(x => x.marcado),
        etapasOrdemTxt: /^ciep:/.test((e.origem||{}).etapas || '') ? 'Na ordem do documento do CIEP (' + (((e.fontes||[]).find(f => f.tipo === 'md')||{}).nome || 'CIEP') + ').' : 'Na ordem do PPGP 2026.',
        abrirRoteiro: () => this.abrirRoteiro(e), baixarRoteiro: () => this.baixarRoteiro(e),
        cadastrarCase: () => this.openNovoCase({ cliente:'', escopoId:e.id }),
        irEstudar:()=>this.irPara('esc-estudar'), irReuniao:()=>this.irPara('esc-reuniao'), irEtapas:()=>this.irPara('esc-etapas'), irEntregaveis:()=>this.irPara('esc-entregaveis'), irCases:()=>this.irPara('esc-cases'),
      };
    })() : null;
    let frenteAnt = null;
    const escopoEtapas = escopoRaw ? (escopoRaw.etapas||[]).map((et,i,arr) => {
      const ferramentas = (et.ferramentas||[]).map(fid=>dec(data.find(d=>d.id===fid))).filter(Boolean);
      const novaFrente = !!et.frente && et.frente !== frenteAnt; if (et.frente) frenteAnt = et.frente;
      return { ...et, num:(et.ordem<10?'0':'')+et.ordem, ferramentas, hasFerramentas:ferramentas.length>0, semFerramentas:ferramentas.length===0,
        novaFrente, frenteLabel: et.frente || '', marcado: !!et.marcado,
        ultima:i===arr.length-1, linhaBg:i===arr.length-1?'transparent':'#DCE7EB' };
    }) : [];

    // biblioteca
    const filtered = this.computeFiltered().map(dec);
    // A busca da Biblioteca é a busca geral do Hangar: além das ferramentas, traz os cases (os que citam o
    // termo primeiro, depois os que usaram uma ferramenta cujo nome bate — o conteúdo das fichas é amplo
    // demais para isso) e o que bater em escopos, glossário, trilha, Como funciona, Auxílios e Recomendar.
    const termosBib = this.termosDe(s.query); const fraseBib = termosBib.join(' ');
    const temBusca = fraseBib.length >= 2;
    const casesBusca = !temBusca ? [] : (() => {
      const idsAchados = new Set(this.allData().filter(d => this.bateTermos(this.normaliza(d.nome), termosBib)).map(d => d.id));
      return this.allCases().map(c => {
        const texto = this.caseBate(c, termosBib);
        const usa = (c.ferramentas || []).filter(id => idsAchados.has(id)).map(id => (data.find(d => d.id === id) || {}).nome);
        const tr = texto ? this.trechoDe(this.textosCase(c).slice(1), termosBib) : null;
        return { c, texto, usa, tr, pontos: texto ? this.pontuar(c.cliente, this.normaliza(this.textosCase(c).join(' ')), termosBib, fraseBib) : 0 };
      })
        .filter(x => x.texto || x.usa.length)
        .sort((a, b) => (b.texto - a.texto) || (b.pontos - a.pontos) || String(b.c.atualizado || '').localeCompare(String(a.c.atualizado || '')))
        .map(x => ({ ...decCase(x.c), hasTrecho: !!x.tr, antes: x.tr ? x.tr.antes : '', achado: x.tr ? x.tr.achado : '', depois: x.tr ? x.tr.depois : '',
          hasUsa: !x.tr && x.usa.length > 0, usaTexto: x.usa.length ? 'Usou ' + x.usa.join(', ') : '' }));
    })();
    const LIMITE_GRUPO = 4;
    const buscaGrupos = !temBusca ? [] : this.buscaGeral(s.query).map(g => {
      const aberto = !!(s.buscaMais || {})[g.key];
      const resto = g.todos.length - LIMITE_GRUPO;
      return { key: g.key, label: g.label, count: g.todos.length, itens: aberto ? g.todos : g.todos.slice(0, LIMITE_GRUPO),
        temMais: resto > 0, verMaisLabel: aberto ? 'Mostrar menos' : 'Ver mais ' + resto,
        verMais: () => this.setState(st => ({ buscaMais: { ...(st.buscaMais || {}), [g.key]: !aberto } })) };
    });
    const nOutros = buscaGrupos.reduce((n, g) => n + g.count, 0);
    const nTotalBusca = filtered.length + casesBusca.length + nOutros;
    const filterGroups = this.buildFilterGroups();
    const cardStyles = ['detalhado','compacto','visual'].map(k => ({
      label: k==='detalhado'?'Detalhado':k==='compacto'?'Lista':'Visual',
      set: ()=>this.setState({cardStyle:k}),
      bg: s.cardStyle===k?'#fff':'transparent',
      color: s.cardStyle===k?'#163B45':'#7C9097',
      shadow: s.cardStyle===k?'0 1px 3px rgba(22,59,69,0.12)':'none'
    }));
    const activeChips = [];
    const rotulo = (g,v) => g==='escopo' ? ((this.ESCOPOS.find(e=>e.id===v)||{}).nome||v) : v;
    Object.keys(s.filters).forEach(g => s.filters[g].forEach(v => activeChips.push({ value:v, label:rotulo(g,v), remove:()=>this.toggleFilter(g,v) })));

    // conteudo
    const selRaw = data.find(d=>d.id===s.selId);
    // Anexos apontam para o Drive: o bundle não carrega arquivo nenhum, só o link.
    const decAnexo = (a) => {
      const st = this.ANEXO_STYLE[a.tipo] || this.ANEXO_STYLE['Material complementar'] || { bg:'#EFF4F5', color:'#5E747B' };
      const url = typeof a.url === 'string' && /^https:\/\//.test(a.url) ? a.url : '';
      // Formulário do Google e site (ex.: dashboard feito pela Produtiva) não são arquivo do Drive: selo e botão próprios.
      const google = /^https:\/\/(drive|docs)\.google\.com\//.test(url), form = /^https:\/\/docs\.google\.com\/forms\//.test(url);
      const site = !!url && !google && !/\.pdf($|[?#])/i.test(url);
      return { ...a, bg:st.bg, color:st.color, ext: form ? 'FORM' : site ? 'WEB' : this.extOf(a), dataFmt:this.fmtData(a.data), hasUrl:!!url, semUrl:!url, href:url,
        btnLabel: !url ? 'Arquivo não localizado' : form ? 'Abrir formulário' : google ? 'Abrir no Drive' : site ? 'Abrir site' : 'Abrir link' };
    };
    const revisaoTexto = (it) => {
      const r = it && it.revisao;
      if (!r) return 'Conteúdo herdado do MVP · sem revisão';
      if (r.status==='aprovado') return 'Aprovado por '+(r.revisor||'').split('@')[0]+' · '+this.fmtData(r.data)+(r.proximaRevisao ? ' · revisar até '+this.fmtData(r.proximaRevisao) : '');
      return 'Rascunho · aguardando revisão';
    };
    const sel = selRaw ? { ...dec(selRaw), respInitials:this.initials(this.respNome(selRaw.responsavel)), anexos:(selRaw.anexos||[]).map(decAnexo), revisaoTexto:revisaoTexto(selRaw),
      pendencias:selRaw.pendencias||[], hasPendencias:!!(selRaw.pendencias&&selRaw.pendencias.length), pendenciasTitulo: selRaw.status==='Em construção' ? 'Em construção — o que falta' : 'Pontos para revisão',
      hasCanvas: this.state.modelos.some(m => m.toolId === selRaw.id && m.layout === 'canvas' && (m.blocos||[]).length > 0),
      abrirMaterial: () => this.abrirMaterial(selRaw), baixarMaterial: () => this.baixarMaterial(selRaw), cases: casesTodos.filter(c => (c.ferramentas||[]).includes(selRaw.id)).map(decCase), hasCases: casesTodos.some(c => (c.ferramentas||[]).includes(selRaw.id)) } : null;
    const blocks = selRaw ? this.buildBlocks(selRaw) : [];

    // anexos modal
    const anexFor = data.find(d=>d.id===s.anexosId);
    const anexosList = anexFor ? (anexFor.anexos||[]).map(decAnexo) : [];

    // cadastro
    const setF = (k)=>(e)=>this.setState(st=>({form:{...st.form,[k]:e.target.value}}));
    const tipoOptions = this.vivos(this.TAXONOMIA.tipos).map(v=>({ value:v }));
    const categoriaOptions = this.vivos(this.TAXONOMIA.categorias).map(v=>({ value:v }));
    const complexOptions = Object.keys(this.COMPLEX_STYLE).map(c=>{
      const active = s.form.complexidade===c; const cs=this.COMPLEX_STYLE[c];
      return { label:c, set:()=>this.setState(st=>({form:{...st.form,complexidade:c}})), border: active?cs.color:'#DCE7EB', bg: active?cs.bg:'#fff', color: active?cs.color:'#7C9097' };
    });

    // recomendar
    const problemas = this.PROBLEMAS.map(p=>{
      const active = s.recoKey===p.key;
      return { label:p.label, pick:()=>this.setState({recoKey:p.key}), border: active?'#3DAFC7':'#E2EBEE', bg: active?'#EAF6F9':'#fff', color: active?'#1E7C92':'#3C545B' };
    });
    const recoDef = this.PROBLEMAS.find(p=>p.key===s.recoKey);
    const recoResults = recoDef ? recoDef.ids.map(id=>dec(data.find(d=>d.id===id))).filter(Boolean) : [];
    const recoEscopos = recoDef ? (recoDef.escopoIds||[]).map(id => this.escopoPorId(id)).filter(Boolean).map(e => ({ nome:e.nome, open:()=>this.openEscopo(e.id) })) : [];

    // documentação
    const doc = s.doc || this.defaultDoc();
    const GROUP_COLOR = this.TAXONOMIA.gruposDoc;
    const docIsModelo = false;
    const docEyebrow = 'METODOLOGIA';
    const updField = (k)=>(e)=>this.updateDoc({[k]:e.target.value});
    const secoesEdit = doc.secoes.map((sec,i)=>({
      ...sec, idx:i, num:(i+1<10?'0':'')+(i+1), perguntasText:(sec.perguntas||[]).join('\n'),
      setGrupo:(e)=>this.updateSecao(i,{grupo:e.target.value}),
      setTitulo:(e)=>this.updateSecao(i,{titulo:e.target.value}),
      setDescricao:(e)=>this.updateSecao(i,{descricao:e.target.value}),
      setPerguntas:(e)=>this.updateSecao(i,{perguntas:e.target.value.split('\n').map(x=>x.trim()).filter(Boolean)}),
      remove:()=>this.removeSecao(i)
    }));
    let prevG=null;
    const secoesPrev = doc.secoes.map((sec,i)=>{
      const showGroup = sec.grupo!==prevG; prevG=sec.grupo;
      return { ...sec, num:(i+1<10?'0':'')+(i+1), showGroup, grupoColor:GROUP_COLOR[sec.grupo]||'#1E7C92', descParas:(sec.descricao||'').split('\n').filter(Boolean), perguntas:sec.perguntas||[] };
    });
    const introParas = (doc.intro||'').split('\n').filter(Boolean);
    const blocosEdit = doc.blocos.map((b,i)=>({
      ...b, idx:i, itensText:(b.itens||[]).join('\n'), isWide:b.w==='wide', isNormal:b.w!=='wide',
      setTitulo:(e)=>this.updateBloco(i,{titulo:e.target.value}),
      setItens:(e)=>this.updateBloco(i,{itens:e.target.value.split('\n').map(x=>x.trim()).filter(Boolean)}),
      setNormal:()=>this.updateBloco(i,{w:'normal'}), setWide:()=>this.updateBloco(i,{w:'wide'}),
      remove:()=>this.removeBloco(i)
    }));
    const blocosPrev = doc.blocos.map((b)=>({ ...b, span:b.w==='wide'?'span 2':'span 1', itens:b.itens||[] }));

    // cadastro — modelos-padrão registrados
    const tabBtn = (mode)=>({ bg: s.cadMode===mode?'#fff':'transparent', color: s.cadMode===mode?'#163B45':'#7C9097', shadow: s.cadMode===mode?'0 1px 3px rgba(22,59,69,0.12)':'none' });
    const modelosList = s.modelos.map(m=>{
      const tool = m.toolId ? this.allData().find(d=>d.id===m.toolId) : null;
      return {
        ...m, isCanvas:m.layout==='canvas', isGrid:m.layout!=='canvas', blocoCount:m.blocos.length,
        layoutLabel: m.layout==='canvas' ? 'Canvas / quadro' : 'Blocos em grade',
        vinculo: tool ? ('Usado por '+tool.nome) : 'Modelo avulso',
        chips: m.blocos.map(b=>b.titulo),
        remove:()=>this.removeModelo(m.id)
      };
    });

    // apply (criar com IA na página da ferramenta) — layout do resultado
    const ar = s.applyResult;
    const applyIsCanvas = !!(ar && ar.layout==='canvas');
    const applyCanvasCells = applyIsCanvas ? ar.blocos.map(b=>({ titulo:b.titulo, itens:b.itens||[], gc:b.gc||'auto', gr:b.gr||'auto' })) : [];

    return {
      // routing
      isHome: s.screen==='home', isBiblioteca: s.screen==='biblioteca', isConteudo: s.screen==='conteudo',
      isCadastro: s.screen==='cadastro', isRecomendar: s.screen==='recomendar', isEscopos: s.screen==='escopos',
      isCases: s.screen==='cases', isCase: s.screen==='case', isNovoCase: s.screen==='novo-case',
      goCases:()=>this.nav('cases'), goNovoCase:()=>this.openNovoCase(),
      // ritual trimestral: painel do CIEP
      ...this.revisoesVals(),
      // trilha do primeiro projeto + glossário
      isComece: s.screen==='comece', goComece:()=>this.nav('comece'), ...this.trilhaVals(s, data, dec),
      isTreinamentos: s.screen==='treinamentos', ...this.treinoVals(s),
      isQuestoes: s.screen==='questoes', ...this.questoesVals(s),
      isEdital: s.screen==='edital', ...this.editalVals(s),
      subnavItens, temSubnav: subnavItens.length > 0,
      isProdutiva: s.screen==='produtiva', isAuxilios: s.screen==='auxilios', ...this.produtivaVals(),
      isMonitoramento: s.screen==='monitoramento', ...this.monitoramentoVals(s),
      goMonitoramento: () => this.abrirMonitoramento(), monBotaoFundo: s.screen==='monitoramento' ? '#EAF6F9' : '#fff', monBotaoBorda: s.screen==='monitoramento' ? '#9FD7E2' : '#DCE7EB',
      // filtros no celular (biblioteca e cases) e iniciais de quem usa
      filtrosClass: s.filtrosAbertos ? 'hg-open' : '', filtrosLabel: s.filtrosAbertos ? 'Ocultar filtros' : 'Filtros', toggleFiltros:()=>this.setState(st=>({ filtrosAbertos: !st.filtrosAbertos })),
      hasEu: !!(s.eu && s.eu.nome), euNome: (s.eu && s.eu.nome) || '', euIniciais: s.eu && s.eu.nome ? this.initials(s.eu.nome) : '',
      // banco de cases
      casesList, casesCount: casesList.length, semCases: casesTodos.length===0, semResultadoCases: casesTodos.length>0 && casesList.length===0,
      caseFilterGroups, caseActiveChips, hasCaseFilters: caseActiveChips.length>0, clearCaseFilters:()=>this.setState({ caseFilters:{ escopo:[], segmento:[], ano:[], ferramenta:[] } }),
      caseQuery: s.caseQuery, onCaseQuery:(e)=>this.setState({ caseQuery:e.target.value }),
      caseSel, hasCaseSel: !!caseSel, ...this.videoFormVals(s, caseSel), casesRecentes, hasCasesRecentes: casesRecentes.length>0,
      confirmAberto: !!s.confirm, confirmTitulo: s.confirm ? s.confirm.titulo : '', confirmTexto: s.confirm ? s.confirm.texto : '',
      confirmDestaque: s.confirm ? (s.confirm.destaque || '') : '', confirmTextoFim: s.confirm ? (s.confirm.textoFim || '') : '', confirmLabel: s.confirm ? s.confirm.label : 'Remover',
      confirmRemover:()=>this.confirmar(), cancelarRemover:()=>this.cancelarConfirmacao(),
      // formulário de case
      formCase: fcase, fc, escopoOptions, porteOptions, docTipoOptions, ferrChips, caseFiltroFerr: s.caseFiltroFerr, onCaseFiltroFerr:(e)=>this.setState({ caseFiltroFerr:e.target.value }),
      nFerrEscolhidas: fcase.ferramentas.length, docsRows, addDoc:()=>this.setState(st=>({ formCase:{ ...st.formCase, documentos: st.formCase.documentos.concat([{ nome:'', tipo:docTipoOptions[0]?docTipoOptions[0].value:'Outro', url:'' }]) } })),
      videoPreview, hasVideoPreview: !!videoPreview && !s.embedBloqueado, caseErro: s.caseErro, hasCaseErro: !!s.caseErro,
      fotoPreview, hasFotoPreview: !!fotoPreview, semFotoPreview: !fotoPreview, fotoFonte,
      onCapaArquivo:(e)=>this.onCapaArquivo(e), onFotoArquivo:(e)=>this.onFotoArquivo(e), onFotoDrop:(e)=>this.onFotoDrop(e), onFotoDragOver:(e)=>this.onFotoDragOver(e), abrirSeletorFoto:()=>this.abrirSeletorFoto(), removerFoto:()=>this.removerFoto(),
      publishCase:()=>this.publishCase(), baixarCaseForm:()=>{ const erro=this.validarCase(fcase); if (erro) { this.setState({caseErro:erro}); return; } this.baixarJson(this.montarCaseFinal(fcase)); }, copiarCaseForm:()=>{ const erro=this.validarCase(fcase); if (erro) { this.setState({caseErro:erro}); return; } this.copiarJson(this.montarCaseFinal(fcase)); },
      editandoCase: !!s.caseEditandoId, naoEditandoCase: !s.caseEditandoId, cancelarEdicaoCase: () => this.cancelarEdicaoCase(),
      formCaseTitulo: s.caseEditandoId ? 'Editar case' + (fcase.cliente.trim() ? ': ' + fcase.cliente.trim() : '') : 'Cadastrar case de projeto',
      publishCaseLabel: s.caseEditandoId ? 'Salvar alterações' : 'Publicar no meu Hangar',
      // <input type="month"> não mostra "2026-03-19": exibe o mês, e o dia original fica guardado se o campo não for mexido
      formInicioMes: (fcase.inicio || '').slice(0, 7), formFimMes: (fcase.fim || '').slice(0, 7),
      limparCase:()=>{
        const vazio = this.formCaseVazio(); const f = s.formCase;
        const temAlgo = this.formCaseTemAlgo(f);
        if (!temAlgo) { this.setState({ formCase:vazio, caseErro:'' }); return; }
        this.pedirConfirmacao({ titulo:'Limpar o formulário?', texto:'Tudo o que você preencheu neste case vai ser perdido.', label:'Limpar', ok:() => this.setState({ formCase:this.formCaseVazio(), caseErro:'' }) });
      },
      goHome:()=>this.nav('home'), goBiblioteca:()=>this.nav('biblioteca'), goRecomendar:()=>this.nav('recomendar'), goEscopos:()=>this.nav('escopos'),
      // escopos
      escoposPorGrupo, hasEscopoSel: !!escopoSel, noEscopoSel: !escopoSel, escopoSel, escopoEtapas,
      escoposCount: this.ESCOPOS.length, semEscopos: this.ESCOPOS.length===0,
      escopoBusca: s.escopoBusca, onEscopoBusca:(e)=>this.setState({ escopoBusca:e.target.value }), limparEscopoBusca:()=>this.setState({ escopoBusca:'' }),
      hasEscopoBusca: !!buscaEsc, escoposAchados: escoposVisiveis.length, semEscopoAchado: !!buscaEsc && escoposVisiveis.length===0,
      navItems,
      // search
      query: s.query,
      onSearchInput:(e)=>this.setState({ query:e.target.value, buscaMais:{} }),
      onBibSearchKey:(e)=>{ if(e.key==='Escape') this.setState({ query:'', buscaMais:{} }); },
      abrirBusca:()=>{ this.nav('biblioteca'); setTimeout(() => { const el = typeof document!=='undefined' && document.getElementById('hg-busca'); if (el) el.focus(); }, 60); },
      onSearchKey:(e)=>{ if(e.key==='Enter') this.nav('biblioteca'); },
      runSearch:()=>this.nav('biblioteca'),
      quickChips,
      // home
      porEscopo, hasPorEscopo: porEscopo.length>0, recomendados, hasRecomendados: recomendados.length>0, semRecomendados: recomendados.length===0,
      atalhos: [
        { label:'Qual ferramenta usar?', hint:'Escolha o problema e veja as sugestões', go:()=>this.nav('recomendar') },
        { label:'Registrar um case', hint:'Projeto finalizado vira referência', go:()=>this.openNovoCase() },
        { label:'Ver os escopos', hint:'O que estudar, perguntar e entregar em cada um dos ' + this.ESCOPOS.length, go:()=>this.nav('escopos') },
      ],
      // biblioteca
      filtered, filterGroups, cardStyles,
      resultCount: filtered.length, noResults: nTotalBusca===0,
      resultLabel: temBusca ? (filtered.length===1 ? 'ferramenta' : 'ferramentas') : 'conteúdos',
      hasResumoBusca: temBusca && (casesBusca.length + nOutros) > 0, resumoBusca: temBusca ? nTotalBusca + ' resultado' + (nTotalBusca===1 ? '' : 's') + ' no Hangar para “' + s.query.trim() + '”' : '',
      buscaGrupos, hasBuscaGrupos: buscaGrupos.length>0,
      hasQuery: !!s.query.trim(), limparBusca: () => this.setState({ query:'', buscaMais:{} }),
      casesBusca, hasCasesBusca: casesBusca.length>0, casesBuscaCount: casesBusca.length, casesBuscaLabel: casesBusca.length===1 ? 'case relacionado' : 'cases relacionados',
      isDetalhado: s.cardStyle==='detalhado', isCompacto: s.cardStyle==='compacto', isVisual: s.cardStyle==='visual',
      hasActiveFilters: activeChips.length>0, activeChips, clearFilters:()=>this.setState({filters:{tipo:[],area:[],escopo:[],complexidade:[],status:[],freq:[],responsavel:[]}}),
      // conteudo
      sel, blocks,
      openSelAnexos:()=>this.setState({anexosId:s.selId}),
      notRated: s.rating===null, rated: s.rating!==null,
      rateUp:()=>this.setState({rating:'up'}), rateDown:()=>this.setState({rating:'down'}),
      ratedUp: s.rating==='up', ratedDown: s.rating==='down',
      rateUpBorder: s.rating==='up' ? '#9CD3B4' : '#DCE7EB', rateUpBg: s.rating==='up' ? '#F2FAF5' : '#fff',
      rateDownBorder: s.rating==='down' ? '#E6AFB5' : '#DCE7EB', rateDownBg: s.rating==='down' ? '#FCF3F4' : '#fff',
      feedback: s.feedback, onFeedbackInput:(e)=>this.setState({feedback:e.target.value}),
      // aplicar com IA (preencher ferramenta)
      applyToolName: sel ? sel.nome : '',
      applyInputVal: s.applyInput, setApplyInput:(e)=>this.setState({applyInput:e.target.value}),
      applyLoading: s.applyLoading, applyNotLoading: !s.applyLoading,
      applyError: s.applyError, hasApplyError: !!s.applyError,
      generateApply:()=>this.generateApply(),
      applyOpen: s.applyOpen, closeApply:()=>this.setState({applyOpen:false}),
      regenApply:()=>{ this.setState({applyOpen:false}); this.generateApply(); },
      applyResultTitle: s.applyResult ? s.applyResult.titulo : '',
      applyResultBlocos: s.applyResult ? s.applyResult.blocos : [],
      applyIsCanvas, applyIsList: !applyIsCanvas, applyCanvasCells,
      applyModeloNome: ar ? (ar.modeloNome||'') : '', applyModeloFonte: ar ? (ar.modeloFonte||'') : '', hasApplyModelo: !!(ar && ar.modeloNome),
      exportApply:()=>this.baixarAplicacao(),
      podeEnviarFeedback: s.rating!==null || !!s.feedback.trim(), feedbackEnviado: !!s.feedbackEnviado, feedbackNaoEnviado: !s.feedbackEnviado,
      feedbackPara: sel ? (sel.respEmail ? sel.respNome : 'o CIEP') : '',
      enviarFeedback:()=>this.enviarFeedback(),
      // anexos
      anexosOpen: !!anexFor, anexosTitle: anexFor?anexFor.nome:'', anexosList,
      closeAnexos:()=>this.setState({anexosId:null}), stop:(e)=>e.stopPropagation(),
      // cadastro
      form: s.form, complexOptions, tipoOptions, categoriaOptions,
      formNome:setF('nome'), formTipo:setF('tipo'), formCategoria:setF('categoria'), formDescricao:setF('descricao'),
      formObjetivo:setF('objetivo'), formProblema:setF('problema'), formTempo:setF('tempo'), formResp:setF('responsavel'),
      publish:()=>this.publish(),
      // recomendar
      problemas, hasReco: !!recoDef, recoLabel: recoDef?recoDef.label:'', recoResults, recoEscopos, hasRecoEscopos: recoEscopos.length>0,
      // documentação — IA
      aiDocInputVal: s.aiDocInput, setAiDocInput:(e)=>this.setState({aiDocInput:e.target.value}),
      aiLoading: s.aiLoading, aiNotLoading: !s.aiLoading, aiError: s.aiError, hasAiError: !!s.aiError,
      generateDoc:()=>this.generateDoc(),
      aiBtnLabel: 'Gerar documentação automática',
      // cadastro — abas
      isCadIA: s.cadMode==='ia', isCadManual: s.cadMode==='manual', isCadModelo: s.cadMode==='modelo',
      setCadIA:()=>this.setState({cadMode:'ia'}), setCadManual:()=>this.setState({cadMode:'manual'}), setCadModelo:()=>this.setState({cadMode:'modelo'}),
      cadIaBg: tabBtn('ia').bg, cadIaColor: tabBtn('ia').color, cadIaShadow: tabBtn('ia').shadow,
      cadManBg: tabBtn('manual').bg, cadManColor: tabBtn('manual').color, cadManShadow: tabBtn('manual').shadow,
      cadModeloBg: tabBtn('modelo').bg, cadModeloColor: tabBtn('modelo').color, cadModeloShadow: tabBtn('modelo').shadow,
      aiToolInputVal: s.aiToolInput, setAiToolInput:(e)=>this.setState({aiToolInput:e.target.value}),
      aiToolNomeVal: s.aiToolNome, setAiToolNome:(e)=>this.setState({aiToolNome:e.target.value}),
      aiToolLoading: s.aiToolLoading, aiToolNotLoading: !s.aiToolLoading, aiToolError: s.aiToolError, hasAiToolError: !!s.aiToolError,
      generateTool:()=>this.generateTool(),
      // cadastro — modelo-padrão de ferramenta
      modelosList,
      modeloNomeVal: s.modeloNome, setModeloNome:(e)=>this.setState({modeloNome:e.target.value}),
      modeloFile: s.modeloFile, hasModeloFile: !!s.modeloFile, noModeloFile: !s.modeloFile, modeloFileName: s.modeloFile?s.modeloFile.name:'',
      onModeloFile:(e)=>this.onModeloFile(e), clearModeloFile:()=>this.clearModeloFile(),
      modeloLoading: s.modeloLoading, modeloNotLoading: !s.modeloLoading, modeloError: s.modeloError, hasModeloError: !!s.modeloError,
      readModelo:()=>this.readModelo(),
      // documentação
      isDocs: s.screen==='docs',
      docNomeVal: doc.nome, docSiglaVal: doc.sigla, docSubtituloVal: doc.subtitulo, docCategoriaVal: doc.categoria, docIntroVal: doc.intro,
      docIsModelo, docIsSectioned: true, docEyebrow, docDate:'Junho de 2026',
      docNome:updField('nome'), docSigla:updField('sigla'), docSubtitulo:updField('subtitulo'), docIntro:updField('intro'), docCategoria:updField('categoria'),
      secoesEdit, secoesPrev, introParas, addSecao:()=>this.addSecao(),
      docCount: doc.secoes.length,
      exportPdf:()=>this.exportDoc(), saveDoc:()=>this.saveDocLibrary(), salvarRascunhoForm:()=>this.salvarRascunhoForm(),
      // toast
      toastOpen: !!s.toast, toastMsg: s.toast ? s.toast.msg : '', toastOk: !!s.toast && s.toast.tipo !== 'erro', toastErro: !!s.toast && s.toast.tipo === 'erro',
    };
  }
}
