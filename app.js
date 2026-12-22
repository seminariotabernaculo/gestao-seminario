/* Gestão do seminário. Telas e regras; os dados passam por nuvem.js.
   Coleções: alunos, professores, disciplinas, aulas, notas (1 por disciplina), mens (AAAA-MM_aluno), config/geral */
{
const $ = (s, r = document) => r.querySelector(s);
const COL = ['alunos', 'professores', 'disciplinas', 'aulas', 'notas', 'mens', 'config'];
const D = Object.fromEntries(COL.map(c => [c, {}]));
const chegou = {}, conf = {};
const N = window.NUVEM; let db, uid;
let S = { v: 'inicio', id: null, disc: null, mes: null, turma: '', sit: '', busca: '', aula: null, notas: null, modal: null };

/* ---------- utilidades ---------- */
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cru = s => ({ __h: s });
const val = v => v == null || v === false ? '' : Array.isArray(v) ? v.map(val).join('') : v.__h != null ? v.__h : esc(v);
const h = (t, ...v) => cru(t.reduce((a, s, i) => a + s + (i < v.length ? val(v[i]) : ''), ''));
const pinta = (el, x) => { el.innerHTML = val(x); };
const p2 = n => String(n).padStart(2, '0');
const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
const dia = s => { const [a, m, d] = String(s || '').split('-').map(Number); return a ? new Date(a, m - 1, d || 1) : null; };
const dbr = s => s ? String(s).split('-').reverse().join('/') : '–';
const dlongo = s => dia(s)?.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }) || '';
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : '';
const mesNome = m => cap(dia(m + '-01').toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }));
const rs = n => Number(n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const nt = n => n == null ? '–' : n.toFixed(1).replace('.', ',');
const lista = c => Object.entries(D[c]).map(([id, d]) => ({ ...d, id }));
const porNome = (a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR');
const ini = n => { const w = String(n || '?').trim().split(/\s+/); return (w[0][0] + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase(); };
const DIAS = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
const semAtual = () => { const d = new Date(); return `${d.getFullYear()}.${d.getMonth() < 6 ? 1 : 2}`; };
const cfg = () => ({ responsavel: '', media: 7, presenca: 75, semestre: semAtual(), valor: 0, venc: 10, abona: true, backupEm: '', ...(D.config.geral || {}) });
let tAviso; const aviso = (t, ms = 4000) => { $('#aviso').textContent = t; clearTimeout(tAviso); tAviso = setTimeout(() => { $('#aviso').textContent = ''; }, ms); };
const I = { home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', check: 'M5 4h14v17H5zM9 2.5h6v3H9zM8.5 13l2.5 2.5 4.5-5', pen: 'M4 20l1-4L16.5 4.5l3 3L8 19zM13 20h7', ppl: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14a6.5 6.5 0 0 1 3.5 6', book: 'M12 6c-2-1.6-5-2-9-2v14c4 0 7 .4 9 2 2-1.6 5-2 9-2V4c-4 0-7 .4-9 2zM12 6v14', cap: 'M2 9l10-5 10 5-10 5zM6 11.5V17c3 2.5 9 2.5 12 0v-5.5', card: 'M3 5.5h18v13H3zM3 10h18M7 15h4', clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.5 2', back: 'M4 12a8 8 0 1 0 2.5-5.8M4 4v4.5h4.5', lua: 'M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z', sol: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400', cog: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM8 19.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z' };
const ico = (d, n = 18) => cru(`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${I[d]}"/></svg>`);
const tile = d => h`<span class="tl">${ico(d)}</span>`;
const av = n => h`<span class="av" aria-hidden="true">${ini(n)}</span>`;
const avA = (a, g) => a.foto?.startsWith('data:image/') ? h`<img class="av ${g || ''}" src="${a.foto}" alt="">` : h`<span class="av ${g || ''}" aria-hidden="true">${ini(a.nome)}</span>`;
const pil = (t, c = '') => h`<span class="g ${c}">${t}</span>`;
const cpfOk = s => { const n = s.replace(/\D/g, ''); if (n.length !== 11 || /^(\d)\1+$/.test(n)) return false; const dg = k => { let t = 0; for (let i = 0; i < k; i++) t += n[i] * (k + 1 - i); return t * 10 % 11 % 10; }; return dg(9) == n[9] && dg(10) == n[10]; };
const nota = s => { const t = String(s ?? '').trim(); if (!t) return null; const n = Number(t.replace(',', '.')); return n >= 0 && n <= 10 ? n : NaN; };

/* ---------- regras ---------- */
const minhas = () => lista('disciplinas').filter(d => d.semestre === cfg().semestre).sort(porNome);
const daTurma = d => lista('alunos').filter(a => a.turma === d.turma && (a.situacao || 'Ativo') === 'Ativo').sort(porNome);
const aulasDe = id => lista('aulas').filter(a => a.disc === id).sort((a, b) => a.data < b.data ? -1 : a.data > b.data ? 1 : 0);
const limite = d => Math.floor((Number(d.aulas) || 0) * (100 - cfg().presenca) / 100 + 1e-9);
const faltas = (d, a, menos) => aulasDe(d).filter(x => x.id !== menos && x.faltas?.[a] && !(cfg().abona && x.faltas[a].j)).length;
const abonadas = (d, a, menos) => cfg().abona ? aulasDe(d).filter(x => x.id !== menos && x.faltas?.[a]?.j).length : 0;
const notasDe = (d, a, fonte) => { const dc = D.disciplinas[d] || {}, q = Number(dc.qn) || 1, x = (fonte || D.notas[d]?.n || {})[a] || {}; const p = Array.from({ length: q }, (_, i) => nota(x.p?.[i])), ruim = p.some(Number.isNaN) || Number.isNaN(nota(x.r)); const m = ruim || p.some(v => v == null) ? null : Math.round(p.reduce((s, v) => s + v, 0) / q * 10) / 10; const rec = m != null && m < cfg().media, r = rec ? nota(x.r) : null; return { m, rec, r, ruim, fim: rec && r != null ? Math.max(m, r) : m }; };
/* entre a prova e a recuperação, vale a maior nota */
const situacao = (d, a, fonte) => { const dc = D.disciplinas[d], n = notasDe(d, a, fonte); if (n.ruim) return ['Use nota de 0 a 10', 'r']; if (faltas(d, a) > limite(dc)) return ['Reprovado por falta', 'r']; if (n.m == null) return ['Cursando', 'o']; if (!n.rec) return ['Aprovado', '']; if (n.r == null) return ['Em recuperação', 'y']; return n.r >= cfg().media ? ['Aprovado na recuperação', ''] : ['Reprovado', 'r']; };
const mensDe = (a, m) => { const c = cfg(), v = Number(a.valor || c.valor) || 0, dv = Math.min(Number(a.venc || c.venc) || 10, 28), pg = D.mens[`${m}_${a.id}`], vence = `${m}-${p2(dv)}`; return { v, vence, pg, st: pg ? 'Paga' : vence < hoje() ? 'Atrasada' : 'Em aberto' }; };
const cobrar = m => lista('alunos').filter(a => (a.situacao || 'Ativo') === 'Ativo' && (!a.entrada || a.entrada.slice(0, 7) <= m) && (Number(a.valor || cfg().valor) || 0) > 0).sort(porNome);
const turmas = () => [...new Set([...lista('alunos'), ...lista('disciplinas')].map(x => x.turma).filter(Boolean))].sort();
const CORM = { Paga: '', 'Em aberto': 'y', Atrasada: 'r' };

/* ---------- gravação ---------- */
const espera = ms => new Promise(r => setTimeout(r, ms));
async function grava(c, id, dados) {
  const ref = id ? db.doc(`${c}/${id}`) : db.collection(c).doc();
  try { await ref.set(dados); } catch (e) { if (e.code !== 'unavailable') throw e; await espera(700); await ref.set(dados); }
  D[c][ref.id] = dados; return ref.id;
}
async function apaga(c, id) { await db.doc(`${c}/${id}`).delete(); delete D[c][id]; }
const falhou = e => aviso(e?.code === 'quota_exceeded' ? 'O espaço de dados está cheio. Nada foi salvo.' : 'Não consegui salvar. Verifique a internet e tente de novo.', 7000);
const semId = ({ id, ...r }) => r;

/* ---------- telas ---------- */
const btTema = () => { const e = TEMA.escuro(); return h`<button type="button" class="tema" data-a="tema" aria-label="${e ? 'Usar tela clara' : 'Usar tela escura'}" title="${e ? 'Usar tela clara' : 'Usar tela escura'}">${ico(e ? 'sol' : 'lua', 20)}</button>`; };
const cab = (t, s, dir) => h`<header class="hd"><div><h1>${t}</h1><p class="sub">${s}</p></div>${dir}</header>`;
const vazio = (t, s, b) => h`<div class="card vazio"><h2>${t}</h2><p class="sub">${s}</p>${b}</div>`;
const card = (i, n, t, s) => h`<div class="card"><div class="p" style="justify-content:space-between;margin-bottom:14px">${tile(i)}<span class="num">${n}</span></div><b>${t}</b><div class="sm">${s}</div></div>`;
const opc = (l, v) => l.map(o => { const [k, t] = Array.isArray(o) ? o : [o, o]; return h`<option value="${k}" ${cru(String(k) === String(v ?? '') ? 'selected' : '')}>${t}</option>`; });
const nomes = l => l.length ? l.slice(0, 2).map(x => x.nome).join(' e ') + (l.length > 2 ? ` e mais ${l.length - 2}` : '') : 'Ninguém no momento';

function alertas(ds) {
  const perto = [], rec = [];
  for (const d of ds) for (const a of daTurma(d)) { const f = faltas(d.id, a.id), l = limite(d); if (f && f >= l - 1) perto.push({ nome: a.nome, id: a.id, t: `${f} de ${l} faltas em ${d.nome}`, r: f >= l }); if (situacao(d.id, a.id)[0] === 'Em recuperação') rec.push({ nome: a.nome, id: a.id, t: d.nome }); }
  return { perto, rec };
}
const V = {
  inicio() {
    const sec = true, ds = minhas(), { perto, rec } = alertas(ds), n = new Date().getHours(), eu = N.ehDemo() ? '' : N.conta().nome;
    const oi = `${n < 12 ? 'Bom dia' : n < 18 ? 'Boa tarde' : 'Boa noite'}${eu ? ', ' + eu.split(' ')[0] : ''}`;
    const ult = lista('aulas').filter(a => ds.some(d => d.id === a.disc)).sort((a, b) => a.data < b.data ? 1 : -1).slice(0, 4);
    const m = hoje().slice(0, 7), atr = sec ? cobrar(m).filter(a => mensDe(a, m).st === 'Atrasada') : [];
    const semCad = conf.alunos && conf.disciplinas && !lista('alunos').length && !lista('disciplinas').length;
    const bk = cfg().backupEm, velho = !bk || (Date.now() - new Date(bk)) / 864e5 > 7;
    const hj = ds.filter(d => String(d.dia) === String(new Date().getDay()));
    return h`${cab(oi, cap(dlongo(hoje())))}
    ${semCad && sec ? h`<div class="card vazio"><h2>O sistema está pronto para o primeiro cadastro</h2><p class="sub">Comece pelas regras em Ajustes, depois professores, disciplinas e alunos. Ou veja como fica com dados de exemplo, que você apaga depois.</p><div class="row" style="justify-content:center"><button class="b" data-a="nav" data-v="professores">Cadastrar professores</button><button class="b2" data-a="exemplo">Carregar exemplo</button></div></div>` : ''}
    ${!N.ehDemo() && !semCad && velho ? h`<div class="warn"><span>${bk ? `Último backup em ${dbr(bk.slice(0, 10))}.` : 'Ainda não há backup.'} Guarde uma cópia toda semana.</span><button class="b2" data-a="backup">Fazer backup</button></div>` : ''}
    ${hj.map(d => h`<section class="card hd" style="align-items:center"><div><div class="sm">Aula de hoje${d.hora ? ', às ' + d.hora : ''}</div><div class="num">${d.nome}</div><div class="sm">Turma ${d.turma}, ${aulasDe(d.id).length} de ${d.aulas} aulas dadas</div></div><div class="row"><button class="b" data-a="novaaula" data-id="${d.id}">Fazer chamada</button><button class="b2" data-a="vernotas" data-id="${d.id}">Lançar notas</button></div></section>`)}
    <div class="grid">${sec ? card('ppl', lista('alunos').filter(a => (a.situacao || 'Ativo') === 'Ativo').length, 'Alunos ativos', `${turmas().length} ${turmas().length === 1 ? 'turma' : 'turmas'}`) : ''}${card('clock', new Set(perto.map(x => x.id)).size, 'Perto do limite de faltas', nomes([...new Map(perto.map(x => [x.id, x])).values()]))}${card('back', new Set(rec.map(x => x.id)).size, 'Em recuperação', nomes([...new Map(rec.map(x => [x.id, x])).values()]))}${sec ? card('card', atr.length, 'Mensalidades atrasadas', mesNome(m)) : ''}</div>
    ${ds.length ? h`<section style="display:grid;gap:14px"><h2>${sec ? 'Disciplinas do semestre' : 'Minhas disciplinas'}</h2><div class="grid">${ds.map(d => { const q = aulasDe(d.id).length, pc = Math.min(100, Math.round(100 * q / (d.aulas || 1))); return h`<div class="card" style="display:grid;gap:12px"><div class="p" style="justify-content:space-between">${tile('book')}${pil('Turma ' + d.turma)}</div><div><b>${d.nome}</b><div class="sm">${sec ? D.professores[d.prof]?.nome || 'Sem professor' : DIAS[d.dia] || ''}</div></div><div><div class="sm p" style="justify-content:space-between;margin-bottom:6px"><span>${q} de ${d.aulas} aulas</span><span>${pc}%</span></div><div class="bar"><i style="width:${pc}%"></i></div></div><button class="b2" data-a="verdisc" data-id="${d.id}">Abrir aulas</button></div>`; })}</div></section>` : !semCad ? vazio('Nenhuma disciplina neste semestre', sec ? 'Cadastre as disciplinas ou confira o semestre atual em Ajustes.' : 'A secretaria ainda não ligou uma disciplina ao seu nome.') : ''}
    ${perto.length ? h`<section class="card"><h2 style="margin-bottom:12px">Faltas para acompanhar</h2>${perto.slice(0, 8).map(x => h`<div class="p li">${av(x.nome)}<div class="w"><b>${x.nome}</b><div class="sm">${x.t}</div></div>${x.r ? pil('No limite', 'r') : pil('Atenção', 'y')}</div>`)}</section>` : ''}
    ${ult.length ? h`<section class="card"><h2 style="margin-bottom:12px">Últimas aulas registradas</h2>${ult.map(a => h`<div class="p li">${tile('check')}<div class="w"><b>${a.tema || 'Aula sem tema'}</b><div class="sm">${D.disciplinas[a.disc]?.nome}</div></div><span class="sm">${dbr(a.data)}</span></div>`)}</section>` : ''}`;
  },
  chamada() {
    if (S.aula) return editorAula();
    const ds = minhas(); if (!ds.length) return h`${cab('Chamada e aula', 'Escolha a disciplina')}${vazio('Nenhuma disciplina neste semestre', 'Quando houver uma disciplina, a chamada aparece aqui.')}`;
    const d = ds.find(x => x.id === S.disc) || ds[0]; S.disc = d.id; const as = aulasDe(d.id);
    return h`${cab('Chamada e aula', `Turma ${d.turma}, ${as.length} de ${d.aulas} aulas dadas`, h`<div class="row">${selDisc(ds, d.id)}${as.length ? h`<button class="b2" data-a="diario" data-id="${d.id}">Imprimir folha de presença</button>` : ''}<button class="b" data-a="novaaula" data-id="${d.id}">Nova aula</button></div>`)}
    ${as.length ? h`<div class="card tb"><table class="stack"><thead><tr><th style="width:12%">Aula</th><th style="width:16%">Data</th><th style="width:44%">Tema</th><th style="width:12%">Faltas</th><th></th></tr></thead><tbody>${as.map((a, i) => h`<tr><th scope="row">${i + 1}</th><td data-l="Data">${dbr(a.data)}</td><td data-l="Tema">${a.tema || 'Sem tema'}</td><td data-l="Faltas">${Object.keys(a.faltas || {}).length}</td><td><button class="b2" data-a="abreaula" data-id="${a.id}">Abrir</button></td></tr>`).reverse()}</tbody></table></div>` : vazio('Nenhuma aula registrada', 'Toque em Nova aula para fazer a primeira chamada.')}`;
  },
  notas() {
    const ds = minhas(); if (!ds.length) return h`${cab('Notas', 'Escolha a disciplina')}${vazio('Nenhuma disciplina neste semestre', 'Quando houver uma disciplina, as notas aparecem aqui.')}`;
    const d = ds.find(x => x.id === S.disc) || ds[0]; S.disc = d.id; if (S.notas?.disc !== d.id) S.notas = { disc: d.id, n: structuredClone(D.notas[d.id]?.n || {}), sujo: false };
    const q = Number(d.qn) || 1, al = daTurma(d), sv = D.notas[d.id];
    return h`${cab('Notas', `${d.nome}, turma ${d.turma}. Média para passar: ${nt(cfg().media)}`, selDisc(ds, d.id))}
    ${al.length ? h`<div class="card tb"><table class="stack"><thead><tr><th style="width:32%">Aluno</th>${Array.from({ length: q }, (_, i) => h`<th>${q === 1 ? 'Prova' : 'Nota ' + (i + 1)}</th>`)}<th>Recuperação</th><th>Nota final</th><th style="width:22%">Situação</th></tr></thead><tbody id="ntb">${al.map(a => linhaNota(d, a, q))}</tbody></table></div>
    <div class="hd" style="align-items:center"><p class="sm">O campo de recuperação aparece para quem ficou abaixo da média. Entre a prova e a recuperação, vale a maior nota.${sv?.em ? ` Último lançamento em ${new Date(sv.em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}.` : ''}</p><button class="b" data-a="salvanotas">Salvar notas</button></div>` : vazio('Nenhum aluno na turma ' + d.turma, 'Cadastre os alunos nessa turma para lançar as notas.')}`;
  },
  alunos() {
    const l = lista('alunos').sort(porNome);
    return h`${cab('Alunos', `${l.length} ${l.length === 1 ? 'cadastro' : 'cadastros'}`, h`<div class="row"><button class="b2" data-a="importar">Importar do Excel</button>${l.length ? h`<button class="b2" data-a="csv">Baixar lista</button><button class="b2" data-a="boletins">Imprimir boletins</button>` : ''}<button class="b" data-a="modal" data-t="aluno">Cadastrar aluno</button></div>`)}
    ${l.length ? h`<div class="row"><input id="busca" aria-label="Buscar aluno" placeholder="Buscar por nome ou CPF" style="flex:2 1 220px;width:auto" value="${S.busca}"><select id="fturma" aria-label="Turma" style="flex:1 1 140px;width:auto">${opc([['', 'Todas as turmas'], ...turmas().map(t => [t, 'Turma ' + t])], S.turma)}</select><select id="fsit" aria-label="Situação" style="flex:1 1 140px;width:auto">${opc([['', 'Todas as situações'], 'Ativo', 'Trancado', 'Concluído', 'Desistente'], S.sit)}</select></div>
    <div class="card tb"><table class="stack" id="tal"><thead><tr><th style="width:34%">Aluno</th><th>Turma</th><th>Média</th><th>Presença</th><th>Telefone</th><th>Situação</th><th></th></tr></thead><tbody>${l.map(a => { const r = resumo(a); return h`<tr data-b="${(a.nome + ' ' + (a.cpf || '').replace(/\D/g, '')).toLowerCase()}" data-t="${a.turma}" data-s="${a.situacao || 'Ativo'}"><th scope="row"><div class="p">${avA(a)}<a href="#aluno" data-a="ficha" data-id="${a.id}">${a.nome}</a></div></th><td data-l="Turma">${a.turma}</td><td data-l="Média">${nt(r.media)}</td><td data-l="Presença">${r.pres == null ? '–' : r.pres + '%'}</td><td data-l="Telefone">${a.tel || '–'}</td><td data-l="Situação">${pil(a.situacao || 'Ativo', (a.situacao || 'Ativo') === 'Ativo' ? '' : 'o')}</td><td><button class="bx" data-a="imprime" data-id="${a.id}" aria-label="Imprimir boletim de ${a.nome}">Boletim</button></td></tr>`; })}</tbody></table><p class="sub" id="nada" hidden style="padding:16px 0">Nenhum aluno com esse filtro.</p></div>` : vazio('Nenhum aluno cadastrado', 'Cadastre um por um ou traga a lista que vocês já têm no Excel.', h`<button class="b" data-a="importar">Importar do Excel</button>`)}`;
  },
  aluno() {
    const a = D.alunos[S.id] && { ...D.alunos[S.id], id: S.id }; if (!a) { S.v = 'alunos'; return V.alunos(); }
    const sems = [...new Set(lista('disciplinas').filter(d => d.turma === a.turma || D.notas[d.id]?.n?.[a.id]).map(d => d.semestre))].sort().reverse(), r = resumo(a), m = hoje().slice(0, 7), mm = mensDe(a, m);
    const at = lista('aulas').filter(x => x.faltas?.[a.id]?.j).sort((x, y) => x.data < y.data ? 1 : -1);
    const cam = [['CPF', a.cpf], ['RG', a.rg], ['Nascimento', a.nasc && dbr(a.nasc)], ['Estado civil', a.civil], ['Telefone', a.tel], ['E-mail', a.email], ['Endereço', a.end], ['Cidade', a.cidade], ['Contato de emergência', a.emerg], ['Pai', a.pai], ['Mãe', a.mae], ['Igreja', a.igreja], ['Pastor', a.pastor], ['Escolaridade', a.escol], ['Entrada no seminário', a.entrada && dbr(a.entrada)], ['Observações', a.obs]].filter(x => x[1]);
    return h`<button class="bx" data-a="nav" data-v="alunos" style="align-self:flex-start;margin:-10px 0 -14px -10px">Voltar para alunos</button>
    ${a.foto ? avA(a, 'fx') : ''}${cab(a.nome, `Turma ${a.turma}, matrícula ${a.mat || '–'}, ${(a.situacao || 'Ativo').toLowerCase()}`, h`<div class="row"><button class="b2" data-a="modal" data-t="aluno" data-id="${a.id}">Editar cadastro</button>${sems.length ? h`<button class="b" data-a="imprime" data-id="${a.id}" data-s="${sems.includes(cfg().semestre) ? cfg().semestre : sems[0]}">Imprimir boletim</button>` : ''}</div>`)}
    <div class="grid"><div class="card"><div class="num">${nt(r.media)}</div><div class="sm">média no semestre</div></div><div class="card"><div class="num">${r.pres == null ? '–' : r.pres + '%'}</div><div class="sm">de presença, mínimo ${cfg().presenca}%</div></div><div class="card"><div class="num">${mm.v ? mm.st : '–'}</div><div class="sm">mensalidade de ${mesNome(m).toLowerCase()}</div></div></div>
    ${sems.map(s => h`<section style="display:grid;gap:12px"><div class="hd" style="align-items:center"><h2>Boletim ${s}</h2><div class="row" style="gap:4px"><button class="bx" data-a="imprime" data-id="${a.id}" data-s="${s}">Imprimir</button><button class="bx" data-a="boletim" data-id="${a.id}" data-s="${s}">Baixar PDF</button></div></div>${tabBol(a, s)}</section>`)}
    <section class="card"><h2 style="margin-bottom:14px">Dados do aluno</h2>${cam.length ? h`<dl>${cam.map(([k, v]) => h`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>` : h`<p class="sub">Cadastro só com o nome. Toque em Editar cadastro para completar.</p>`}</section>
    ${at.length ? h`<section class="card"><h2 style="margin-bottom:12px">Faltas justificadas</h2>${at.map(x => h`<div class="p li"><div class="w"><b>${D.disciplinas[x.disc]?.nome}</b><div class="sm">${dbr(x.data)}</div></div>${x.faltas[a.id].at ? h`<button class="b2" data-a="veratestado" data-id="${x.faltas[a.id].at}">Ver atestado</button>` : h`<span class="sm">Sem anexo</span>`}</div>`)}</section>` : ''}`;
  },
  professores() {
    const l = lista('professores').sort(porNome);
    return h`${cab('Professores', `${l.length} ${l.length === 1 ? 'cadastro' : 'cadastros'}`, h`<button class="b" data-a="modal" data-t="prof">Cadastrar professor</button>`)}
    ${l.length ? h`<div class="card tb"><table class="stack"><thead><tr><th style="width:30%">Professor</th><th style="width:36%">Disciplinas no semestre</th><th>Telefone</th><th></th></tr></thead><tbody>${l.map(p => h`<tr><th scope="row"><div class="p">${av(p.nome)}<span>${p.nome}</span></div></th><td data-l="Disciplinas">${lista('disciplinas').filter(d => d.prof === p.id && d.semestre === cfg().semestre).map(d => d.nome).join(', ') || '–'}</td><td data-l="Telefone">${p.tel || '–'}</td><td><button class="b2" data-a="modal" data-t="prof" data-id="${p.id}">Editar</button></td></tr>`)}</tbody></table></div>` : vazio('Nenhum professor cadastrado', 'Cadastre o professor aqui antes de ligar uma disciplina a ele.')}`;
  },
  disciplinas() {
    const l = lista('disciplinas').sort((a, b) => a.semestre === b.semestre ? porNome(a, b) : a.semestre < b.semestre ? 1 : -1);
    return h`${cab('Disciplinas', 'Defina o professor, a turma e a quantidade de aulas de cada uma.', h`<button class="b" data-a="modal" data-t="disc">Cadastrar disciplina</button>`)}
    ${l.length ? h`<div class="card tb"><table class="stack"><thead><tr><th style="width:34%">Disciplina</th><th>Turma</th><th>Semestre</th><th>Aulas</th><th>Limite de faltas</th><th></th></tr></thead><tbody>${l.map(d => h`<tr><th scope="row">${d.nome}<div class="sm" style="font-weight:400">${D.professores[d.prof]?.nome || 'Sem professor'}</div></th><td data-l="Turma">${d.turma}</td><td data-l="Semestre">${d.semestre}</td><td data-l="Aulas">${d.aulas}</td><td data-l="Limite">${limite(d)}</td><td><button class="b2" data-a="modal" data-t="disc" data-id="${d.id}">Editar</button></td></tr>`)}</tbody></table></div>` : vazio('Nenhuma disciplina cadastrada', 'Os alunos entram na disciplina pela turma. Turma A na disciplina, turma A no aluno.')}`;
  },
  mensalidades() {
    const m = S.mes || hoje().slice(0, 7), l = cobrar(m).map(a => ({ a, ...mensDe(a, m) })), o = { Atrasada: 0, 'Em aberto': 1, Paga: 2 }, q = s => l.filter(x => x.st === s), som = s => rs(q(s).reduce((t, x) => t + (x.pg?.valor ?? x.v), 0));
    l.sort((x, y) => o[x.st] - o[y.st]);
    return h`${cab('Mensalidades', 'A cobrança continua na InfinitePay. Aqui a secretaria registra quem pagou.', h`<label class="f">Mês<input type="month" id="mes" value="${m}"></label>`)}
    ${l.length ? h`<div class="grid">${['Paga', 'Em aberto', 'Atrasada'].map(s => h`<div class="card"><div class="num">${q(s).length}</div><div class="sm">${{ Paga: 'pagas', 'Em aberto': 'em aberto', Atrasada: 'atrasadas' }[s]}, ${som(s)}</div></div>`)}</div>
    <div class="card tb"><table class="stack"><thead><tr><th style="width:30%">Aluno</th><th>Vencimento</th><th>Valor</th><th>Situação</th><th>Pago em</th><th></th></tr></thead><tbody>${l.map(x => h`<tr><th scope="row"><div class="p">${av(x.a.nome)}<span>${x.a.nome}</span></div></th><td data-l="Vencimento">${dbr(x.vence)}</td><td data-l="Valor">${rs(x.pg?.valor ?? x.v)}</td><td data-l="Situação">${pil(x.st, CORM[x.st])}</td><td data-l="Pago em">${x.pg ? dbr(x.pg.data) : '–'}</td><td>${x.pg ? h`<button class="bx" data-a="desfaz" data-id="${m}_${x.a.id}">Desfazer</button>` : h`<button class="b2" data-a="modal" data-t="pag" data-id="${m}_${x.a.id}">Marcar como paga</button>`}</td></tr>`)}</tbody></table></div>` : vazio('Nenhuma mensalidade neste mês', 'Defina o valor padrão em Ajustes ou o valor no cadastro do aluno.', h`<button class="b2" data-a="nav" data-v="ajustes">Abrir Ajustes</button>`)}`;
  },
  ajustes() {
    const c = cfg(), ex = COL.some(k => Object.keys(D[k]).some(i => i.includes('ex-')));
    return h`${cab('Ajustes e backup', 'Regras do seminário e cópia de segurança.')}
    <div class="two"><form class="card" data-f="cfg" style="display:grid;gap:16px"><h2>Regras</h2><div class="cp">
    <label class="f i6">Responsável pelo seminário<input name="responsavel" value="${c.responsavel}"></label><label class="f">Semestre atual<input name="semestre" value="${c.semestre}" pattern="\\d{4}\\.[12]" title="Use o formato 2027.1" required></label><label class="f">Média para passar<input name="media" inputmode="decimal" value="${String(c.media).replace('.', ',')}" required></label><label class="f">Presença mínima (%)<input name="presenca" type="number" min="0" max="100" value="${c.presenca}" required></label><label class="f">Valor padrão da mensalidade<input name="valor" inputmode="decimal" value="${c.valor ? String(c.valor).replace('.', ',') : ''}" placeholder="0,00"></label><label class="f">Dia do vencimento<input name="venc" type="number" min="1" max="28" value="${c.venc}" required></label><label class="f">Falta com atestado<select name="abona">${opc([['1', 'Abonada, não conta no limite'], ['', 'Conta no limite de faltas']], c.abona ? '1' : '')}</select></label></div><button class="b">Salvar regras</button></form>
    <div style="display:grid;gap:16px"><section class="card" style="display:grid;gap:12px"><h2>Backup</h2><p class="sub">${c.backupEm ? `Último backup em ${new Date(c.backupEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}.` : 'Nenhum backup feito ainda.'} O arquivo tem todos os cadastros, notas, faltas e pagamentos. As imagens dos atestados não entram.</p><button class="b" data-a="backup">Baixar backup</button><label class="f">Restaurar de um arquivo<input type="file" id="restaura" accept=".json,application/json"></label>${S.rest ? h`<div class="warn"><span>Backup de ${new Date(S.rest.em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}, com ${S.rest.n} registros. O que estiver no arquivo substitui o que está aqui.</span><button class="b" data-a="restaurar">Restaurar agora</button></div>` : ''}<p class="sm">O arquivo tem CPF e dados pessoais. Guarde em um lugar que só a secretaria acesse.</p></section>
    <section class="card" style="display:grid;gap:12px"><h2>Conta</h2><p class="sub">${N.ehDemo() ? 'Você está na demonstração. Nada sai deste aparelho.' : h`Conectado como <b>${N.conta().email}</b>. Os dados ficam neste aparelho e na pasta do app no Google Drive dessa conta.`}</p><button class="b2" data-a="sair">${N.ehDemo() ? 'Sair da demonstração' : 'Sair e apagar deste aparelho'}</button></section>
    <section class="card" style="display:grid;gap:12px"><h2>Dados de exemplo</h2><p class="sub">Pessoas e números fictícios, para testar e mostrar à equipe.</p>${ex ? h`<button class="b2" data-a="limpaex">Apagar exemplo</button>` : h`<button class="b2" data-a="exemplo">Carregar exemplo</button>`}</section></div></div>`;
  }
};
const selDisc = (ds, id) => h`<select id="seldisc" aria-label="Disciplina" style="width:auto;max-width:260px">${opc(ds.map(d => [d.id, `${d.nome} (${d.turma})`]), id)}</select>`;
const resumo = (a, s = cfg().semestre) => { const ds = lista('disciplinas').filter(d => d.semestre === s && (d.turma === a.turma || D.notas[d.id]?.n?.[a.id])), n = ds.map(d => notasDe(d.id, a.id).fim).filter(x => x != null); let t = 0, f = 0; for (const d of ds) { t += aulasDe(d.id).length; f += faltas(d.id, a.id); } return { media: n.length ? Math.round(n.reduce((x, y) => x + y, 0) / n.length * 10) / 10 : null, pres: t ? Math.round(100 * (t - f) / t) : null }; };
const linhasBol = (a, s) => lista('disciplinas').filter(d => d.semestre === s && (d.turma === a.turma || D.notas[d.id]?.n?.[a.id])).sort(porNome).map(d => { const n = notasDe(d.id, a.id), t = aulasDe(d.id).length, f = faltas(d.id, a.id); return { nome: d.nome, prof: D.professores[d.prof]?.nome || '–', prova: n.m, rec: n.r, fim: n.fim, f: `${f} de ${limite(d)}`, pr: t ? Math.round(100 * (t - f) / t) + '%' : '–', st: situacao(d.id, a.id) }; });
const tabBol = (a, s) => h`<div class="card tb"><table class="stack"><thead><tr><th style="width:27%">Disciplina</th><th style="width:19%">Professor</th><th>Prova</th><th>Recup.</th><th>Final</th><th>Faltas</th><th>Presença</th><th>Situação</th></tr></thead><tbody>${linhasBol(a, s).map(l => h`<tr><th scope="row">${l.nome}</th><td data-l="Professor">${l.prof}</td><td data-l="Prova">${nt(l.prova)}</td><td data-l="Recuperação">${nt(l.rec)}</td><td data-l="Final"><b>${nt(l.fim)}</b></td><td data-l="Faltas">${l.f}</td><td data-l="Presença">${l.pr}</td><td data-l="Situação">${pil(...l.st)}</td></tr>`)}</tbody></table></div>`;
const linhaNota = (d, a, q) => { const x = S.notas.n[a.id] || {}, n = notasDe(d.id, a.id, S.notas.n), s = situacao(d.id, a.id, S.notas.n); return h`<tr data-al="${a.id}"><th scope="row"><div class="p">${av(a.nome)}<span>${a.nome}</span></div></th>${Array.from({ length: q }, (_, i) => h`<td data-l="${q === 1 ? 'Prova' : 'Nota ' + (i + 1)}"><input class="n" inputmode="decimal" aria-label="${q === 1 ? 'Prova' : 'Nota ' + (i + 1)} de ${a.nome}" data-n="${i}" value="${x.p?.[i] ?? ''}"></td>`)}<td data-l="Recuperação"><input class="n" inputmode="decimal" aria-label="Recuperação de ${a.nome}" data-n="r" value="${x.r ?? ''}" ${cru(n.rec ? '' : 'hidden')} style="border-color:var(--gold)"></td><td data-l="Nota final"><b class="fim">${nt(n.fim)}</b></td><td data-l="Situação" class="sit">${pil(...s)}</td></tr>`; };
function editorAula() {
  const e = S.aula, d = D.disciplinas[e.disc] && { ...D.disciplinas[e.disc], id: e.disc }; if (!d) { S.aula = null; return V.chamada(); }
  const al = daTurma(d), l = limite(d), extra = Object.keys(e.faltas).filter(i => !al.some(a => a.id === i) && D.alunos[i]).map(i => ({ ...D.alunos[i], id: i })), q = Object.keys(e.faltas).length;
  return h`<button class="bx" data-a="fechaaula" style="align-self:flex-start;margin:-10px 0 -14px -10px">Voltar para as aulas</button>
  ${cab(d.nome, `Turma ${d.turma}, ${cap(dlongo(e.data))}`, h`<div class="row" style="gap:26px"><div><div class="num" id="np">${al.length + extra.length - q}</div><div class="sm">presentes</div></div><div><div class="num" id="nf">${q}</div><div class="sm">${q === 1 ? 'falta' : 'faltas'}</div></div></div>`)}
  <div class="two"><section class="card" style="padding-bottom:6px"><h2>Chamada</h2><p class="sm" style="margin-bottom:12px">Todos começam presentes. Toque só em quem faltou.</p>
  ${[...al, ...extra].map(a => { const x = e.faltas[a.id], n = faltas(d.id, a.id, e.id) + (x && !(cfg().abona && x.j) ? 1 : 0), j = abonadas(d.id, a.id, e.id) + (cfg().abona && x?.j ? 1 : 0); return h`<div class="p" style="border-top:1px solid var(--ln);min-height:60px">${av(a.nome)}<div class="w"><b>${a.nome}</b><div class="sm" style="${n >= l && n ? 'color:var(--rt)' : ''}">${n > l ? `${n} faltas, passou do limite` : n && n === l ? `${n} faltas, no limite` : n ? `${n} de ${l} faltas permitidas` : j ? 'Nenhuma falta a contar' : 'Nenhuma falta'}${j ? `, ${j} ${j === 1 ? 'abonada' : 'abonadas'}` : ''}</div></div><button type="button" class="falta" data-a="falta" data-id="${a.id}" aria-pressed="${x ? 'true' : 'false'}" aria-label="${a.nome}: ${x ? 'faltou' : 'presente'}">${x ? 'Faltou' : 'Presente'}</button></div>
  ${x ? h`<div class="just"><label><input type="checkbox" data-j="${a.id}" ${cru(x.j ? 'checked' : '')}>Justificada com atestado</label>${x.j ? x.at ? h`<button type="button" class="bx" data-a="veratestado" data-id="${x.at}">Ver atestado</button><button type="button" class="bx r" data-a="tiraat" data-id="${a.id}">Remover</button>` : !N.ehDemo() ? h`<label class="b2" style="min-height:40px;font-weight:500">Anexar atestado<input type="file" data-at="${a.id}" accept="image/*,application/pdf"></label>` : '' : ''}</div>` : ''}`; })}
  ${al.length ? '' : h`<p class="sub" style="padding:14px 0">Nenhum aluno ativo na turma ${d.turma}.</p>`}</section>
  <section class="card" style="display:grid;gap:14px"><h2>Registro da aula</h2><label class="f">Data<input type="date" data-e="data" value="${e.data}"></label><label class="f">Tema<input data-e="tema" value="${e.tema}"></label><label class="f">Conteúdo ensinado<textarea data-e="conteudo" rows="5">${e.conteudo}</textarea></label><label class="f">Tarefa<input data-e="tarefa" value="${e.tarefa}"></label><button class="b" data-a="salvaaula">Salvar aula</button>${e.id ? h`<button class="bx r" data-a="apagaaula" data-id="${e.id}">Excluir esta aula</button>` : ''}</section></div>`;
}

/* ---------- formulários ---------- */
const F = {
  aluno: a => ({ t: a.id ? 'Editar aluno' : 'Cadastrar aluno', c: h`
    <div class="i6 p"><span id="fotop">${avA(a.nome || a.foto ? a : { nome: '+', foto: a.foto }, 'gr')}</span><input type="hidden" name="foto" value="${a.foto}"><label class="b2 arq">Escolher foto<input type="file" id="foto" accept="image/*"></label><button type="button" class="bx r" data-a="tirafoto" ${cru(a.foto ? '' : 'hidden')}>Remover</button></div>
    <p class="sm i6">Só o nome e a turma são obrigatórios.</p><label class="f i6">Nome completo<input name="nome" required value="${a.nome}"></label><label class="f">CPF<input name="cpf" inputmode="numeric" maxlength="14" placeholder="000.000.000-00" value="${a.cpf}"></label><label class="f">RG<input name="rg" value="${a.rg}"></label><label class="f">Data de nascimento<input name="nasc" type="date" value="${a.nasc}"></label><label class="f">Estado civil<select name="civil">${opc([['', 'Não informado'], 'Solteiro(a)', 'Casado(a)', 'Divorciado(a)', 'Viúvo(a)'], a.civil)}</select></label>
    <label class="f">Telefone<input name="tel" type="tel" value="${a.tel}"></label><label class="f">E-mail<input name="email" type="email" value="${a.email}"></label><label class="f i6">Endereço<input name="end" value="${a.end}"></label><label class="f">Cidade<input name="cidade" value="${a.cidade}"></label><label class="f">Contato de emergência<input name="emerg" value="${a.emerg}"></label>
    <label class="f">Turma<input name="turma" required list="lt" placeholder="A" value="${a.turma}"></label><label class="f">Matrícula<input name="mat" value="${a.mat ?? proxMat()}"></label><label class="f">Entrada no seminário<input name="entrada" type="date" value="${a.entrada ?? hoje()}"></label><label class="f">Situação<select name="situacao">${opc(['Ativo', 'Trancado', 'Concluído', 'Desistente'], a.situacao || 'Ativo')}</select></label>
    <label class="f">Mensalidade<input name="valor" inputmode="decimal" placeholder="${cfg().valor ? rs(cfg().valor) + ' (padrão)' : '0,00'}" value="${a.valor ? String(a.valor).replace('.', ',') : ''}"></label><label class="f">Dia do vencimento<input name="venc" type="number" min="1" max="28" placeholder="${cfg().venc}" value="${a.venc}"></label><label class="f">Nome do pai<input name="pai" value="${a.pai}"></label><label class="f">Nome da mãe<input name="mae" value="${a.mae}"></label><label class="f">Igreja<input name="igreja" value="${a.igreja}"></label><label class="f">Pastor<input name="pastor" value="${a.pastor}"></label><label class="f i6">Escolaridade<input name="escol" value="${a.escol}"></label><label class="f i6">Observações<textarea name="obs" rows="2">${a.obs}</textarea></label>`, col: 'alunos', trava: a.id && (lista('aulas').some(x => x.faltas?.[a.id]) || lista('notas').some(x => x.n?.[a.id]) || lista('mens').some(x => x.aluno === a.id)) && 'Este aluno já tem notas, faltas ou pagamentos. Mude a situação em vez de excluir.' }),
  prof: a => ({ t: a.id ? 'Editar professor' : 'Cadastrar professor', c: h`<label class="f i6">Nome completo<input name="nome" required value="${a.nome}"></label><label class="f">CPF<input name="cpf" inputmode="numeric" maxlength="14" placeholder="000.000.000-00" value="${a.cpf}"></label><label class="f">Telefone<input name="tel" type="tel" value="${a.tel}"></label><label class="f">E-mail<input name="email" type="email" value="${a.email}"></label><label class="f">Formação<input name="form" value="${a.form}"></label>`, col: 'professores', trava: a.id && lista('disciplinas').some(d => d.prof === a.id) && 'Este professor tem disciplinas. Troque o professor delas antes de excluir.' }),
  disc: a => ({ t: a.id ? 'Editar disciplina' : 'Cadastrar disciplina', c: h`<label class="f i6">Nome<input name="nome" required value="${a.nome}"></label><label class="f i6">Professor<select name="prof">${opc([['', 'Escolher depois'], ...lista('professores').sort(porNome).map(p => [p.id, p.nome])], a.prof)}</select></label><label class="f">Turma<input name="turma" required list="lt" placeholder="A" value="${a.turma}"></label><label class="f">Semestre<input name="semestre" required pattern="\\d{4}\\.[12]" title="Use o formato 2027.1" value="${a.semestre || cfg().semestre}"></label><label class="f">Dia da aula<select name="dia">${opc([['', 'Sem dia fixo'], ...DIAS.map((d, i) => [i, d])], a.dia)}</select></label><label class="f">Horário<input name="hora" type="time" value="${a.hora}"></label><label class="f">Quantidade de aulas<input name="aulas" type="number" min="1" max="200" required value="${a.aulas || 20}"></label><label class="f">Quantidade de notas<input name="qn" type="number" min="1" max="6" required value="${a.qn || 1}"></label><p class="sm i6" id="lim"></p>`, col: 'disciplinas', trava: a.id && (aulasDe(a.id).length || D.notas[a.id]) && 'Esta disciplina já tem aulas ou notas e não pode ser excluída.' }),
  pag: a => { const [m, id] = [a.id.slice(0, 7), a.id.slice(8)], al = { ...D.alunos[id], id }; return { t: 'Registrar pagamento', c: h`<p class="i6">${al.nome}, ${mesNome(m).toLowerCase()}</p><label class="f i2">Pago em<input name="data" type="date" required value="${hoje()}"></label><label class="f i2">Valor<input name="valor" inputmode="decimal" required value="${String(mensDe(al, m).v).replace('.', ',')}"></label><label class="f i2">Forma<select name="forma">${opc(['InfinitePay', 'Pix', 'Dinheiro', 'Outro'])}</select></label>`, col: 'mens' }; }
};
const proxMat = () => { const a = new Date().getFullYear(), n = Math.max(0, ...lista('alunos').map(x => x.mat?.startsWith(a + '-') ? Number(x.mat.slice(5)) || 0 : 0)); return `${a}-${String(n + 1).padStart(3, '0')}`; };
function abreModal(t, id, dr) {
  const base = t === 'pag' ? { id } : id ? { ...D[{ aluno: 'alunos', prof: 'professores', disc: 'disciplinas' }[t]][id], id } : {}; const f = F[t]({ ...base, ...(dr || {}) }); S.modal = { t, id, dr: dr || {} };
  pinta($('#modal'), h`<div class="fundo"><form class="card" data-f="modal" role="dialog" aria-modal="true" aria-label="${f.t}"><h2>${f.t}</h2><div class="cp">${f.c}</div><datalist id="lt">${turmas().map(x => h`<option value="${x}">`)}</datalist><p class="sm" id="erro" role="alert" style="color:var(--rt)"></p><div class="hd"><div>${id && t !== 'pag' ? h`<button type="button" class="bx r" data-a="exclui">Excluir</button>` : ''}</div><div class="row"><button type="button" class="b2" data-a="fecha">Cancelar</button><button class="b">Salvar</button></div></div></form></div>`);
  dicaLimite(); $('#modal input')?.focus();
}
const dicaLimite = () => { const e = $('#lim'); if (e) e.textContent = `Com ${cfg().presenca}% de presença mínima, o limite é de ${limite({ aulas: $('#modal [name=aulas]').value })} faltas.`; };
const fecha = () => { S.modal = null; S.imp = null; $('#modal').innerHTML = ''; render(true); };

/* ---------- desenho ---------- */
const MENU = [['Geral'], ['inicio', 'Início', 'home'], ['Cadastros'], ['alunos', 'Alunos', 'ppl'], ['professores', 'Professores', 'cap'], ['disciplinas', 'Disciplinas', 'book'], ['Aulas'], ['chamada', 'Chamada', 'check'], ['notas', 'Notas', 'pen'], ['Financeiro'], ['mensalidades', 'Mensalidades', 'card'], ['Sistema'], ['ajustes', 'Ajustes', 'cog']];
const ST = { ok: ['Salvo no Drive', 'ok'], enviando: ['Salvando…', ''], entrar: ['Reconectar ao Google', 'y'], 'sem-internet': ['Sem internet, salvo aqui', 'y'], falha: ['Drive não respondeu', 'y'], demo: ['Demonstração', 'y'] };
const pintaSt = () => { const b = $('#st'); if (!b) return; const [t, c] = ST[N.estado().st] || ['Conectando…', '']; b.textContent = t; b.className = c; };
const sujo = () => S.modal || S.aula?.sujo || S.notas?.sujo || S.ocupado;
let pend = false;
function portao(t, s, x) { pinta($('#app'), h`<div class="gate"><div class="canto">${btTema()}</div><img src="emblema.png" alt="Logo do seminário" width="170"><h1>Seminário Teológico<br>Tabernáculo de Deus</h1><b>${t}</b><p class="sub" style="max-width:44ch">${s}</p>${x}</div>`); }
function render(forca) {
  if (!db) return; if (!forca && (sujo() || document.activeElement?.matches?.('#app input,#app select,#app textarea'))) { pend = true; return; } pend = false;
  if (COL.some(c => !chegou[c])) return;
  const m = MENU; if (S.v !== 'aluno' && !m.some(x => x[0] === S.v && x[1])) S.v = 'inicio';
  const at = S.v === 'aluno' ? 'alunos' : S.v, eu = N.conta().nome || 'Secretaria', y = scrollY;
  pinta($('#app'), h`<div id="top"><div class="p"><img src="logo.png" alt="" width="40" height="40"><div style="line-height:1.3"><b>Tabernáculo de Deus</b><div class="sm">Seminário Teológico</div></div></div><div class="p"><span id="sem">${pil('Semestre ' + cfg().semestre, 'y')}</span><button id="st" data-a="sinc"></button>${btTema()}</div></div>
  <div id="lay"><div id="side"><nav aria-label="Menu principal">${m.map(x => x[1] ? h`<a href="#${x[0]}" data-a="nav" data-v="${x[0]}" class="${x[0] === at ? 'on' : ''}" ${cru(x[0] === at ? 'aria-current="page"' : '')}>${ico(x[2])}<span style="all:unset">${x[1]}</span></a>` : h`<span>${x[0]}</span>`)}</nav><div id="eu" class="p">${av(eu)}<div style="line-height:1.35"><b style="font-size:13px">${eu}</b><div class="sm">Secretaria</div></div></div></div>
  <main><img class="marca" src="logo.png" alt=""><div id="pg">${V[S.v]()}</div></main></div>`);
  scrollTo(0, y); filtra(); pintaSt(); const nv = $('#side nav'), on = $('#side a.on'); if (nv.scrollWidth > nv.clientWidth) nv.scrollLeft = on.offsetLeft - nv.clientWidth / 2 + on.offsetWidth / 2;
}
function filtra() { const t = $('#tal'); if (!t) return; const b = S.busca.trim().toLowerCase(), bd = b.replace(/[.\-]/g, ''); let n = 0; for (const r of t.tBodies[0].rows) { r.hidden = !((!b || r.dataset.b.includes(b) || (/^\d+$/.test(bd) && r.dataset.b.includes(bd))) && (!S.turma || r.dataset.t === S.turma) && (!S.sit || r.dataset.s === S.sit)); n += !r.hidden; } $('#nada').hidden = n > 0; }
let largar = null;
function vai(v, extra = {}) {
  if ((S.aula?.sujo || S.notas?.sujo) && largar !== v) { largar = v; setTimeout(() => { largar = null; }, 5000); return aviso('Há lançamentos sem salvar. Toque de novo para sair sem salvar.', 5000); }
  largar = null; Object.assign(S, { v, id: null, aula: null, notas: null, rest: null }, extra); if (location.hash.slice(1) !== v) history.replaceState(null, '', '#' + v); render(true); scrollTo(0, 0);
}
const novaAula = id => { vai('chamada', { disc: id, aula: { id: null, disc: id, data: hoje(), tema: '', conteudo: '', tarefa: '', faltas: {}, sujo: false } }); };

/* ---------- arquivos ---------- */
async function salvaArq(nome, data) { try { N.baixa(nome, data); return true; } catch (e) { console.error(e); aviso('Não consegui baixar o arquivo. Tente de novo.', 7000); return false; } }
async function backup() {
  if (COL.some(c => !conf[c])) return aviso('Os dados ainda estão carregando. Tente de novo em instantes.');
  const em = new Date().toISOString(), ok = await salvaArq(`backup-seminario-${hoje()}.json`, JSON.stringify({ app: 'gestao-seminario', versao: 1, em, dados: D }, null, 1));
  if (ok) { try { await grava('config', 'geral', { ...cfg(), backupEm: em }); aviso('Backup baixado.'); } catch (e) { falhou(e); } render(true); }
}
const scr = u => new Promise((ok, no) => { if (window.jspdf) return ok(); const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = no; document.head.append(s); });
const imgData = async u => { const im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); return [c.toDataURL('image/png'), im.naturalWidth / im.naturalHeight]; };
async function boletim(id, sem) {
  const a = { ...D.alunos[id], id }, c = { ...cfg(), semestre: sem || cfg().semestre }; aviso('Preparando o boletim…');
  try {
    await scr('js/jspdf.umd.min.js');
    const p = new window.jspdf.jsPDF(), [im, r] = await imgData('emblema.png'); p.addImage(im, 'PNG', 16, 12, 24 * r, 24);
    p.setFont('helvetica', 'bold').setFontSize(14).text('Seminário Teológico Tabernáculo de Deus', 42, 21); p.setFont('helvetica', 'normal').setFontSize(11).text(`Boletim do semestre ${c.semestre}`, 42, 28);
    p.setDrawColor(245, 183, 61).setLineWidth(.6).line(16, 41, 194, 41);
    p.setFontSize(10).text([`Aluno: ${a.nome}`, `CPF: ${a.cpf || 'não informado'}    Nascimento: ${a.nasc ? dbr(a.nasc) : 'não informado'}`, `Matrícula: ${a.mat || '–'}    Turma: ${a.turma}`], 16, 50, { lineHeightFactor: 1.5 });
    const X = [16, 76, 116, 129, 142, 153, 167], T = ['Disciplina', 'Professor', 'Prova', 'Rec.', 'Final', 'Faltas', 'Situação']; let y = 74;
    p.setFont('helvetica', 'bold').setFontSize(9); T.forEach((t, i) => p.text(t, X[i], y)); p.setFont('helvetica', 'normal'); p.setDrawColor(210).setLineWidth(.2).line(16, y + 2.5, 194, y + 2.5); y += 9;
    const ls = linhasBol(a, c.semestre);
    for (const l of ls) { const cs = [p.splitTextToSize(l.nome, 57), p.splitTextToSize(l.prof, 37), nt(l.prova), nt(l.rec), nt(l.fim), l.f, p.splitTextToSize(l.st[0], 27)], k = Math.max(...cs.map(x => Array.isArray(x) ? x.length : 1)); if (y + k * 4 > 250) { p.addPage(); y = 24; } cs.forEach((x, i) => p.text(x, X[i], y)); y += k * 4 + 4.5; p.line(16, y - 5, 194, y - 5); }
    const rr = resumo(a, c.semestre); y += 4; p.setFontSize(10).text(`Média geral: ${nt(rr.media)}    Presença: ${rr.pres == null ? '–' : rr.pres + '%'}`, 16, y); p.setFontSize(9).setTextColor(100).text(`Média para aprovação: ${nt(c.media)}. Presença mínima: ${c.presenca}%.`, 16, y + 6); p.setTextColor(0);
    if (y > 235) { p.addPage(); y = 20; } const f = Math.max(y + 36, 250); p.setDrawColor(60).line(65, f, 145, f); p.setFontSize(10).text(c.responsavel || 'Assinatura', 105, f + 5, { align: 'center' }); p.setFontSize(9).text('Responsável pelo seminário', 105, f + 10, { align: 'center' }); p.text(`Emitido em ${dbr(hoje())}`, 105, f + 18, { align: 'center' });
    if (await salvaArq(`boletim-${a.nome.normalize('NFD').replace(/[^\w ]/g, '').trim().replace(/ +/g, '-').toLowerCase()}-${c.semestre.replace('.', '-')}.pdf`, p.output('blob'))) aviso('Boletim baixado.');
  } catch (e) { console.error(e); aviso('Não consegui gerar o boletim. Verifique a internet e tente de novo.', 7000); }
}
/* ---------- impressão ---------- */
const folha = (a, s) => { const c = cfg(), r = resumo(a, s), ls = linhasBol(a, s); return h`<section class="folha"><header><img src="emblema.png" alt=""><div><b>Seminário Teológico Tabernáculo de Deus</b><span>Boletim do semestre ${s}</span></div></header>
  <div class="dados"><p><b>Aluno:</b> ${a.nome}</p><p><b>Matrícula:</b> ${a.mat || '–'}</p><p><b>Turma:</b> ${a.turma}</p>${a.cpf ? h`<p><b>CPF:</b> ${a.cpf}</p>` : ''}${a.nasc ? h`<p><b>Nascimento:</b> ${dbr(a.nasc)}</p>` : ''}</div>
  <table><thead><tr><th>Disciplina</th><th>Professor</th><th>Prova</th><th>Recup.</th><th>Final</th><th>Faltas</th><th>Presença</th><th>Situação</th></tr></thead><tbody>${ls.map(l => h`<tr><td>${l.nome}</td><td>${l.prof}</td><td>${nt(l.prova)}</td><td>${nt(l.rec)}</td><td><b>${nt(l.fim)}</b></td><td>${l.f}</td><td>${l.pr}</td><td>${l.st[0]}</td></tr>`)}</tbody></table>
  <p class="tot"><b>Média geral:</b> ${nt(r.media)} &nbsp; <b>Presença:</b> ${r.pres == null ? '–' : r.pres + '%'}</p><p class="reg">Média para aprovação: ${nt(c.media)}. Presença mínima: ${c.presenca}%.</p>
  <footer><div>${c.responsavel || cru('&nbsp;')}<span>Responsável pelo seminário</span></div><div>${dbr(hoje())}<span>Data de emissão</span></div></footer></section>`; };
async function imprime(ids, s) {
  const l = ids.map(id => ({ ...D.alunos[id], id })).filter(a => linhasBol(a, s).length); if (!l.length) { aviso(`Não há disciplinas no semestre ${s} para imprimir.`); return false; }
  pinta($('#papel'), l.map(a => folha(a, s))); await Promise.all([...document.querySelectorAll('#papel img')].map(i => i.decode().catch(() => {}))); $('#aviso').textContent = ''; window.print(); return true;
}
const pares = (l, n) => Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, i * n + n));
/* Folha de presença: até 20 aulas por página, e depois o registro das aulas */
async function diario(id) {
  const d = { ...D.disciplinas[id], id }, as = aulasDe(id).map((a, i) => ({ ...a, n: i + 1 })), al = [...lista('alunos').filter(a => a.turma === d.turma && (a.situacao || 'Ativo') === 'Ativo' || as.some(x => x.faltas?.[a.id]))].sort(porNome), c = cfg(), pr = D.professores[d.prof]?.nome || '';
  if (!al.length) return aviso('Não há alunos nesta turma para imprimir.');
  const topo = t => h`<header><img src="emblema.png" alt=""><div><b>Seminário Teológico Tabernáculo de Deus</b><span>${t}</span></div></header><div class="dados"><p>${d.nome}</p><p><b>Turma:</b> ${d.turma}</p><p><b>Semestre:</b> ${d.semestre}</p><p><b>Professor:</b> ${pr || '–'}</p><p><b>Aulas dadas:</b> ${as.length} de ${d.aulas}</p></div>`;
  const ps = pares(as, 20);
  pinta($('#papel'), [...ps.map((p, i) => h`<section class="folha deitada">${topo('Folha de presença' + (ps.length > 1 ? `, parte ${i + 1} de ${ps.length}` : ''))}<table class="pres"><thead><tr><th>Aluno</th>${p.map(a => h`<th>${dbr(a.data).slice(0, 5)}</th>`)}<th>Faltas</th><th>Just.</th><th>Presença</th></tr></thead><tbody>${al.map(a => { const f = faltas(id, a.id), j = as.filter(x => x.faltas?.[a.id]?.j).length; return h`<tr><td>${a.nome}</td>${p.map(x => { const y = x.faltas?.[a.id]; return h`<td>${y ? h`<b>${y.j ? 'J' : 'F'}</b>` : 'P'}</td>`; })}<td>${as.filter(x => x.faltas?.[a.id] && !x.faltas[a.id].j).length}</td><td>${j}</td><td>${Math.round(100 * (as.length - f) / as.length)}%</td></tr>`; })}</tbody></table><p class="reg">P: presente. F: falta. J: falta justificada com atestado${c.abona ? ', não conta no limite' : ', conta no limite'}. Faltas, justificadas e presença somam todas as aulas dadas. Limite de faltas: ${limite(d)}.</p><footer><div>${pr || cru('&nbsp;')}<span>Professor</span></div><div>${c.responsavel || cru('&nbsp;')}<span>Responsável pelo seminário</span></div></footer></section>`),
  h`<section class="folha deitada">${topo('Registro das aulas')}<table class="conteudo"><thead><tr><th style="width:5%">Aula</th><th style="width:10%">Data</th><th style="width:25%">Tema</th><th style="width:38%">Conteúdo ensinado</th><th>Tarefa</th></tr></thead><tbody>${as.map(a => h`<tr><td>${a.n}</td><td>${dbr(a.data)}</td><td>${a.tema || '–'}</td><td style="white-space:pre-line">${a.conteudo || '–'}</td><td>${a.tarefa || '–'}</td></tr>`)}</tbody></table></section>`]);
  await Promise.all([...document.querySelectorAll('#papel img')].map(i => i.decode().catch(() => {}))); $('#aviso').textContent = ''; window.print();
}
function abreBoletins() {
  const tm = turmas(), ss = [...new Set(lista('disciplinas').map(d => d.semestre))].sort().reverse(); if (!ss.length) return aviso('Cadastre as disciplinas antes de imprimir os boletins.'); S.modal = { t: 'bol' };
  pinta($('#modal'), h`<div class="fundo"><form class="card" data-f="bol" role="dialog" aria-modal="true" aria-label="Imprimir boletins"><h2>Imprimir boletins</h2><p class="sub">Sai uma folha por aluno ativo. Na tela de impressão, também dá para salvar tudo em um PDF.</p><div class="cp"><label class="f">Turma<select name="turma">${opc([['', 'Todas as turmas'], ...tm.map(t => [t, 'Turma ' + t])], S.turma)}</select></label><label class="f">Semestre<select name="sem">${opc(ss, cfg().semestre)}</select></label></div><div class="row" style="justify-content:flex-end"><button type="button" class="b2" data-a="fecha">Cancelar</button><button class="b">Imprimir</button></div></form></div>`);
}

/* ---------- foto ---------- */
const poeFoto = f => { const m = $('#modal form'); $('[name=foto]', m).value = f; S.modal.dr.foto = f; pinta($('#fotop'), avA({ nome: $('[name=nome]', m).value || '+', foto: f }, 'gr')); $('[data-a=tirafoto]', m).hidden = !f; };
async function miniatura(f) { const b = await createImageBitmap(f), l = Math.min(b.width, b.height), c = document.createElement('canvas'); c.width = c.height = 240; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 240, 240); x.drawImage(b, (b.width - l) / 2, (b.height - l) / 3, l, l, 0, 0, 240, 240); return c.toDataURL('image/jpeg', .8); }

/* ---------- importação ---------- */
const modelo = () => salvaArq('modelo-alunos.csv', '\ufeff' + ['Nome completo', 'CPF', 'RG', 'Data de nascimento', 'Telefone', 'E-mail', 'Endereço', 'Cidade', 'Turma', 'Nome do pai', 'Nome da mãe', 'Igreja', 'Pastor', 'Observações'].join(';') + '\r\n');
function preparaImp() {
  const { abas, aba, cab, map, turma } = S.imp, ls = abas[aba].linhas.slice(cab + 1), ja = lista('alunos'), k = { cpf: new Map(ja.filter(a => a.cpf).map(a => [a.cpf, a])), nome: new Map(ja.map(a => [IMPORTA.norm(a.nome), a])) }, r = { novos: [], tem: [], cpf: [], rep: 0 }, vi = new Set();
  for (const l of ls) {
    const v = c => map[c] == null ? '' : String(l[map[c]] ?? '').trim(), nome = v('nome').replace(/\s+/g, ' '); if (!nome || !/[a-zà-ú]/i.test(nome)) continue;
    const a = { nome }; for (const [c] of IMPORTA.CAMPOS) if (!['nome', 'cpf', 'nasc', 'entrada', 'valor', 'venc', 'turma', 'civil', 'email'].includes(c) && v(c)) a[c] = v(c);
    for (const c of ['nasc', 'entrada']) { const d = map[c] == null ? '' : IMPORTA.data(l[map[c]]); if (d) a[c] = d; }
    let n = v('cpf').replace(/\D/g, ''); if (n) { n = n.padStart(11, '0'); if (cpfOk(n)) a.cpf = n.replace(/(...)(...)(...)(..)/, '$1.$2.$3-$4'); else r.cpf.push(nome); }
    if (/^\S+@\S+\.\S+$/.test(v('email'))) a.email = v('email'); const vl = typeof l[map.valor] === 'number' ? l[map.valor] : dinheiro(v('valor')); if (vl) a.valor = vl; const dv = Number(v('venc')); if (dv >= 1 && dv <= 28) a.venc = String(dv);
    const cv = IMPORTA.norm(v('civil')), cs = [['solteir', 'Solteiro(a)'], ['casad', 'Casado(a)'], ['divorc', 'Divorciado(a)'], ['viuv', 'Viúvo(a)']].find(x => cv.startsWith(x[0])); if (cs) a.civil = cs[1];
    a.turma = (v('turma') || turma).replace(/^turma\s+/i, '').toUpperCase(); const ch = a.cpf || IMPORTA.norm(nome); if (vi.has(ch)) { r.rep++; continue; } vi.add(ch);
    const e = (a.cpf && k.cpf.get(a.cpf)) || (() => { const x = k.nome.get(IMPORTA.norm(nome)); return x && !(x.cpf && a.cpf && x.cpf !== a.cpf) ? x : null; })(); e ? r.tem.push([e, a]) : r.novos.push(a);
  }
  return r;
}
function abreImporta() {
  S.modal = { t: 'imp' }; const i = S.imp;
  if (!i) return pinta($('#modal'), h`<div class="fundo"><form class="card" role="dialog" aria-modal="true" aria-label="Importar alunos"><h2>Importar alunos do Excel</h2><p class="sub">Escolha a planilha. Antes de salvar, você confere as colunas e quantos alunos vão entrar. O arquivo é lido neste aparelho e não é enviado a lugar nenhum.</p><label class="b arq">Escolher planilha<input type="file" id="plan" accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"></label><p class="sm" id="erro" role="alert" style="color:var(--rt)"></p><div class="hd"><button type="button" class="bx" data-a="modelo">Baixar um modelo</button><button type="button" class="b2" data-a="fecha">Cancelar</button></div></form></div>`);
  const L = i.abas[i.aba].linhas, cab = L[i.cab], cols = Array.from({ length: Math.max(...L.slice(0, 50).map(l => l.length)) }, (_, j) => [j, String(cab[j] || `Coluna ${j + 1}`).slice(0, 40)]), r = preparaImp(), semT = !turmaOk(r), pr = [...r.novos, ...r.tem.map(x => x[1])].slice(0, 3), y = $('#modal .fundo')?.scrollTop || 0;
  pinta($('#modal'), h`<div class="fundo"><form class="card" data-f="imp" role="dialog" aria-modal="true" aria-label="Conferir importação"><h2>Conferir antes de importar</h2>
  ${i.abas.length > 1 ? h`<label class="f">Aba da planilha<select data-i="aba">${opc(i.abas.map((a, j) => [j, a.nome]), i.aba)}</select></label>` : ''}
  <div class="warn" style="display:block"><b>${r.novos.length} ${r.novos.length === 1 ? 'aluno novo' : 'alunos novos'}</b>${r.tem.length ? `, ${r.tem.length} já ${r.tem.length === 1 ? 'cadastrado' : 'cadastrados'}` : ''}${r.rep ? `, ${r.rep} ${r.rep === 1 ? 'repetido' : 'repetidos'} na planilha` : ''}.${r.cpf.length ? h`<div style="margin-top:6px">CPF inválido, vai ficar em branco: ${r.cpf.slice(0, 5).join(', ')}${r.cpf.length > 5 ? ` e mais ${r.cpf.length - 5}` : ''}.</div>` : ''}</div>
  ${pr.length ? h`<div><p class="sm" style="margin-bottom:4px">Como vão entrar os primeiros:</p>${pr.map(a => h`<div class="li"><b>${a.nome}</b><div class="sm">${[a.turma ? 'Turma ' + a.turma : 'sem turma', a.cpf, a.nasc && 'nasc. ' + dbr(a.nasc), a.tel, a.igreja].filter(Boolean).join(', ')}</div></div>`)}</div>` : h`<p class="sub">Não encontrei nomes. Escolha abaixo qual coluna tem o nome do aluno.</p>`}
  ${i.map.turma == null || semT ? h`<label class="f">Turma de quem está sem turma na planilha<input data-i="turma" list="lt2" placeholder="A" value="${i.turma}"><datalist id="lt2">${turmas().map(t => h`<option value="${t}">`)}</datalist></label>` : ''}
  ${r.tem.length ? h`<label class="p" style="min-height:44px;cursor:pointer"><input type="checkbox" data-i="completa" ${cru(i.completa ? 'checked' : '')}><span>Completar os campos vazios de quem já está cadastrado</span></label>` : ''}
  <details ${cru(i.aberto || i.map.nome == null ? 'open' : '')}><summary>Conferir as colunas</summary><div class="cp" style="margin-top:12px">${[...IMPORTA.CAMPOS].sort((a, b) => (b[0] === 'nome') - (a[0] === 'nome')).map(([c, t]) => h`<label class="f">${t}<select data-i="col" data-c="${c}">${opc([['', 'Não importar'], ...cols], i.map[c] ?? '')}</select></label>`)}</div></details>
  <p class="sm" id="erro" role="alert" style="color:var(--rt)"></p><div class="row" style="justify-content:flex-end"><button type="button" class="b2" data-a="fecha">Cancelar</button><button class="b" ${cru(r.novos.length || (i.completa && r.tem.length) ? '' : 'disabled')}>Importar</button></div></form></div>`); $('#modal .fundo').scrollTop = y;
}
const turmaOk = r => r.novos.every(a => a.turma);
async function fazImporta() {
  const r = preparaImp(); if (!turmaOk(r)) { $('#erro').textContent = 'Informe a turma de quem está sem turma.'; return $('[data-i=turma]')?.focus(); }
  let m = proxMat(); const pre = m.slice(0, 5); let n = Number(m.slice(5)); const ops = r.novos.map(a => ['alunos', null, { situacao: 'Ativo', entrada: hoje(), ...a, mat: a.mat || `${pre}${String(n++).padStart(3, '0')}` }]);
  if (S.imp.completa) for (const [e, a] of r.tem) { const { id, ...x } = e; const y = { ...x }; for (const c in a) if (!y[c]) y[c] = a[c]; if (JSON.stringify(y) !== JSON.stringify(x)) ops.push(['alunos', id, y]); }
  S.modal = null; S.imp = null; $('#modal').innerHTML = ''; if (await emLote(ops, 'Importando:')) aviso(`Importação concluída: ${r.novos.length} ${r.novos.length === 1 ? 'aluno novo' : 'alunos novos'}.`, 6000);
}
function csv() { const c = [['Matrícula', 'mat'], ['Nome', 'nome'], ['CPF', 'cpf'], ['RG', 'rg'], ['Nascimento', 'nasc'], ['Telefone', 'tel'], ['E-mail', 'email'], ['Endereço', 'end'], ['Cidade', 'cidade'], ['Turma', 'turma'], ['Nome do pai', 'pai'], ['Nome da mãe', 'mae'], ['Igreja', 'igreja'], ['Pastor', 'pastor'], ['Situação', 'situacao']], q = v => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; }; return salvaArq(`alunos-${hoje()}.csv`, '\ufeff' + [c.map(x => q(x[0])).join(';'), ...lista('alunos').sort(porNome).map(a => c.map(x => q(x[1] === 'nasc' ? (a.nasc ? dbr(a.nasc) : '') : a[x[1]])).join(';'))].join('\r\n')); }
async function emLote(ops, txt) { S.ocupado = true; let n = 0; try { for (const [c, id, d] of ops) { for (let t = 0; ; t++) { try { d ? await grava(c, id, d) : await apaga(c, id); break; } catch (e) { if (t > 3 || !['resource_exhausted', 'unavailable'].includes(e.code)) throw e; await espera(1500 * (t + 1)); } } aviso(`${txt} ${++n} de ${ops.length}`); } return true; } catch (e) { console.error(e); aviso(`Parou em ${n} de ${ops.length}. Tente de novo.`, 8000); return false; } finally { S.ocupado = false; render(true); } }
function exemplo() {
  const s = cfg().semestre, H = new Date(), dd = n => { const d = new Date(H.getFullYear(), H.getMonth(), H.getDate() - n); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; }, o = [], m = hoje().slice(0, 7), w = H.getDay();
  [['ex-p1', 'Marcos Andrade'], ['ex-p2', 'Helena Duarte']].forEach(([i, nome]) => o.push(['professores', i, { nome }]));
  [['ex-d1', 'Homilética', 'ex-p1', w, 20], ['ex-d2', 'Teologia Sistemática I', 'ex-p1', (w + 2) % 7, 30], ['ex-d3', 'Introdução ao Novo Testamento', 'ex-p2', (w + 4) % 7, 16]].forEach(([i, nome, prof, di, aulas]) => o.push(['disciplinas', i, { nome, prof, turma: 'A', semestre: s, dia: String(di), hora: '19:30', aulas, qn: 1 }]));
  const N = ['Ana Beatriz Lima', 'Carlos Eduardo Souza', 'Débora Nascimento', 'Elias Ferreira', 'Joana Martins', 'Lucas Pereira'];
  N.forEach((nome, k) => o.push(['alunos', 'ex-a' + k, { nome, turma: 'A', mat: `EX-00${k + 1}`, situacao: 'Ativo', entrada: dd(120), valor: 100, venc: k % 2 ? 5 : 28, obs: 'Aluno fictício' }]));
  const f = { 0: ['ex-a5'], 1: ['ex-a3', 'ex-a5'], 2: ['ex-a5', 'ex-a2'], 3: ['ex-a5', 'ex-a3'], 4: ['ex-a0', 'ex-a5'], 5: ['ex-a3'], 6: ['ex-a3'] }, tm = ['O que é homilética', 'O chamado para pregar', 'Escolha do texto', 'Contexto do texto', 'O tema do sermão', 'A introdução', 'Divisões do sermão'];
  tm.forEach((tema, k) => o.push(['aulas', 'ex-h' + k, { disc: 'ex-d1', data: dd(7 * (7 - k)), tema, conteudo: '', tarefa: '', faltas: Object.fromEntries(f[k].map(i => [i, k === 4 && i === 'ex-a0' ? { j: true } : {}])) }]));
  ['A revelação de Deus', 'Os atributos de Deus'].forEach((tema, k) => o.push(['aulas', 'ex-t' + k, { disc: 'ex-d2', data: dd(12 - 7 * k), tema, conteudo: '', tarefa: '', faltas: {} }]));
  const n = (...x) => Object.fromEntries(x.map(([k, p, r]) => ['ex-a' + k, { p: [p], r: r || '' }]));
  o.push(['notas', 'ex-d1', { n: n([0, '8,5'], [1, '7,5'], [2, '6,5'], [4, '9,7'], [5, '6,0', '7,5']) }], ['notas', 'ex-d3', { n: n([0, '6,4'], [1, '8,0']) }]);
  [0, 1, 4].forEach(k => o.push(['mens', `${m}_ex-a${k}`, { aluno: 'ex-a' + k, mes: m, data: dd(1), valor: 100, forma: 'InfinitePay' }])); return o;
}

/* ---------- ações ---------- */
let conf2 = null; const duasVezes = (b, k, t) => { if (conf2 === k) { conf2 = null; return true; } conf2 = k; const o = b.textContent; b.textContent = t; setTimeout(() => { if (conf2 === k) conf2 = null; if (b.isConnected) b.textContent = o; }, 4000); return false; };
const A = {
  nav: b => vai(b.dataset.v), ficha: b => vai('aluno', { id: b.dataset.id }), modal: b => abreModal(b.dataset.t, b.dataset.id), fecha,
  novaaula: b => novaAula(b.dataset.id), verdisc: b => vai('chamada', { disc: b.dataset.id }), vernotas: b => vai('notas', { disc: b.dataset.id }),
  abreaula: b => { const a = D.aulas[b.dataset.id]; vai('chamada', { disc: a.disc, aula: { tema: '', conteudo: '', tarefa: '', ...structuredClone(a), faltas: structuredClone(a.faltas || {}), id: b.dataset.id, sujo: false } }); },
  fechaaula: () => vai('chamada', { disc: S.aula?.disc }),
  falta: b => { const f = S.aula.faltas, i = b.dataset.id; f[i] ? delete f[i] : f[i] = {}; S.aula.sujo = true; render(true); $(`[data-a=falta][data-id="${CSS.escape(i)}"]`)?.focus(); },
  tiraat: b => { const x = S.aula.faltas[b.dataset.id]; delete x.at; S.aula.sujo = true; render(true); },
  async salvaaula(b) {
    const { id, sujo, ...d } = S.aula; if (!d.data) return aviso('Escolha a data da aula.'); if (S.envia) return aviso('Espere o atestado terminar de subir.');
    if (!id && aulasDe(d.disc).some(a => a.data === d.data) && !duasVezes(b, 'dup' + d.data, 'Já há aula nesta data. Salvar mesmo assim?')) return;
    b.disabled = true; try { await grava('aulas', id, { ...d, em: new Date().toISOString(), por: uid }); S.aula = null; aviso('Aula salva.'); render(true); } catch (e) { b.disabled = false; falhou(e); }
  },
  async apagaaula(b) { if (!duasVezes(b, 'aula', 'Tocar de novo para excluir')) return; try { await apaga('aulas', b.dataset.id); S.aula = null; aviso('Aula excluída.'); render(true); } catch (e) { falhou(e); } },
  async salvanotas(b) {
    const { disc, n } = S.notas; if (daTurma({ ...D.disciplinas[disc] }).some(a => notasDe(disc, a.id, n).ruim)) return aviso('Há nota fora de 0 a 10. Corrija antes de salvar.');
    b.disabled = true; try { await grava('notas', disc, { n: { ...(D.notas[disc]?.n || {}), ...n }, em: new Date().toISOString(), por: uid }); S.notas = null; aviso('Notas salvas.'); render(true); } catch (e) { b.disabled = false; falhou(e); }
  },
  async exclui(b) { const { t, id } = S.modal, f = F[t]({ ...D[{ aluno: 'alunos', prof: 'professores', disc: 'disciplinas' }[t]][id], id }); if (f.trava) { $('#erro').textContent = f.trava; return; } if (!duasVezes(b, 'ex' + id, 'Tocar de novo para excluir')) return; try { await apaga(f.col, id); if (S.v === 'aluno') S.v = 'alunos'; fecha(); aviso('Excluído.'); } catch (e) { falhou(e); } },
  async desfaz(b) { if (!duasVezes(b, b.dataset.id, 'Confirmar?')) return; try { await apaga('mens', b.dataset.id); render(true); } catch (e) { falhou(e); } },
  tema: () => { TEMA.troca(); document.querySelectorAll('.tema').forEach(b => { b.outerHTML = val(btTema()); }); $('.tema')?.focus(); },
  sinc: () => { const e = N.estado().st; if (e === 'demo') return vai('ajustes'); if (e === 'entrar') { if (sujo()) return aviso('Salve o que está aberto antes de reconectar.'); return N.entrar(); } N.sincroniza(); },
  sair: b => { if (N.estado().pend && !N.ehDemo()) return aviso('Há mudanças que ainda não foram para o Drive. Espere aparecer "Salvo no Drive" antes de sair.', 7000); if (duasVezes(b, 'sair', 'Tocar de novo para sair')) N.sair(); },
  entrar: () => N.entrar(), demo: () => { N.demo(); liga(); if (!lista('alunos').length) A.exemplo(); },
  async veratestado(b) { aviso('Abrindo o atestado…', 30000); try { const f = await N.anexo(b.dataset.id), u = URL.createObjectURL(f); aviso(''); if (f.type.startsWith('image/')) pinta($('#modal'), h`<div class="fundo"><form class="card" role="dialog" aria-modal="true" aria-label="Atestado"><img class="ver" src="${u}" alt="Atestado do aluno"><button type="button" class="b2" data-a="fecha">Fechar</button></form></div>`); else N.baixa('atestado.pdf', f); } catch (e) { aviso(e.code === 'entrar' ? 'Reconecte ao Google para ver o atestado.' : 'Não consegui abrir o atestado. Verifique a internet.', 7000); } },
  backup, csv, boletim: b => boletim(b.dataset.id, b.dataset.s),
  imprime: b => imprime([b.dataset.id], b.dataset.s || cfg().semestre), boletins: () => abreBoletins(), importar: () => { S.imp = null; abreImporta(); }, modelo: () => modelo(),
  diario: b => diario(b.dataset.id),
  tirafoto: b => { poeFoto(''); b.hidden = true; },
  exemplo: async () => { if (await emLote(exemplo(), 'Carregando exemplo:')) aviso('Exemplo carregado.'); },
  limpaex: async b => { if (!duasVezes(b, 'limpa', 'Tocar de novo para apagar')) return; const o = []; for (const c of COL) for (const i of Object.keys(D[c])) if (i.includes('ex-') || String(D[c][i].disc).startsWith('ex-')) o.push([c, i, null]); if (await emLote(o, 'Apagando exemplo:')) aviso('Exemplo apagado.'); },
  restaurar: async () => { const d = S.rest.dados, o = []; for (const c of COL) for (const [i, x] of Object.entries(d[c] || {})) o.push([c, i, x]); if (await emLote(o, 'Restaurando:')) { S.rest = null; render(true); aviso('Backup restaurado.'); } }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; if (b.tagName === 'A') e.preventDefault(); A[b.dataset.a]?.(b); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && S.modal) fecha(); });
const dinheiro = s => { const t = String(s || '').replace(/[^\d,.]/g, ''); return Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t) || 0; };
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, d = Object.fromEntries([...new FormData(f)].map(([k, v]) => [k, String(v).trim()])), bt = $('button.b', f);
  try {
    if (f.dataset.f === 'imp') return await fazImporta();
    if (f.dataset.f === 'bol') { const al = lista('alunos').filter(a => (a.situacao || 'Ativo') === 'Ativo' && (!d.turma || a.turma === d.turma)).sort(porNome); fecha(); return await imprime(al.map(a => a.id), d.sem); }
    if (f.dataset.f === 'cfg') { const m = nota(d.media); if (!(m > 0)) return aviso('A média precisa ser um número de 0 a 10.'); await grava('config', 'geral', { ...cfg(), ...d, media: m, presenca: Number(d.presenca), valor: dinheiro(d.valor), venc: Number(d.venc), abona: !!d.abona }); aviso('Regras salvas.'); render(true); }
    if (f.dataset.f === 'modal') {
      const { t, id } = S.modal, col = { aluno: 'alunos', prof: 'professores', disc: 'disciplinas', pag: 'mens' }[t], erro = x => { $('#erro').textContent = x; };
      if (d.cpf && !cpfOk(d.cpf)) return erro('Este CPF não é válido. Confira os números.');
      if (d.cpf && lista(col).some(x => x.id !== id && x.cpf === d.cpf)) return erro('Já existe um cadastro com este CPF.');
      if (d.turma) d.turma = d.turma.replace(/^turma\s+/i, '').toUpperCase();
      if ('valor' in d) d.valor = dinheiro(d.valor) || ''; if (t === 'disc') { d.aulas = Number(d.aulas); d.qn = Number(d.qn); } if (t === 'pag') { d.aluno = id.slice(8); d.mes = id.slice(0, 7); d.por = uid; }
      bt.disabled = true; await grava(col, id, { ...(id ? D[col][id] : {}), ...d }); fecha(); aviso(t === 'pag' ? 'Pagamento registrado.' : 'Cadastro salvo.');
    }
  } catch (x) { console.error(x); bt.disabled = false; falhou(x); }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'busca') { S.busca = t.value; filtra(); }
  if (t.name === 'cpf') { const n = t.value.replace(/\D/g, '').slice(0, 11); t.value = n.slice(0, 3) + (n.length > 3 ? '.' + n.slice(3, 6) : '') + (n.length > 6 ? '.' + n.slice(6, 9) : '') + (n.length > 9 ? '-' + n.slice(9) : ''); }
  if (S.modal?.dr && t.name) { S.modal.dr[t.name] = t.value; dicaLimite(); }
  if (t.dataset.e) { S.aula[t.dataset.e] = t.value; S.aula.sujo = true; }
  if (t.dataset.n != null) { const tr = t.closest('tr'), id = tr.dataset.al, x = S.notas.n[id] ||= { p: [], r: '' }; x.p ||= []; t.dataset.n === 'r' ? x.r = t.value : x.p[t.dataset.n] = t.value; for (let i = 0; i < x.p.length; i++) x.p[i] ??= ''; S.notas.sujo = true; const n = notasDe(S.notas.disc, id, S.notas.n); $('.fim', tr).textContent = nt(n.fim); pinta($('.sit', tr), pil(...situacao(S.notas.disc, id, S.notas.n))); $('[data-n=r]', tr).hidden = !n.rec && !Number.isNaN(nota(x.r)); }
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'fturma') { S.turma = t.value; filtra(); } if (t.id === 'fsit') { S.sit = t.value; filtra(); }
  if (t.id === 'mes' && t.value) { S.mes = t.value; render(true); }
  if (t.id === 'seldisc') { const v = t.value; if (S.notas?.sujo) { t.value = S.disc; return aviso('Salve as notas antes de trocar de disciplina.'); } S.disc = v; S.notas = null; render(true); }
  if (t.dataset.j) { S.aula.faltas[t.dataset.j] = t.checked ? { ...S.aula.faltas[t.dataset.j], j: true } : {}; S.aula.sujo = true; render(true); }
  if (t.dataset.at && t.files[0]) { const id = t.dataset.at, au = S.aula; S.envia = true; aviso('Enviando o atestado…', 60000); try { const at = await N.anexa(t.files[0]); if (au.faltas[id]) { au.faltas[id] = { j: true, at }; au.sujo = true; } aviso('Atestado anexado. Falta salvar a aula.'); } catch (x) { aviso(x.code === 'grande' ? 'O arquivo passa de 15 MB. Use um menor.' : x.code === 'entrar' ? 'Salve a aula e reconecte ao Google para anexar.' : 'Não consegui enviar o atestado. Tente de novo.', 8000); } S.envia = false; render(true); }
  if (t.id === 'foto' && t.files[0]) { try { poeFoto(await miniatura(t.files[0])); } catch { aviso('Não consegui abrir essa foto. Use uma imagem JPG ou PNG.', 6000); } }
  if (t.id === 'plan' && t.files[0]) { try { const abas = await IMPORTA.le(t.files[0]), cab = IMPORTA.cabecalho(abas[0].linhas); S.imp = { abas, aba: 0, cab, map: IMPORTA.mapa(abas[0].linhas[cab]), turma: '', completa: false }; abreImporta(); } catch (x) { console.error(x); $('#erro').textContent = x.code === 'antigo' ? 'Este é o formato antigo (.xls). No Excel, use Salvar como e escolha Pasta de Trabalho do Excel (.xlsx).' : x.code === 'vazio' ? 'A planilha está vazia.' : x.code === 'grande' ? 'O arquivo passa de 10 MB.' : 'Não consegui ler este arquivo. Use .xlsx ou .csv, sem senha.'; t.value = ''; } }
  if (t.dataset.i && S.imp) { const i = S.imp, k = t.dataset.i; if (k === 'aba') { const L = i.abas[t.value].linhas, c = IMPORTA.cabecalho(L); Object.assign(i, { aba: Number(t.value), cab: c, map: IMPORTA.mapa(L[c]) }); } if (k === 'col') { t.value === '' ? delete i.map[t.dataset.c] : i.map[t.dataset.c] = Number(t.value); i.aberto = true; } if (k === 'turma') i.turma = t.value.trim(); if (k === 'completa') i.completa = t.checked; abreImporta(); }
  if (t.id === 'restaura' && t.files[0]) { try { const j = JSON.parse(await t.files[0].text()); if (j.app !== 'gestao-seminario') throw 0; S.rest = { em: j.em, dados: j.dados, n: COL.reduce((s, c) => s + Object.keys(j.dados[c] || {}).length, 0) }; render(true); } catch { aviso('Este arquivo não é um backup do seminário.', 6000); } }
});
document.addEventListener('focusout', () => setTimeout(() => { if (pend) render(); }, 60));
addEventListener('hashchange', () => { const v = location.hash.slice(1); if (V[v] && v !== S.v && v !== 'aluno') vai(v); });

/* ---------- início ---------- */
let ligado = false;
function liga() {
  db = N.db; uid = N.conta().email; const v = location.hash.slice(1); if (V[v] && v !== 'aluno') S.v = v; if (ligado) return; ligado = true;
  for (const c of COL) db.collection(c).onSnapshot(s => { D[c] = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); chegou[c] = true; if (!s.metadata.fromCache) conf[c] = true; render(); });
}
(async () => {
  N.aoMudar(pintaSt);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  const r = await N.inicia(); if (r.espera) return;
  if (r.entrar) return portao('Secretaria', r.msg || (N.temCliente() ? 'Entre com a conta Google do seminário. Os dados ficam só no Google Drive dessa conta.' : 'A entrada com o Google ainda não foi ligada. Por enquanto, veja a demonstração.'), h`<div class="cx">${N.temCliente() ? h`<button class="b" data-a="entrar">Entrar com o Google</button>` : ''}<button class="b2" data-a="demo">Ver demonstração</button><p class="sm" style="text-align:center">A demonstração usa pessoas fictícias e não sai deste aparelho.</p><p class="sm" style="text-align:center"><a href="privacidade.html">Política de privacidade</a></p></div>`);
  liga(); if (r.msg) aviso(r.msg, 7000);
})();
}
