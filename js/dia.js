// Dia a dia: contas a vencer, lançar falando e os atalhos da Visão geral.
import { h, brl, dia, plural, toast, campo, janela, confirmar, icone } from './ui.js';
import { parseMoney } from './parsers.js';
import { SPECIAL, RECEITA, uid } from './state.js';
import { classify } from './finance.js';
import * as P from './plano.js';

const cab = (t, ...a) => h('div', { class: 'cab' }, h('h1', null, t), a.some(Boolean) && h('div', { class: 'acoes' }, a.filter(Boolean)));
const folha = (t, ...k) => h('section', { class: 'folha pilha' }, t && h('h2', null, t), k);
const reais = c => c ? (c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '';
const opcoesCentro = (s, v, vazio) => [vazio && h('option', { value: '' }, vazio), h('optgroup', { label: 'Centros de custo' }, s.centers.map(c => h('option', { value: c.id, selected: c.id === v }, c.name))), h('optgroup', { label: 'Fora dos gastos' }, SPECIAL.map(c => h('option', { value: c.id, selected: c.id === v }, c.name)))];

/* ---------- Contas a vencer ---------- */
const QUANDO = { atrasada: v => `Venceu em ${dia(v.due)}`, hoje: () => 'Vence hoje', breve: v => `Vence em ${plural(v.dias, 'dia', 'dias')} (${dia(v.due)})`, futura: v => `Vence em ${dia(v.due)}`, paga: v => `Paga. Próxima em ${dia(v.due)}` };
export const pendentes = s => P.vencimentos(s.bills).filter(v => v.estado === 'atrasada' || v.estado === 'hoje');

/** Avisos para a Visão geral: atrasadas, de hoje e as que vencem em até 3 dias. */
export function avisosContas(app) {
  const vs = P.vencimentos(app.state.bills).filter(v => v.estado === 'atrasada' || v.estado === 'hoje' || (v.estado === 'breve' && v.dias <= 3));
  if (!vs.length) return [];
  const ir = () => app.ir('contas');
  if (vs.length > 3) return [[`${plural(vs.length, 'conta precisa', 'contas precisam')} de atenção: ${vs.filter(v => v.estado === 'atrasada').length} atrasada(s) e ${vs.filter(v => v.estado !== 'atrasada').length} vencendo até ${dia(vs.at(-1).due)}.`, 'Ver contas', ir]];
  return vs.map(v => [`${v.bill.name}${v.bill.amount ? ` (${brl(v.bill.amount)})` : ''}: ${QUANDO[v.estado](v).toLowerCase()}.`, 'Ver contas', ir]);
}

function editarConta(app, b) {
  const s = app.state, mensal = !b || b.kind === 'mensal';
  const dia = h('div', { class: 'grade' }, campo('Dia do vencimento', h('input', { name: 'dia', type: 'number', min: 1, max: 31, inputmode: 'numeric', value: b?.day || '', placeholder: '10' }), 'Nos meses mais curtos, vale o último dia.'));
  const data = h('div', { class: 'grade', hidden: mensal || null }, campo('Data do vencimento', h('input', { name: 'data', type: 'date', value: b?.date || '' })));
  dia.hidden = !mensal;
  const tipo = h('div', { class: 'opcoes', onchange: e => { const m = e.target.value === 'mensal'; dia.hidden = !m; data.hidden = m; } },
    h('label', null, h('input', { type: 'radio', name: 'tipo', value: 'mensal', checked: mensal }), 'Todo mês, como aluguel, luz e internet'),
    h('label', null, h('input', { type: 'radio', name: 'tipo', value: 'unica', checked: !mensal }), 'Uma vez só, como IPVA ou um boleto'));
  return janela(b ? 'Editar conta' : 'Nova conta a vencer', h('div', { class: 'pilha' },
    campo('Nome', h('input', { name: 'n', required: true, maxlength: 60, value: b?.name || '', placeholder: 'Ex.: Conta de luz' })),
    h('fieldset', null, h('legend', null, 'Repete?'), tipo), dia, data,
    h('div', { class: 'grade' }, campo('Valor (opcional)', h('input', { name: 'v', inputmode: 'decimal', autocomplete: 'off', placeholder: '0,00', value: reais(b?.amount) }), 'Deixe em branco se muda todo mês.'), campo('Centro de custo (opcional)', h('select', { name: 'cat' }, opcoesCentro(s, b?.cat || '', 'Nenhum'))))),
    { ok: b ? 'Salvar' : 'Incluir', onOk: f => {
      const nome = String(f.get('n')).trim().slice(0, 60); if (!nome) throw new Error('Informe o nome da conta.');
      const kind = f.get('tipo') === 'unica' ? 'unica' : 'mensal', d = +f.get('dia'), dt = f.get('data');
      if (kind === 'mensal' && !(Number.isInteger(d) && d >= 1 && d <= 31)) throw new Error('Informe o dia do vencimento, de 1 a 31.');
      if (kind === 'unica' && !/^\d{4}-\d{2}-\d{2}$/.test(dt)) throw new Error('Informe a data do vencimento.');
      const v = String(f.get('v') || '').trim() ? parseMoney(f.get('v')) : 0; if (v == null || v < 0) throw new Error('Informe o valor como 138,15, ou deixe em branco.');
      const n = { id: b?.id || uid(), name: nome, amount: v || 0, kind, day: kind === 'mensal' ? d : 1, date: kind === 'unica' ? dt : '', cat: s.centers.some(c => c.id === f.get('cat')) ? f.get('cat') : '', paid: b?.paid || [] };
      if (b) Object.assign(b, n); else if (s.bills.length >= 100) throw new Error('O limite é de 100 contas.'); else s.bills.push(n);
      app.salvar(); toast(b ? 'Conta atualizada.' : 'Conta incluída.');
    } });
}

function contas(app, t) {
  const s = app.state, vs = P.vencimentos(s.bills);
  const novo = h('button', { class: 'bt pri', onclick: () => editarConta(app) }, 'Nova conta');
  if (!vs.length) return [cab(t), folha(null, h('div', { class: 'vazio' }, h('p', null, 'Cadastre as contas que vencem todo mês, como aluguel, luz e internet. A Gaveta avisa na Visão geral quando estiverem perto de vencer.'), novo))];
  const marca = v => { const b = v.bill; b.paid = b.paid.includes(v.ref) ? b.paid.filter(m => m !== v.ref) : [...b.paid, v.ref].sort(); app.salvar(); toast(b.paid.includes(v.ref) ? `${b.name} marcada como paga.` : 'Marcação desfeita.'); };
  const desmarca = b => { const ult = [...b.paid].sort().at(-1); if (!ult) return; b.paid = b.paid.filter(m => m !== ult); app.salvar(); toast('Marcação desfeita.'); };
  const atencao = vs.filter(v => v.estado === 'atrasada' || v.estado === 'hoje'), mes = vs.filter(v => v.estado !== 'paga' && v.due.slice(0, 7) === P.hojeLocal().slice(0, 7)).reduce((a, v) => a + v.bill.amount, 0);
  return [cab(t, novo), h('div', { class: 'pilha' },
    folha(null, h('p', { class: 'frase' }, atencao.length ? `${plural(atencao.length, 'conta precisa', 'contas precisam')} de atenção hoje.` : 'Nenhuma conta atrasada.'), mes > 0 && h('p', { class: 'mudo' }, `Ainda faltam ${brl(mes)} em contas com valor definido neste mês.`)),
    folha('Suas contas', h('ul', { class: 'pilha j' }, vs.map(v => h('li', { class: 'conta ' + v.estado },
      h('div', { class: 'linha' }, h('strong', null, v.bill.name), h('span', { class: 'chip ' + v.estado }, QUANDO[v.estado](v)), v.bill.amount > 0 && h('span', { class: 'empurra num' }, brl(v.bill.amount))),
      h('div', { class: 'linha acoes-conta' },
        v.estado !== 'paga' ? h('button', { class: 'bt', onclick: () => marca(v) }, 'Marcar como paga') : h('button', { class: 'bt txt', onclick: () => desmarca(v.bill) }, 'Desfazer pagamento'),
        h('a', { class: 'bt txt', href: P.linkAgenda(v.bill, v.due), target: '_blank', rel: 'noopener noreferrer' }, 'Lembrete na agenda'),
        h('button', { class: 'bt txt', 'aria-label': `Editar ${v.bill.name}`, onclick: () => editarConta(app, v.bill) }, 'Editar'),
        h('button', { class: 'bt txt perigo', 'aria-label': `Excluir ${v.bill.name}`, onclick: async () => { if (await confirmar(`Excluir ${v.bill.name}`, 'A conta sai da lista. Seus lançamentos não mudam.', 'Excluir')) { s.bills = s.bills.filter(x => x !== v.bill); app.salvar(); } } }, 'Excluir')))))),
    h('p', { class: 'mudo peq' }, 'O aviso aparece na Visão geral quando você abre o app. Para ser avisado no celular mesmo com o app fechado, toque em Lembrete na agenda: o Google Agenda cria o lembrete, que repete todo mês nas contas mensais. Só o nome da conta vai para a agenda.'))];
}

/* ---------- Lançar falando ---------- */
export function lancarFalando(app) {
  const s = app.state, SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const texto = h('textarea', { name: 'fala', id: 'fala', rows: 3, maxlength: 1000, placeholder: 'Ex.: gastei 68 no mercado, paguei 90 de internet e recebi 1.275 de um freela' });
  const status = h('p', { class: 'mudo peq', 'aria-live': 'polite' }, SR ? 'Toque no microfone e fale do seu jeito. Depois confira a lista.' : 'Este navegador não reconhece voz. Escreva a frase e toque em Ler frase.');
  const lista = h('div', { class: 'pilha j' }); let itens = [];
  const ler = () => {
    itens = P.lerFala(texto.value).map(x => ({ ...x, ...classify(x.desc, x.amount, s.rules), ok: true }));
    lista.replaceChildren(...(itens.length ? [h('p', null, h('strong', null, plural(itens.length, 'lançamento', 'lançamentos')), ' para revisar')] : texto.value.trim() ? [h('p', { class: 'nota aviso' }, 'Não achei valores na frase. Fale o valor em número, como "gastei 68 no mercado".')] : []), ...itens.map((it, i) => h('div', { class: 'fala-item' },
      h('label', { class: 'marca-linha' }, h('input', { type: 'checkbox', checked: true, onchange: e => { it.ok = e.target.checked; } }), h('span', null, h('strong', null, it.desc), h('small', { class: 'mudo' }, ` ${dia(it.date)}`))),
      h('span', { class: 'num ' + (it.amount > 0 ? 'pos' : '') }, (it.amount > 0 ? '+ ' : '− ') + brl(Math.abs(it.amount))),
      h('select', { 'aria-label': `Centro de custo de ${it.desc}`, onchange: e => { it.cat = e.target.value; it.review = false; } }, opcoesCentro(s, it.cat)))));
  };
  let rec = null, ouvindo = false;
  const mic = SR && h('button', { type: 'button', class: 'mic', 'aria-pressed': 'false', 'aria-label': 'Falar', onclick: () => {
    if (ouvindo) { rec?.stop(); return; }
    rec = new SR(); rec.lang = 'pt-BR'; rec.interimResults = true; rec.continuous = false; const antes = texto.value.trim();
    rec.onresult = e => { texto.value = [antes, [...e.results].map(r => r[0].transcript).join(' ')].filter(Boolean).join(', '); };
    rec.onerror = e => { status.textContent = e.error === 'not-allowed' ? 'O Chrome não liberou o microfone. Libere nas permissões do site e tente de novo.' : e.error === 'no-speech' ? 'Não ouvi nada. Toque e fale de novo.' : 'Não consegui ouvir. Tente de novo ou escreva a frase.'; };
    rec.onend = () => { ouvindo = false; mic.setAttribute('aria-pressed', 'false'); mic.classList.remove('on'); if (texto.value.trim()) { status.textContent = 'Confira a lista. Toque no microfone para falar mais.'; ler(); } };
    try { rec.start(); ouvindo = true; mic.setAttribute('aria-pressed', 'true'); mic.classList.add('on'); status.textContent = 'Ouvindo… fale naturalmente.'; } catch { status.textContent = 'Não consegui ligar o microfone.'; }
  } }, icone('mic'));
  janela('Lançar falando', h('div', { class: 'pilha' }, mic && h('div', { class: 'mic-area' }, mic), status, campo('Frase', texto), h('div', null, h('button', { type: 'button', class: 'bt', onclick: ler }, 'Ler frase')), lista,
    SR && h('p', { class: 'mudo peq' }, 'O reconhecimento de voz é do Chrome e passa o áudio pelo Google. Se preferir, escreva a frase.')),
    { ok: 'Incluir lançamentos', onOk: () => {
      rec?.abort?.(); if (!itens.length) ler(); const sel = itens.filter(i => i.ok); if (!sel.length) throw new Error('Não há lançamentos marcados para incluir.');
      for (const i of sel) s.tx.push({ id: uid(), date: i.date, desc: i.desc.slice(0, 300), amount: i.amount, cat: i.amount > 0 && i.cat === 'outros' ? RECEITA : i.cat, account: 'Manual', fitid: '', importId: '', review: false, manual: true });
      app.mes = sel[0].date.slice(0, 7); app.salvar(); toast(`${plural(sel.length, 'lançamento incluído', 'lançamentos incluídos')}.`);
    } }).then(() => rec?.abort?.());
}

/** Atalhos da Visão geral. */
/** Os atalhos de lançar, usados na Visão geral e no botão + da barra de baixo. */
export const listaAtalhos = (app, novoTx) => [['Entrada', 'entrada', () => novoTx(app, 'in')], ['Saída', 'saida', () => novoTx(app, 'out')], ['Falar', 'mic', () => lancarFalando(app)], ['Importar', 'importar', () => app.ir('importar')], ['Contas', 'sino', () => app.ir('contas')]];
export const botoesAtalho = (app, novoTx, antes) => listaAtalhos(app, novoTx).map(([n, ic, f]) => h('button', { type: 'button', class: 'atalho', onclick: () => { antes?.(); f(); } }, h('span', { class: 'atalho-ic ' + ic }, icone(ic)), n));
export const atalhos = (app, novoTx) => h('div', { class: 'atalhos nao-print' }, botoesAtalho(app, novoTx));

export const DIA = { contas: ['Contas a vencer', contas] };
