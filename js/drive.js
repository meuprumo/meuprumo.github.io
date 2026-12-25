// Cópia automática no Google Drive da própria pessoa. Sem bibliotecas de fora: o acesso é pedido numa janela do Google
// (OAuth para apps de navegador) e o app só enxerga os arquivos que ele mesmo criou (escopo drive.file).
// O arquivo é o cofre como está no servidor, já cifrado no aparelho: o Google não consegue ler nada.
import { GOOGLE_CLIENT_ID } from './config.js';

const API = 'https://www.googleapis.com', ESCOPO = 'https://www.googleapis.com/auth/drive.file', NOME = 'Gaveta - cópia cifrada.json', RETORNO = 'prumo-drive-retorno';
let token = '', expira = 0, arquivo = '', timer = 0;
const ls = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* sem armazenamento */ } }, del: k => { try { localStorage.removeItem(k); } catch { /* idem */ } } };

export const driveConfigurado = () => !!GOOGLE_CLIENT_ID;
export const temAcesso = () => !!token && Date.now() < expira - 60000;
async function marca(email) { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('prumo-drive|' + String(email).trim().toLowerCase()))); return [...h.slice(0, 12)].map(b => b.toString(16).padStart(2, '0')).join(''); }
export async function ultimaCopia(email) { const v = ls.get('prumo-drive-em:' + await marca(email)); return v ? new Date(v) : null; }
export async function automatico(email, liga) { const k = 'prumo-drive-auto:' + await marca(email); if (liga !== undefined) ls.set(k, liga ? '1' : '0'); return ls.get(k) !== '0'; }

/** Abre a janela do Google. Precisa ser chamada logo depois de um toque, senão o navegador bloqueia a janela. */
export function pedirAcesso(email) {
  return new Promise((ok, falha) => {
    const state = crypto.randomUUID(), u = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    u.search = new URLSearchParams({ client_id: GOOGLE_CLIENT_ID, redirect_uri: new URL('drive-retorno.html', location.href).href, response_type: 'token', scope: ESCOPO, state, include_granted_scopes: 'true', ...(email && { login_hint: email }) });
    ls.del(RETORNO);
    const w = open(u.href, 'prumo-drive', 'popup,width=480,height=680');
    if (!w) return falha(new Error('O navegador bloqueou a janela do Google. Permita janelas da Gaveta e tente de novo.'));
    let feito = false;
    const fim = m => {
      if (feito || m?.tipo !== 'prumo-drive' || m.state !== state) return;
      feito = true; removeEventListener('message', porMsg); removeEventListener('storage', porArmazem); clearInterval(vigia); ls.del(RETORNO);
      if (m.erro || !m.token) return falha(new Error(m.erro === 'access_denied' ? 'Você não liberou o acesso ao Google Drive.' : 'O Google não liberou o acesso. Tente de novo.'));
      token = m.token; expira = Date.now() + Math.min(3600, m.expira || 3600) * 1000; ok();
    };
    const porMsg = e => { if (e.origin === location.origin) fim(e.data); };
    const porArmazem = e => { if (e.key === RETORNO && e.newValue) try { fim(JSON.parse(e.newValue)); } catch { /* ignora */ } };
    addEventListener('message', porMsg); addEventListener('storage', porArmazem);
    const ini = Date.now(), vigia = setInterval(() => { // no app instalado a janela pode não avisar pelo opener: confere o armazenamento
      const v = ls.get(RETORNO); if (v) try { fim(JSON.parse(v)); } catch { /* ignora */ }
      if (!feito && Date.now() - ini > 5 * 60000) { feito = true; clearInterval(vigia); removeEventListener('message', porMsg); removeEventListener('storage', porArmazem); falha(new Error('O tempo para liberar o Google Drive acabou. Tente de novo.')); }
    }, 800);
  });
}

async function api(caminho, op = {}) {
  let r; try { r = await fetch(API + caminho, { ...op, headers: { Authorization: 'Bearer ' + token, ...op.headers } }); } catch { throw new Error('Sem conexão com o Google Drive. Verifique a internet.'); }
  if (r.status === 401 || r.status === 403 && /insufficient|scope/i.test(await r.clone().text())) { token = ''; throw new Error('O acesso ao Google Drive expirou. Toque para liberar de novo.'); }
  return r;
}
async function acha(tag) {
  const q = `appProperties has { key='prumo' and value='${tag}' } and trashed=false`;
  const r = await api('/drive/v3/files?' + new URLSearchParams({ q, fields: 'files(id,modifiedTime)', orderBy: 'modifiedTime desc', pageSize: '1', spaces: 'drive' }));
  if (!r.ok) throw new Error('Não consegui procurar a cópia no Google Drive.');
  return (await r.json()).files?.[0] || null;
}
/** Grava a cópia: atualiza o mesmo arquivo (o Drive guarda as versões anteriores) ou cria um novo. */
export async function enviarCopia(copia) {
  if (!temAcesso()) throw new Error('Libere o acesso ao Google Drive primeiro.');
  const tag = await marca(copia.email), corpo = JSON.stringify(copia);
  let id = arquivo || (await acha(tag))?.id || '';
  if (id) { const r = await api(`/upload/drive/v3/files/${encodeURIComponent(id)}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: corpo }); if (r.status === 404) id = ''; else if (!r.ok) throw new Error(`O Google Drive recusou a cópia (erro ${r.status}).`); }
  if (!id) {
    const b = 'prumo' + crypto.randomUUID().replace(/-/g, ''), meta = { name: NOME, mimeType: 'application/json', description: 'Cópia cifrada da Gaveta. Abre com a senha da conta ou com a chave de recuperação.', appProperties: { prumo: tag } };
    const r = await api('/upload/drive/v3/files?uploadType=multipart&fields=id', { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${b}` }, body: `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${corpo}\r\n--${b}--` });
    if (!r.ok) throw new Error(`O Google Drive recusou a cópia (erro ${r.status}).`);
    id = (await r.json()).id;
  }
  arquivo = id; ls.set('prumo-drive-em:' + tag, new Date().toISOString());
}
export async function baixarCopia(email) {
  if (!temAcesso()) throw new Error('Libere o acesso ao Google Drive primeiro.');
  const f = await acha(await marca(email)); if (!f) throw new Error('Não achei nenhuma cópia da Gaveta desta conta no seu Google Drive.');
  const r = await api(`/drive/v3/files/${encodeURIComponent(f.id)}?alt=media`); if (!r.ok) throw new Error('Não consegui baixar a cópia do Google Drive.');
  return r.json();
}
/** Depois de cada gravação, com o acesso liberado e a cópia automática ligada, atualiza o Drive (no máximo a cada 2 minutos). */
export function agendar(session, aoTerminar) {
  if (!driveConfigurado() || !temAcesso()) return;
  clearTimeout(timer);
  timer = setTimeout(async () => {
    try { if (!session.email || !await automatico(session.email)) return; await enviarCopia(await session.vaultCopy()); aoTerminar?.(); }
    catch (e) { aoTerminar?.(e); }
  }, 120000);
}
export function esquecer() { token = ''; expira = 0; arquivo = ''; clearTimeout(timer); }
