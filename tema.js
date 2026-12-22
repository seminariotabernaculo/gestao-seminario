/* O sistema não abre dentro da página de outro site (evita cliques enganados). */
if (window.self !== window.top) { document.documentElement.style.display = 'none'; window.stop(); throw new Error('Abra o sistema direto no navegador.'); }
/* Claro ou escuro, à escolha de quem usa. Fica guardado neste aparelho; começa no claro. */
window.TEMA = (() => {
  const K = 'seminario.tema', r = document.documentElement;
  let t = 'light'; try { if (localStorage.getItem(K) === 'dark') t = 'dark'; } catch { /* sem armazenamento */ }
  const poe = () => { r.dataset.theme = t; document.querySelector('meta[name=theme-color]').content = t === 'dark' ? '#1B1B1A' : '#FFFFFF'; };
  poe();
  addEventListener('storage', e => { if (e.key === K) { t = e.newValue === 'dark' ? 'dark' : 'light'; poe(); } });
  return { escuro: () => t === 'dark', troca() { t = t === 'dark' ? 'light' : 'dark'; try { localStorage.setItem(K, t); } catch { /* só nesta visita */ } poe(); } };
})();
