/* Lê planilhas .xlsx e .csv no próprio aparelho e reconhece as colunas da ficha do aluno. */
window.IMPORTA = (() => {
  const erro = c => Object.assign(new Error(c), { code: c });
  const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  async function zip(buf) {
    const v = new DataView(buf); let e = buf.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw erro('formato');
    const n = v.getUint16(e + 10, true), m = {}; let p = v.getUint32(e + 16, true);
    for (let i = 0; i < n; i++) { const nl = v.getUint16(p + 28, true); m[new TextDecoder().decode(new Uint8Array(buf, p + 46, nl))] = { k: v.getUint16(p + 10, true), t: v.getUint32(p + 20, true), o: v.getUint32(p + 42, true) }; p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true); }
    return async nome => { const f = m[nome]; if (!f) return null; const i = f.o + 30 + v.getUint16(f.o + 26, true) + v.getUint16(f.o + 28, true), b = new Blob([new Uint8Array(buf, i, f.t)]); const x = f.k === 8 ? b.stream().pipeThrough(new DecompressionStream('deflate-raw')) : b.stream(); return new DOMParser().parseFromString(await new Response(x).text(), 'application/xml'); };
  }
  const T = (d, t) => [...d.getElementsByTagNameNS('*', t)];
  const texto = n => T(n, 't').filter(x => x.parentNode.localName !== 'rPh').map(x => x.textContent).join('');
  async function xlsx(buf) {
    const le = await zip(buf), wb = await le('xl/workbook.xml'), rel = await le('xl/_rels/workbook.xml.rels'); if (!wb || !rel) throw erro('formato');
    const alvo = Object.fromEntries(T(rel, 'Relationship').map(r => [r.getAttribute('Id'), r.getAttribute('Target')])), ss = await le('xl/sharedStrings.xml'), S = ss ? T(ss, 'si').map(texto) : [], abas = [];
    for (const s of T(wb, 'sheet')) {
      const id = [...s.attributes].find(a => a.localName === 'id' && a.name !== 'sheetId')?.value, t = alvo[id]; if (!t) continue;
      const d = await le(t.startsWith('/') ? t.slice(1) : 'xl/' + t); if (!d) continue;
      const linhas = T(d, 'row').slice(0, 5001).map(r => { const l = []; for (const c of T(r, 'c')) { const ref = (c.getAttribute('r') || '').replace(/\d/g, ''); let j = 0; for (const x of ref) j = j * 26 + x.charCodeAt(0) - 64; j = ref ? j - 1 : l.length; const k = c.getAttribute('t'), val = T(c, 'v')[0]?.textContent ?? ''; l[j] = k === 's' ? S[val] ?? '' : k === 'inlineStr' ? texto(c) : k === 'str' || k === 'b' || k === 'e' ? val : val === '' ? '' : Number(val); } return Array.from(l, x => x ?? ''); }).filter(l => l.some(x => x !== ''));
      if (linhas.length) abas.push({ nome: s.getAttribute('name') || 'Planilha', linhas });
    }
    return abas;
  }
  function csv(buf) {
    let t = new TextDecoder('utf-8').decode(buf); if (t.includes('\uFFFD')) t = new TextDecoder('windows-1252').decode(buf); t = t.replace(/^\uFEFF/, '');
    const c1 = t.split(/\r?\n/)[0], sep = [';', '\t', ','].sort((a, b) => c1.split(b).length - c1.split(a).length)[0], ls = [[]]; let c = '', q = false;
    for (let i = 0; i < t.length; i++) { const x = t[i]; if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; } else if (x === '"' && !c) q = true; else if (x === sep) { ls.at(-1).push(c.trim()); c = ''; } else if (x === '\n') { ls.at(-1).push(c.trim()); c = ''; ls.push([]); } else if (x !== '\r') c += x; }
    ls.at(-1).push(c.trim()); return [{ nome: 'Arquivo', linhas: ls.filter(l => l.some(Boolean)).slice(0, 5001) }];
  }
  async function le(f) {
    if (f.size > 10e6) throw erro('grande'); const buf = await f.arrayBuffer(), a = new Uint8Array(buf.slice(0, 4));
    const abas = a[0] === 0x50 && a[1] === 0x4b ? await xlsx(buf) : a[0] === 0xd0 && a[1] === 0xcf ? (() => { throw erro('antigo'); })() : csv(buf); if (!abas.length) throw erro('vazio'); return abas;
  }
  /* campo, nome na tela, nomes que a coluna costuma ter (os mais específicos primeiro) */
  const CAMPOS = [['pai', 'Nome do pai', ['nome do pai', 'pai']], ['mae', 'Nome da mãe', ['nome da mae', 'mae']], ['pastor', 'Pastor', ['nome do pastor', 'pastor']], ['emerg', 'Contato de emergência', ['emergencia']], ['igreja', 'Igreja', ['igreja', 'congregacao']], ['cpf', 'CPF', ['cpf', 'c p f']], ['rg', 'RG', ['rg', 'r g', 'identidade']], ['nasc', 'Data de nascimento', ['nascimento', 'nasc']], ['entrada', 'Entrada no seminário', ['data de matricula', 'data da matricula', 'entrada', 'ingresso']], ['mat', 'Matrícula', ['matricula', 'codigo']], ['email', 'E-mail', ['e mail', 'email']], ['tel', 'Telefone', ['telefone', 'celular', 'whatsapp', 'fone', 'contato']], ['end', 'Endereço', ['endereco', 'rua']], ['cidade', 'Cidade', ['cidade', 'municipio']], ['turma', 'Turma', ['turma', 'classe', 'sala']], ['civil', 'Estado civil', ['estado civil']], ['escol', 'Escolaridade', ['escolaridade', 'formacao']], ['venc', 'Dia do vencimento', ['vencimento']], ['valor', 'Mensalidade', ['mensalidade', 'valor']], ['obs', 'Observações', ['observacao', 'observacoes', 'obs']], ['nome', 'Nome completo', ['nome completo', 'nome do aluno', 'nome', 'aluno', 'aluna', 'alunos']]];
  function mapa(cab) { const c = cab.map(norm), m = {}, uso = new Set(); const pega = (k, f) => { if (k in m) return; const i = c.findIndex((x, j) => x && !uso.has(j) && f(x)); if (i >= 0) { m[k] = i; uso.add(i); } }; for (const [k, , s] of CAMPOS) pega(k, x => s.includes(x)); for (const [k, , s] of CAMPOS) pega(k, x => s.some(y => ` ${x} `.includes(` ${y} `))); return m; }
  const cabecalho = ls => { let b = 0, n = 0; ls.slice(0, 15).forEach((l, i) => { const q = Object.keys(mapa(l)).length; if (q > n) { n = q; b = i; } }); return b; };
  function data(v) {
    if (v === '' || v == null) return ''; const p = n => String(n).padStart(2, '0'), ok = (a, m, d) => { const x = new Date(a, m - 1, d); return a > 1900 && a < 2101 && x.getMonth() === m - 1 && x.getDate() === d ? `${a}-${p(m)}-${p(d)}` : ''; };
    if (typeof v === 'number' || /^\d{5}(\.\d+)?$/.test(v)) { const x = new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(v)) * 864e5); return ok(x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate()); }
    let m = String(v).match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return ok(+m[1], +m[2], +m[3]);
    m = String(v).match(/^\s*(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2}|\d{4})\b/); if (!m) return ''; let a = +m[3]; if (a < 100) a += a > new Date().getFullYear() % 100 ? 1900 : 2000; return ok(a, +m[2], +m[1]);
  }
  return { le, mapa, cabecalho, data, norm, CAMPOS };
})();
