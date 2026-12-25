// Navegação no celular (barra de baixo, botão +, editar, arrastar, desfazer, voltar) num DOM simulado com jsdom.
// jsdom não faz parte do app: se não estiver instalado, este teste é pulado. Para rodar: npm i --no-save jsdom (ou JSDOM_DIR=pasta-com-node_modules).
import test from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';

const req = createRequire(import.meta.url);
let JSDOM; for (const p of ['jsdom', process.env.JSDOM_DIR && process.env.JSDOM_DIR + '/node_modules/jsdom'].filter(Boolean)) { try { ({ JSDOM } = req(p)); break; } catch {} }

test('navegação e gestos no celular', { skip: !JSDOM && 'jsdom não instalado', timeout: 120000 }, async () => {
  const dom = new JSDOM('<!doctype html><html><head><meta name="theme-color" content="#1D3B35"></head><body><div id="app"></div><div id="toast" role="status"></div></body></html>', { url: 'https://minhagaveta.github.io/', pretendToBeVisual: true });
  const st = globalThis.setTimeout, w = dom.window, sleep = ms => new Promise(r => st(r, ms));
  globalThis.setTimeout = (f, ms, ...a) => { const t = st(f, ms, ...a); t.unref?.(); return t; }; // o cadeado de 10 minutos do app não segura o teste
  // O que o navegador do celular tem e o jsdom não.
  w.matchMedia = q => ({ matches: /coarse/.test(q), addEventListener() {}, removeEventListener() {} });
  let rolou = [], y = 0; w.scrollTo = (a, b) => { rolou.push(typeof a === 'object' ? a.top : b); }; Object.defineProperty(w, 'scrollY', { get: () => y });
  w.HTMLDialogElement.prototype.showModal ||= function () { this.open = true; };
  w.HTMLDialogElement.prototype.close = function (v) { if (!this.open) return; if (v !== undefined) this.returnValue = v; this.open = false; this.dispatchEvent(new w.Event('close')); };
  w.navigator.vibrate = () => true;
  for (const k of ['window', 'document', 'location', 'history', 'localStorage', 'sessionStorage', 'navigator', 'FormData', 'HTMLElement', 'Node', 'getComputedStyle', 'matchMedia', 'scrollTo', 'requestAnimationFrame', 'MessageEvent'])
    Object.defineProperty(globalThis, k, { value: k === 'window' ? w : w[k], configurable: true, writable: true });
  for (const k of ['scrollY', 'innerWidth', 'innerHeight']) Object.defineProperty(globalThis, k, { get: () => w[k], configurable: true });
  Object.defineProperty(globalThis, 'top', { value: w, configurable: true }); Object.defineProperty(globalThis, 'self', { value: w, configurable: true });
  globalThis.addEventListener = w.addEventListener.bind(w); globalThis.removeEventListener = w.removeEventListener.bind(w);

  // Supabase simulado.
  let vault = null;
  globalThis.fetch = async (url, o = {}) => {
    if (/^exemplos\//.test(url)) return new Response(readFileSync(new URL('../' + url, import.meta.url)));
    const u = new URL(url), d = o.body ? JSON.parse(o.body) : {}, j = (status, x) => new Response(x === undefined ? '' : JSON.stringify(x), { status });
    if (u.pathname === '/auth/v1/signup' || u.pathname === '/auth/v1/token') return j(200, { access_token: 't', refresh_token: 'r', expires_in: 3600, user: { id: 'u1', email: d.email } });
    if (u.pathname.startsWith('/auth/v1/')) return j(200, {});
    if (u.pathname === '/rest/v1/vaults') { if (o.method === 'POST') { vault = { payload: d.payload, rev: 1 }; return j(201); } if (!o.method || o.method === 'GET') return j(200, vault ? [vault] : []); vault = { payload: d.payload, rev: d.rev }; return j(200, [{ rev: d.rev }]); }
    return j(404, {});
  };

  await import('../js/app.js');
  const $ = s => w.document.querySelector(s), $$ = s => [...w.document.querySelectorAll(s)];
  const espera = async (fn, msg, ms = 60000) => { const t0 = Date.now(); while (!fn()) { if (Date.now() - t0 > ms) assert.fail('demorou: ' + msg); await sleep(20); } if (process.env.DBG) console.error('ok:', msg); };
  const clica = el => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
  const envia = f => f.dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  const preenche = (el, v) => { el.value = v; el.dispatchEvent(new w.Event('input', { bubbles: true })); el.dispatchEvent(new w.Event('change', { bubbles: true })); };
  const dialogo = () => $$('dialog').filter(d => d.open).at(-1);
  const botao = (raiz, txt) => [...raiz.querySelectorAll('button')].find(b => b.textContent.trim() === txt);
  const dedo = (el, tipo, x) => { const e = new w.MouseEvent('pointer' + tipo, { bubbles: true, clientX: x, clientY: 300 }); Object.defineProperty(e, 'pointerType', { value: 'touch' }); el.dispatchEvent(e); };
  const arrasta = async (el, de, ate) => { dedo(el, 'down', de); for (let i = 1; i <= 4; i++) dedo(el, 'move', de + (ate - de) * i / 4); dedo(el, 'up', ate); await sleep(220); };

  // Criar conta e carregar dados fictícios.
  clica(botao($('.abas'), 'Criar conta'));
  const f = $('form'); preenche(f.querySelector('[name=email]'), 'cel@exemplo.com'); preenche(f.querySelector('[name=nova]'), 'uma frase bem longa 1'); preenche(f.querySelector('[name=repete]'), 'uma frase bem longa 1'); envia(f);
  await espera(() => dialogo()?.querySelector('.chave'), 'chave de recuperação'); envia(dialogo().querySelector('form'));
  await espera(() => $('main h1'), 'tela inicial'); dialogo()?.close();
  clica(botao($('main'), 'Explorar com dados fictícios')); await espera(() => $('.resumo'), 'resumo com dados fictícios'); dialogo()?.close();

  // 1. Barra de baixo: Início, Lançamentos, +, Planejar e Mais.
  const base = () => $('nav.base'), rotulo = e => e.querySelector(':scope > span')?.textContent ?? e.getAttribute('aria-label').split(':')[0], item = n => [...base().children].find(e => rotulo(e) === n), atual = () => rotulo(base().querySelector('[aria-current]'));
  assert.deepEqual([...base().children].map(rotulo), ['Início', 'Lançamentos', 'Lançar', 'Planejar', 'Mais']);
  assert.equal(atual(), 'Início');
  // 6. Selo de salvamento no topo.
  assert.match($('#status-topo').textContent, /Salv/);

  // 4. Deslizar o resumo para a direita volta um mês.
  const mes0 = $('#mes').value; await arrasta($('.resumo'), 100, 260); assert.notEqual($('#mes').value, mes0, 'o mês mudou'); assert.ok($('#mes').value < mes0, 'foi para o mês anterior');
  await arrasta($('.resumo'), 260, 100); assert.equal($('#mes').value, mes0, 'voltou para o mês seguinte');

  // 2. Botão +: abre a folha com os atalhos; Saída abre o lançamento; Desfazer tira o que entrou.
  clica($('.base .lancar')); const folha = dialogo(); assert.ok(folha.classList.contains('folha-baixo'));
  assert.deepEqual([...folha.querySelectorAll('.atalho')].map(b => b.textContent), ['Entrada', 'Saída', 'Falar', 'Importar', 'Contas']);
  clica(botao(folha, 'Saída')); assert.ok(!folha.open, 'a folha fechou');
  const nt = dialogo(); preenche(nt.querySelector('[name=desc]'), 'Café da esquina'); preenche(nt.querySelector('[name=v]'), '8,50'); envia(nt.querySelector('form')); await espera(() => !nt.open, 'incluir');
  const app = (await import('../js/app.js')).app, total = () => app.state.tx.length, n0 = total();
  assert.ok(app.state.tx.some(x => x.desc === 'Café da esquina')); assert.match($('#toast').textContent, /Incluído: Café da esquina/);
  clica(botao($('#toast'), 'Desfazer')); assert.ok(!app.state.tx.some(x => x.desc === 'Café da esquina'), 'desfez a inclusão'); assert.equal(total(), n0 - 1);

  // 3. Lançamentos: tocar abre para editar.
  clica(item('Lançamentos')); w.location.hash = 'lancamentos'; await espera(() => $('main h1')?.textContent === 'Lançamentos', 'tela de lançamentos');
  assert.equal(atual(), 'Lançamentos');
  const primeiro = () => $('tbody button.abre'), desc1 = primeiro().firstChild.textContent;
  clica(primeiro()); const ed = dialogo(); assert.equal(ed.querySelector('h2').textContent, 'Editar lançamento'); assert.equal(ed.querySelector('[name=desc]').value, desc1);
  preenche(ed.querySelector('[name=v]'), '123,45'); preenche(ed.querySelector('[name=desc]'), desc1 + ' editado'); envia(ed.querySelector('form')); await espera(() => !ed.open, 'salvar edição');
  const alvo = app.state.tx.filter(x => x.desc === desc1 + ' editado'); assert.equal(alvo.length, 1); assert.equal(Math.abs(alvo[0].amount), 12345); assert.match($('#toast').textContent, /salvo/i);
  // Excluir pela janela de edição, com Desfazer.
  const n1 = total(); clica(primeiro()); clica(botao(dialogo(), 'Excluir lançamento')); assert.equal(total(), n1 - 1); assert.match($('#toast').textContent, /Excluído/);
  clica(botao($('#toast'), 'Desfazer')); assert.equal(total(), n1, 'desfez a exclusão');
  // Arrastar a linha para a esquerda exclui; arrastar pouco não exclui.
  await arrasta($('tbody tr'), 300, 260); assert.equal(total(), n1, 'arraste curto não exclui');
  await arrasta($('tbody tr'), 300, 120); assert.equal(total(), n1 - 1, 'arraste longo exclui'); clica(botao($('#toast'), 'Desfazer')); assert.equal(total(), n1);

  // 5. Voltar: fecha o menu antes de sair da tela e devolve a rolagem da lista.
  clica(item('Mais')); assert.ok($('#app').classList.contains('aberto')); assert.equal(w.history.state?.menu, 1);
  w.history.back(); await espera(() => !$('#app').classList.contains('aberto'), 'menu fechou no voltar'); assert.equal($('main h1').textContent, 'Lançamentos', 'continuou na mesma tela');
  y = 640; clica(item('Planejar')); w.location.hash = 'plano'; await espera(() => $('main h1')?.textContent !== 'Lançamentos', 'foi para Planejar');
  y = 0; rolou = []; w.history.back(); await espera(() => $('main h1')?.textContent === 'Lançamentos', 'voltou para Lançamentos'); assert.equal(rolou.at(-1), 640, 'voltou para o mesmo ponto da lista');
  // Item do menu substitui a entrada do menu no histórico: o voltar não reabre o menu.
  clica(item('Mais')); clica($$('#menu a').find(a => a.textContent.startsWith('Carteira')));
  assert.equal($('main h1').textContent, 'Carteira'); assert.ok(!$('#app').classList.contains('aberto')); assert.equal(atual(), 'Mais');
  w.history.back(); await espera(() => $('main h1')?.textContent === 'Lançamentos', 'voltar depois do menu'); assert.ok(!$('#app').classList.contains('aberto'));
  // Nada da navegação nova ficou fora do CSS.
  const css = readFileSync(new URL('../css/app.css', import.meta.url), 'utf8'); for (const c of ['.base', '.lancar', 'folha-baixo', 'status-topo', 'tr.apagar', '.so-toque']) assert.ok(css.includes(c), c);
  w.close(); globalThis.setTimeout = st;
});
