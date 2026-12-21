/* Conta Google e dados.
   Os dados ficam no aparelho e na pasta escondida do app no Google Drive de quem entrou.
   Cada registro leva a hora da última mudança (t); ao juntar aparelhos, vale o mais novo. */
window.NUVEM = (() => {
  const ARQ = 'gestao-seminario.json', ESCOPOS = 'openid email profile https://www.googleapis.com/auth/drive.appdata';
  const API = 'https://www.googleapis.com/drive/v3/files', ENV = 'https://www.googleapis.com/upload/drive/v3/files';
  const K = { tok: 'seminario.token', conta: 'seminario.conta', est: 'seminario.estado' }, chave = s => 'seminario.dados.' + s;
  const ler = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const gravar = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const tira = k => { try { localStorage.removeItem(k); } catch { /* sem armazenamento */ } };
  const erro = code => Object.assign(new Error(code), { code });
  const cliente = () => window.SEMINARIO_CONFIG?.clienteGoogle || '';
  let conta = null, base = { docs: {}, sinc: null, pend: false }, ouv = [], st = '', rodando = false, denovo = false, tempo, avisaSt = () => {};
  const demo = () => conta?.sub === 'demo';
  const token = () => { const t = ler(K.tok); return t?.t && t.exp > Date.now() + 60000 ? t.t : null; };
  const situ = s => { st = s; avisaSt(); };

  /* ---------- entrada ---------- */
  function entrar(silencioso) {
    if (!cliente()) return;
    const s = [...crypto.getRandomValues(new Uint32Array(4))].join('-');
    gravar(K.est, { s, silencioso: !!silencioso, v: location.hash });
    const p = new URLSearchParams({ client_id: cliente(), redirect_uri: location.origin + location.pathname.replace(/index\.html$/, ''), response_type: 'token', scope: ESCOPOS, state: s });
    if (silencioso) p.set('prompt', 'none'); else if (!conta) p.set('prompt', 'select_account');
    if (conta?.email && !demo()) p.set('login_hint', conta.email);
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + p);
  }
  function retorno() {
    if (!/(access_token|error)=/.test(location.hash)) return null;
    const p = new URLSearchParams(location.hash.slice(1)), e = ler(K.est); tira(K.est);
    history.replaceState(null, '', location.pathname + (e?.v && !/=/.test(e.v) ? e.v : ''));
    if (!e || p.get('state') !== e.s) return null;
    if (p.get('access_token')) {
      if (!(p.get('scope') || '').includes('drive.appdata')) return { erro: 'Para guardar os dados, marque a permissão da pasta do app no Google Drive. Entre de novo e marque essa opção.' };
      gravar(K.tok, { t: p.get('access_token'), exp: Date.now() + Number(p.get('expires_in') || 3600) * 1000 }); return { ok: true };
    }
    if (e.silencioso) return { precisa: true };
    return { erro: p.get('error') === 'access_denied' ? 'A entrada foi cancelada na tela do Google.' : 'Não foi possível entrar com a conta Google. Tente de novo.' };
  }
  async function google(url, o = {}) {
    const t = token(); if (!t) throw erro('entrar');
    let r; try { r = await fetch(url, { ...o, headers: { Authorization: 'Bearer ' + t, ...(o.headers || {}) } }); } catch { throw erro('sem-internet'); }
    if (r.status === 401) { tira(K.tok); throw erro('entrar'); }
    if (!r.ok) throw erro('drive-' + r.status); return r;
  }

  /* ---------- dados ---------- */
  const guarda = () => gravar(chave(conta.sub), base);
  let marcado = false;
  const avisa = () => { if (marcado) return; marcado = true; setTimeout(() => { marcado = false; ouv.forEach(f => f()); }, 0); };
  function junta(outro) { let mudou = false, falta = false; const a = base.docs, b = outro?.docs || {}; for (const k in b) if (!a[k] || b[k].t > a[k].t) { a[k] = b[k]; mudou = true; } for (const k in a) if (!b[k] || a[k].t > b[k].t) falta = true; return { mudou, falta }; }
  function muda(path, d) {
    const antes = base.docs[path], t = Math.max(Date.now(), (antes?.t || 0) + 1);
    base.docs[path] = d ? { d: JSON.parse(JSON.stringify(d)), t } : { x: 1, t }; const p = base.pend; base.pend = !demo();
    try { guarda(); } catch { antes ? base.docs[path] = antes : delete base.docs[path]; base.pend = p; throw erro('quota_exceeded'); }
    avisa(); if (!demo()) { clearTimeout(tempo); tempo = setTimeout(sincroniza, 900); situ(token() ? 'enviando' : 'entrar'); }
  }
  async function sincroniza() {
    if (demo() || !conta) return; if (rodando) { denovo = true; return; }
    if (!token()) return situ('entrar'); rodando = true; situ('enviando');
    try {
      const q = new URLSearchParams({ spaces: 'appDataFolder', q: `name = '${ARQ}' and trashed = false`, fields: 'files(id)', orderBy: 'createdTime' });
      const fs = (await (await google(`${API}?${q}`)).json()).files || []; let mudou = false, remoto = { docs: {} };
      for (const f of fs) { const j = await (await google(`${API}/${encodeURIComponent(f.id)}?alt=media`)).json(); if (j?.formato !== 'seminario-1') throw erro('formato'); mudou = junta(j).mudou || mudou; for (const k in j.docs) if (!remoto.docs[k] || j.docs[k].t > remoto.docs[k].t) remoto.docs[k] = j.docs[k]; }
      const { falta } = junta(remoto);
      if (falta || fs.length > 1) {
        base.pend = false; const corpo = JSON.stringify({ formato: 'seminario-1', docs: base.docs });
        try { if (fs[0]) await google(`${ENV}/${encodeURIComponent(fs[0].id)}?uploadType=media`, { method: 'PATCH', body: corpo, headers: { 'Content-Type': 'application/json' } }); else await cria({ name: ARQ, mimeType: 'application/json' }, new Blob([corpo], { type: 'application/json' })); } catch (e) { base.pend = true; throw e; }
        for (const f of fs.slice(1)) await google(`${API}/${encodeURIComponent(f.id)}`, { method: 'DELETE' });
      } else base.pend = false;
      const primeira = !base.sinc; base.sinc = Date.now(); guarda(); if (mudou || primeira) avisa(); situ('ok');
    } catch (e) { console.error(e); try { guarda(); } catch { /* cheio */ } situ(e.code === 'entrar' ? 'entrar' : e.code === 'sem-internet' ? 'sem-internet' : 'falha'); }
    rodando = false; if (denovo) { denovo = false; sincroniza(); }
  }
  async function cria(meta, blob) {
    const lim = 'sem' + crypto.randomUUID(), c = new Blob([`--${lim}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ ...meta, parents: ['appDataFolder'] })}\r\n--${lim}\r\nContent-Type: ${blob.type || 'application/octet-stream'}\r\n\r\n`, blob, `\r\n--${lim}--`]);
    return (await google(`${ENV}?uploadType=multipart&fields=id`, { method: 'POST', body: c, headers: { 'Content-Type': `multipart/related; boundary=${lim}` } })).json();
  }
  async function reduz(f) { if (!f.type.startsWith('image/')) return f; try { const b = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = b.width * k; c.height = b.height * k; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height); return await new Promise(r => c.toBlob(r, 'image/jpeg', .82)) || f; } catch { return f; } }

  const doc = path => ({ id: path.split('/').pop(), path, set: async d => muda(path, d), delete: async () => muda(path, null) });
  const db = { doc, collection: c => ({ doc: id => doc(`${c}/${id || crypto.randomUUID().slice(0, 13)}`), onSnapshot(f) { const v = () => f({ docs: Object.keys(base.docs).filter(k => k.startsWith(c + '/') && !base.docs[k].x).map(k => ({ id: k.slice(c.length + 1), data: () => base.docs[k].d })), metadata: { fromCache: !demo() && !base.sinc } }); ouv.push(v); v(); } }) };
  function baixa(nome, data) {
    const b = data instanceof Blob ? data : new Blob([data]), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  function abre(c) { conta = c; gravar(K.conta, c); base = ler(chave(c.sub)) || { docs: {}, sinc: null, pend: false }; }
  async function inicia() {
    const r = retorno(); conta = ler(K.conta);
    addEventListener('storage', e => { if (conta && e.key === chave(conta.sub) && e.newValue) { try { if (junta(JSON.parse(e.newValue)).mudou) avisa(); } catch { /* ignora */ } } });
    addEventListener('online', sincroniza); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && conta && token()) sincroniza(); });
    if (r?.ok) {
      let p; try { p = await (await google('https://openidconnect.googleapis.com/v1/userinfo')).json(); } catch { return { entrar: true, msg: 'Entrou, mas a internet falhou antes de abrir os dados. Tente de novo.' }; }
      abre({ sub: p.sub, email: p.email || '', nome: p.name || p.email || '' });
    } else if (r?.erro && !conta) return { entrar: true, msg: r.erro };
    if (!conta) return { entrar: true };
    if (!r?.ok) { abre(conta); if (!demo() && !token() && !r && navigator.onLine !== false && cliente()) { entrar(true); return { espera: true }; } }
    sincroniza(); return { ok: true, msg: r?.erro };
  }
  return { inicia, entrar: () => entrar(false), sincroniza, db, baixa,
    demo() { abre({ sub: 'demo', email: '', nome: 'Demonstração' }); }, ehDemo: demo, conta: () => conta, temCliente: () => !!cliente(),
    estado: () => ({ st: demo() ? 'demo' : st, pend: base.pend, sinc: base.sinc }), aoMudar: f => { avisaSt = f; },
    sair() { tira(chave(conta.sub)); tira(K.conta); tira(K.tok); location.replace(location.pathname); },
    anexa: async f => { if (f.size > 15e6) throw erro('grande'); const b = await reduz(f); return (await cria({ name: 'atestado-' + Date.now(), mimeType: b.type || f.type }, b)).id; },
    anexo: async id => (await google(`${API}/${encodeURIComponent(id)}?alt=media`)).blob() };
})();
