// Volta da janela do Google: entrega o acesso à Gaveta que abriu a janela e fecha.
(() => {
  const p = new URLSearchParams(location.hash.slice(1) || location.search.slice(1)), m = { tipo: 'prumo-drive', state: p.get('state'), token: p.get('access_token'), expira: +p.get('expires_in') || 3600, erro: p.get('error') };
  history.replaceState(null, '', location.pathname);
  let entregue = false;
  try { if (window.opener && !window.opener.closed) { window.opener.postMessage(m, location.origin); entregue = true; } } catch { /* sem opener */ }
  if (!entregue) try { localStorage.setItem('prumo-drive-retorno', JSON.stringify(m)); } catch { /* sem armazenamento */ }
  document.getElementById('msg').textContent = m.erro ? 'O Google não liberou o acesso. Volte à Gaveta e tente de novo.' : 'Pronto. Pode voltar à Gaveta.';
  setTimeout(() => window.close(), 400);
})();
