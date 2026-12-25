// Telas novas: Planejamento do mês, Ferramentas, Como usar, Sobre e o passo a passo do primeiro acesso.
import { h, brl, brl0, dec, pct, mesNome, plural, toast, campo, janela, confirmar, icone } from './ui.js';
import { parseMoney } from './parsers.js';
import { months, mesLocal } from './finance.js';
import { uid } from './state.js';
import * as P from './plano.js';

const cab = (t, ...a) => h('div', { class: 'cab' }, h('h1', null, t), a.some(Boolean) && h('div', { class: 'acoes' }, a.filter(Boolean)));
const folha = (t, ...k) => h('section', { class: 'folha pilha' }, t && h('h2', null, t), k);
const reais = c => c ? (c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '';
const dinheiro = (name, c, p = {}) => h('input', { name, inputmode: 'decimal', autocomplete: 'off', placeholder: '0,00', value: reais(c), ...p });
const lerValor = (v, rotulo) => { const s = String(v ?? '').trim(); if (!s) return 0; const n = parseMoney(s); if (n == null || n < 0) throw new Error(`${rotulo}: informe um valor como 1.250,00.`); return n; };
const nivel = n => h('span', { class: 'nivel', 'aria-label': ['', 'Pouco trabalho', 'Trabalho médio', 'Bastante trabalho'][n] }, [1, 2, 3].map(i => h('i', { class: i <= n ? 'on' : null })));
const anos = m => m < 12 ? plural(m, 'mês', 'meses') : `${plural(m, 'mês', 'meses')} (${dec(m / 12)} anos)`;
const mesesDados = s => months(s);

/* ---------- Figuras: como cada método divide o dinheiro ---------- */
function divisao(chave) {
  const seg = (w, cls, txt) => h('span', { class: 'seg ' + cls, style: { flexGrow: String(w) } }, txt);
  const fig = {
    kakebo: [seg(15, 'g6', 'meta'), seg(40, 'g1', 'sobrev.'), seg(22, 'g2', 'opcionais'), seg(12, 'g3', 'cultura'), seg(11, 'g4', 'extras')],
    r503020: [seg(50, 'g1', '50%'), seg(30, 'g2', '30%'), seg(20, 'g3', '20%')],
    basezero: [seg(30, 'g1', ''), seg(18, 'g2', ''), seg(14, 'g3', ''), seg(12, 'g4', ''), seg(10, 'g5', ''), seg(16, 'g6', 'poupar'), h('span', { class: 'zero' }, '= 0')],
    envelopes: null,
    potes: [seg(55, 'g1', '55%'), seg(10, 'g3', '10'), seg(10, 'g5', '10'), seg(10, 'g6', '10'), seg(10, 'g2', '10'), seg(5, 'g4', '5')],
  }[chave];
  if (chave === 'envelopes') return h('div', { class: 'envs', 'aria-hidden': 'true' }, [[70, 'g1'], [100, 'g2'], [35, 'g3'], [0, 'g4']].map(([v, c]) => h('span', { class: 'env' }, h('i', { class: c, style: { height: v + '%' } }))), h('span', { class: 'mudo peq' }, 'limite por categoria'));
  return h('div', { class: 'divisao', 'aria-hidden': 'true' }, fig);
}

/* ---------- Conteúdo de "Como funciona" ---------- */
const COMO = {
  kakebo: {
    ideia: ['Kakebo (ou kakeibo) quer dizer "livro de contas da casa" em japonês. A proposta é anotar os gastos com atenção e pensar sobre eles, mais do que cortar tudo.', 'No começo do mês você diz quanto quer poupar. O resto é o que dá para gastar, separado em quatro grupos: sobrevivência, opcionais, cultura e extras.', 'No fim do mês você responde quatro perguntas: quanto dinheiro tem, quanto queria poupar, quanto gastou e como pode melhorar.'],
    app: ['Defina a renda do mês e a meta de poupança em Ajustar renda e meta.', 'Confira em que grupo cada centro de custo entra. O app já sugere uma divisão.', 'Acompanhe semana a semana quanto saiu e quanto ainda cabe.', 'No fim do mês, responda as quatro perguntas e anote o que quer mudar.'],
    historia: 'Criado em 1904 por Motoko Hani, considerada a primeira jornalista mulher do Japão. Ela publicou o primeiro kakebo numa revista feminina para ajudar as donas de casa a controlar o orçamento da família. Mais de cem anos depois, o método segue em uso no Japão e ganhou o mundo com livros e cadernos próprios.',
  },
  r503020: {
    ideia: ['A renda depois dos impostos se divide em três partes: 50% para necessidades, 30% para desejos e 20% para o futuro.', 'Necessidades são as contas que você teria de pagar de qualquer jeito: moradia, mercado, transporte, saúde. Desejos são o que melhora a vida, mas daria para cortar. Os 20% vão para reserva, investimentos ou quitar dívidas.', 'Não precisa planejar cada categoria. Basta olhar se as três partes ficaram perto da regra.'],
    app: ['Confira quais centros de custo contam como necessidade e quais como desejo.', 'O app compara o mês com a regra e mostra onde passou.', 'O que sobra das receitas depois dos gastos conta como os 20%.'],
    historia: 'A regra ficou conhecida com o livro "All Your Worth" (2005), da professora de direito Elizabeth Warren, especialista em falências e mais tarde senadora nos Estados Unidos, escrito com a filha, Amelia Warren Tyagi. Elas buscavam uma divisão simples que funcionasse para famílias de qualquer renda.',
  },
  basezero: {
    ideia: ['Antes de o mês começar, cada real da renda recebe um destino: contas, mercado, lazer, poupança. Você distribui até sobrar zero para distribuir.', 'Zero não quer dizer gastar tudo. A poupança também é um destino e entra na conta.', 'Como nada fica solto, fica fácil ver onde o dinheiro está indo e o que dá para mudar.'],
    app: ['Toque em Distribuir a renda e dê um valor a cada centro de custo e à poupança.', 'O app mostra quanto falta distribuir até chegar a zero.', 'Durante o mês, compare o planejado com o que aconteceu em cada centro.'],
    historia: 'O orçamento base zero nasceu nas empresas. Peter Pyhrr o criou nos anos 1970, quando era gerente de contabilidade da Texas Instruments. Jimmy Carter adotou o método como governador da Geórgia, no orçamento de 1973, e depois o levou ao governo federal dos Estados Unidos. Nas finanças pessoais, a ideia é a mesma: começar do zero todo mês.',
  },
  envelopes: {
    ideia: ['Cada categoria que você quer controlar ganha um envelope com um limite para o mês.', 'Quando o envelope esvazia, os gastos daquele tipo param até o mês seguinte, ou você tira de outro envelope de propósito.', 'Diferente da base zero, você não precisa distribuir a renda toda: só põe limite onde costuma passar do ponto.'],
    app: ['Toque em Definir envelopes e dê um limite às categorias que quer controlar.', 'O app mostra quanto resta em cada envelope e avisa quando um esvazia.', 'Os outros gastos aparecem à parte, como fora dos envelopes.'],
    historia: 'É um dos jeitos mais antigos de organizar dinheiro: quando o salário era pago em espécie, muitas famílias separavam as notas em envelopes para o aluguel, a comida e as contas. O método voltou a ficar popular com o educador financeiro americano Dave Ramsey, que o recomenda para quem gasta mais do que gostaria com o cartão.',
  },
  potes: {
    ideia: ['A renda vai para seis potes, sempre nas mesmas proporções: 55% necessidades, 10% liberdade financeira, 10% educação, 10% poupança de longo prazo, 10% diversão e 5% doação.', 'O pote da liberdade financeira é para investimentos que um dia vão gerar renda. O de longo prazo é para metas grandes, como uma viagem ou a troca do carro.', 'O pote da diversão é para gastar sem culpa. A ideia é cuidar do futuro sem esquecer de viver hoje.'],
    app: ['Confira em que pote entra cada centro de custo. Crie centros como Doações, se quiser acompanhar esse pote.', 'O app mostra quanto cada pote deveria receber com a sua renda e quanto recebeu.', 'Os potes de liberdade financeira e de longo prazo são comparados com o que sobrou das receitas.'],
    historia: 'O sistema dos seis potes ficou conhecido com o livro "Os segredos da mente milionária" (2005), do autor e palestrante T. Harv Eker. Ele propõe separar o dinheiro em potes de verdade, ou em contas diferentes, assim que ele entra.',
  },
  dividas: {
    ideia: ['Quando há mais de uma dívida, você paga a parcela mínima de todas e coloca todo o dinheiro extra em uma só. Quando ela acaba, a parcela dela passa para a próxima.', 'Na bola de neve, você começa pela dívida de menor saldo. As vitórias rápidas ajudam a manter o ânimo.', 'Na avalanche, você começa pela dívida de juros mais altos. Costuma terminar antes e pagar menos juros.'],
    app: ['Cadastre cada dívida com o saldo, os juros ao mês e a parcela mínima.', 'Informe quanto consegue pagar a mais por mês, além das mínimas.', 'O app simula os dois jeitos e mostra o prazo, os juros e a ordem de quitação.'],
    historia: 'A bola de neve foi popularizada por Dave Ramsey, que defende começar pela menor dívida por causa do efeito na motivação. A avalanche é a resposta matemática: atacar primeiro o juro mais caro. Pesquisas sobre comportamento mostram que muita gente persiste mais com a bola de neve, mesmo pagando um pouco mais.',
  },
  semanas: {
    ideia: ['Na semana 1 você guarda R$ 1, na semana 2 guarda R$ 2, e assim até a semana 52. No fim do ano são R$ 1.378,00.', 'Dá para multiplicar o valor base, como R$ 5 por semana, que chega a R$ 6.890,00.', 'Também dá para fazer ao contrário, começando pela semana mais cara, quando o orçamento ainda está folgado.'],
    app: ['Escolha a data de início, o valor base e a ordem.', 'Marque cada semana em que guardou o valor.', 'O app mostra quanto já juntou, quanto falta e se alguma semana ficou para trás.'],
    historia: 'O desafio se espalhou pela internet na última década, sem um criador conhecido. A força dele está no começo leve: os valores crescem aos poucos, e o hábito de guardar se forma antes de pesar no bolso.',
  },
};

/** Exemplo interativo com os números da pessoa. Devolve o nó que se redesenha a cada mudança. */
function exemplo(app, chave) {
  const s = app.state, base = app.mes ? P.rendaBase(s, app.mes).valor : 0, inicial = base || 500000, area = h('div', { class: 'pilha j' });
  const renda = dinheiro('renda', inicial, { id: 'ex-renda', 'aria-label': 'Renda do exemplo' });
  const linhas = itens => h('ul', { class: 'ex-lista' }, itens.map(([n, v, c]) => h('li', null, h('i', { class: 'ponto ' + (c || 'g1') }), h('span', null, n), h('strong', { class: 'num' }, brl(v)))));
  const extra = h('div', { class: 'pilha j' });
  let slider = null, sel = null;
  if (chave === 'kakebo') slider = h('input', { type: 'range', min: 0, max: 40, step: 1, value: 10, id: 'ex-meta', 'aria-label': 'Meta de poupança em porcentagem' });
  if (chave === 'basezero') slider = h('input', { type: 'range', min: 0, max: 40, step: 1, value: 10, id: 'ex-poupar', 'aria-label': 'Quanto poupar, em porcentagem' });
  if (chave === 'envelopes') slider = h('input', { type: 'range', min: 0, max: 120, step: 5, value: 60, id: 'ex-gasto', 'aria-label': 'Quanto já saiu do envelope, em porcentagem' });
  if (chave === 'semanas') sel = h('select', { id: 'ex-base', 'aria-label': 'Valor base' }, [100, 200, 500, 1000].map(v => h('option', { value: v }, `${brl0(v)} por semana`)));
  const sugest = P.sugestaoPorCentro(s), nomes = Object.fromEntries(s.centers.map(c => [c.id, c.name]));
  const desenha = () => {
    let r; try { r = lerValor(renda.value, 'Renda') || 0; } catch { r = 0; }
    const v = +(slider?.value || 0), out = [];
    if (chave === 'kakebo') {
      const meta = Math.round(r * v / 100), livre = r - meta;
      out.push(h('p', null, `Com meta de ${v}%, você guarda ${brl(meta)} e pode gastar ${brl(livre)} no mês, cerca de ${brl(livre / 4.3)} por semana.`), linhas([['Meta de poupança', meta, 'g6'], ['Para os quatro grupos', livre, 'g1']]));
    } else if (chave === 'r503020') out.push(linhas([['Necessidades (50%)', r * .5, 'g1'], ['Desejos (30%)', r * .3, 'g2'], ['Poupar e investir (20%)', r * .2, 'g3']]));
    else if (chave === 'potes') out.push(linhas([['Necessidades (55%)', r * .55, 'g1'], ['Liberdade financeira (10%)', r * .1, 'g3'], ['Educação (10%)', r * .1, 'g5'], ['Longo prazo (10%)', r * .1, 'g6'], ['Diversão (10%)', r * .1, 'g2'], ['Doação (5%)', r * .05, 'g4']]));
    else if (chave === 'basezero') {
      const ids = Object.keys(sugest).length ? Object.entries(sugest).sort((a, b) => b[1] - a[1]).slice(0, 4) : [['moradia', r * .3], ['alimentacao', r * .2], ['transporte', r * .1], ['lazer', r * .08]];
      const poupar = Math.round(r * v / 100), soma = ids.reduce((a, [, x]) => a + x, 0) + poupar, falta = r - soma;
      out.push(linhas([...ids.map(([c, x], i) => [nomes[c] || c, x, 'g' + (i + 1)]), [`Poupar (${v}%)`, poupar, 'g6']]), h('p', { class: 'nota ' + (falta === 0 ? '' : falta > 0 ? 'aviso' : 'erro') }, falta > 0 ? `Faltam ${brl(falta)} para distribuir. Dê esse valor a algum destino, até a poupança.` : falta < 0 ? `Você distribuiu ${brl(-falta)} a mais do que a renda. Tire de algum destino.` : 'Cada real tem destino. É isso que o método pede.'));
      if (!Object.keys(sugest).length) out.push(h('p', { class: 'mudo peq' }, 'Valores de exemplo. Com seus lançamentos, o app usa a média dos seus últimos meses.'));
    } else if (chave === 'envelopes') {
      const [c, lim] = Object.entries(sugest).sort((a, b) => b[1] - a[1]).find(([id]) => id !== 'moradia') || ['lazer', Math.round(r * .08)];
      const gasto = Math.round(lim * v / 100), resta = lim - gasto;
      out.push(h('p', null, `Envelope de ${nomes[c] || 'Lazer'} com limite de ${brl(lim)}. Arraste para simular quanto já saiu.`), h('div', { class: 'medidor' }, h('i', { class: resta < 0 ? 'passou' : resta === 0 ? 'cheio' : '', style: { width: Math.min(100, v) + '%' } })), h('p', { class: resta > 0 ? '' : 'nota aviso' }, resta > 0 ? `Saíram ${brl(gasto)}. Ainda restam ${brl(resta)} neste envelope.` : resta === 0 ? 'O envelope esvaziou. Os gastos deste tipo param até o mês que vem.' : `Passou ${brl(-resta)} do limite. Ou você espera o próximo mês, ou tira esse valor de outro envelope de propósito.`));
    } else if (chave === 'dividas') {
      const ds = [{ id: 'a', name: 'Cartão de crédito', balance: 300000, rate: 1200, min: 15000 }, { id: 'b', name: 'Empréstimo pessoal', balance: 800000, rate: 350, min: 40000 }, { id: 'c', name: 'Loja parcelada', balance: 90000, rate: 600, min: 9000 }];
      const bn = P.simulaDividas(ds, 30000, 'bola'), av = P.simulaDividas(ds, 30000, 'avalanche');
      out.push(h('p', null, 'Exemplo com três dívidas e R$ 300,00 a mais por mês:'), linhas(ds.map((d, i) => [`${d.name}, ${dec(d.rate / 100, 2)}% ao mês`, d.balance, 'g' + (i + 1)])),
        h('ul', { class: 'ex-lista' }, h('li', null, h('span', null, 'Bola de neve'), h('strong', { class: 'num' }, `${anos(bn.meses)}, ${brl0(bn.juros)} de juros`)), h('li', null, h('span', null, 'Avalanche'), h('strong', { class: 'num' }, `${anos(av.meses)}, ${brl0(av.juros)} de juros`))),
        h('p', { class: 'mudo peq' }, 'A bola de neve quita a loja primeiro. A avalanche começa pelo cartão, que tem o juro mais caro.'));
    } else if (chave === 'semanas') {
      const b = +sel.value; out.push(linhas([['Semana 1', b, 'g3'], ['Semana 26', b * 26, 'g2'], ['Semana 52', b * 52, 'g1'], ['Total no fim do ano', b * P.TOTAL_52, 'g6']]));
    }
    extra.replaceChildren(...out);
  };
  const usaRenda = !['dividas', 'semanas'].includes(chave);
  for (const el of [renda, slider, sel]) el?.addEventListener('input', desenha);
  desenha();
  area.append(usaRenda && campo(base ? 'Sua renda (pode mudar para testar)' : 'Renda do exemplo', renda), slider && h('label', { class: 'campo' }, h('span', null, { kakebo: 'Meta de poupança', basezero: 'Quanto poupar', envelopes: 'Quanto já saiu do envelope' }[chave]), slider), sel && campo('Valor base', sel), extra);
  return area;
}

/** "Como funciona": abas com a ideia, um exemplo com os seus números, o passo a passo no app e um pouco de história. */
export function comoFunciona(app, chave, { usar } = {}) {
  const c = COMO[chave], nome = P.METODOS[chave]?.nome || { dividas: 'Bola de neve e avalanche', semanas: 'Desafio das 52 semanas' }[chave];
  const abas = [['ideia', 'A ideia'], ['exemplo', 'Exemplo'], ['app', 'Na Gaveta'], ['historia', 'História']];
  const corpo = h('div', { class: 'aba-corpo' }), botoes = [];
  const mostra = k => {
    botoes.forEach(b => b.setAttribute('aria-selected', String(b.dataset.k === k)));
    corpo.replaceChildren(k === 'ideia' ? h('div', { class: 'pilha j' }, c.ideia.map(p => h('p', null, p))) : k === 'exemplo' ? exemplo(app, chave) : k === 'app' ? h('ol', { class: 'passos-num' }, c.app.map(p => h('li', null, p))) : h('div', { class: 'pilha j' }, h('p', null, c.historia)));
  };
  const lista = h('div', { class: 'abas', role: 'tablist' }, abas.map(([k, n]) => { const b = h('button', { type: 'button', role: 'tab', 'data-k': k, onclick: () => mostra(k) }, n); botoes.push(b); return b; }));
  mostra('ideia');
  return janela(`Como funciona: ${nome}`, h('div', { class: 'pilha' }, lista, corpo), usar ? { ok: 'Usar este método', onOk: usar, cancelar: 'Fechar' } : { ok: 'Fechar', cancelar: null });
}

/* ---------- Planejamento do mês ---------- */
function escolherMetodo(app, t) {
  const s = app.state, dor = app.params.dor || '', atual = s.plan.method;
  const usa = k => { s.plan.method = k; app.params = {}; app.salvar(); toast(`Pronto. Seu mês agora segue o método ${P.METODOS[k].nome}.`); };
  const ajuda = h('select', { id: 'dor', 'aria-label': 'O que mais incomoda hoje', value: dor, onchange: e => { app.params = { ...app.params, dor: e.target.value }; app.tela(); document.getElementById('card-' + e.target.value)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }, h('option', { value: '' }, 'Escolha uma opção'), P.DORES.map(([k, n]) => h('option', { value: k }, n)));
  const cartoes = P.ORDEM.map(k => {
    const m = P.METODOS[k];
    return h('article', { class: 'metodo' + (dor === k ? ' indicado' : '') + (atual === k ? ' atual' : ''), id: 'card-' + k },
      h('div', { class: 'linha' }, h('h2', null, m.nome), dor === k && h('span', { class: 'etiqueta' }, 'Indicado para você'), atual === k && h('span', { class: 'etiqueta neutra' }, 'Em uso')),
      h('p', null, m.resumo),
      divisao(k),
      h('dl', { class: 'fichas' },
        h('div', null, h('dt', null, 'Para quem serve'), h('dd', null, m.paraQuem)),
        h('div', null, h('dt', null, 'Quanto trabalho dá'), h('dd', { class: 'linha' }, nivel(m.trabalho), h('span', null, m.trabalhoTxt))),
        h('div', null, h('dt', null, 'Como divide o dinheiro'), h('dd', null, m.divide))),
      h('div', { class: 'linha empurra-baixo' }, atual !== k && h('button', { class: 'bt pri', onclick: () => usa(k) }, 'Usar este'), h('button', { class: 'bt', onclick: () => comoFunciona(app, k, atual === k ? {} : { usar: () => usa(k) }) }, 'Como funciona')));
  });
  return [cab(t, atual && h('button', { class: 'bt', onclick: () => { app.params = {}; app.tela(); } }, 'Voltar ao meu plano')),
    h('div', { class: 'pilha' },
      h('p', { class: 'mudo', style: { maxWidth: '68ch' } }, 'Escolha um jeito de planejar o mês. Todos usam os seus lançamentos e centros de custo, e você pode trocar quando quiser sem perder nada.'),
      h('div', { class: 'nota linha' }, h('span', { style: { flex: '1 1 220px' } }, 'Não sabe qual escolher? O que mais te incomoda hoje?'), h('span', { style: { flex: '1 1 260px' } }, ajuda)),
      h('div', { class: 'metodos' }, cartoes))];
}

/** Linha de comparação: planejado x real, com um marcador no alvo. modo 'limite' (bom ficar abaixo) ou 'atingir' (bom chegar). */
function metaLinha({ nome, ajuda, alvo, real, modo = 'limite', extra }) {
  const max = Math.max(alvo || 0, real, 1), dif = real - (alvo || 0);
  const estado = !alvo ? '' : modo === 'limite' ? (dif > 0 ? 'passou' : 'ok') : (dif >= 0 ? 'ok' : 'falta');
  const txt = !alvo ? 'Sem valor planejado' : modo === 'limite' ? (dif > 0 ? `Passou ${brl(dif)}` : `Restam ${brl(-dif)}`) : (dif >= 0 ? 'Meta atingida' : `Faltam ${brl(-dif)}`);
  return h('li', { class: 'meta-linha ' + estado },
    h('div', { class: 'linha' }, h('strong', null, nome), extra, h('span', { class: 'empurra num' }, `${brl(real)}`, alvo ? h('span', { class: 'mudo' }, ` de ${brl(alvo)}`) : null)),
    h('div', { class: 'medidor' }, h('i', { style: { width: Math.min(100, real / max * 100) + '%' } }), alvo ? h('b', { style: { left: Math.min(100, alvo / max * 100) + '%' }, title: `Planejado: ${brl(alvo)}` }) : null),
    h('div', { class: 'linha peq' }, ajuda && h('span', { class: 'mudo' }, ajuda), h('span', { class: 'empurra estado' }, txt)));
}

function ajustarRenda(app) {
  const s = app.state, k = s.plan.method === 'kakebo';
  return janela('Renda e meta do mês', h('div', { class: 'pilha' },
    campo('Renda do mês', dinheiro('renda', s.plan.income), 'Deixe em branco para o app usar as receitas do mês ou, sem elas, a média dos últimos meses.'),
    k && campo('Meta de poupança', dinheiro('meta', s.plan.save), 'Quanto você quer guardar por mês antes de gastar.')),
    { ok: 'Salvar', onOk: f => { s.plan.income = lerValor(f.get('renda'), 'Renda'); if (k) s.plan.save = lerValor(f.get('meta'), 'Meta'); app.salvar(); toast('Plano atualizado.'); } });
}

function mapear(app, metodo) {
  const s = app.state, m = P.METODOS[metodo], grupos = m.grupos.filter(g => g[0] !== 'sobra');
  return janela(metodo === 'potes' ? 'Em que pote entra cada centro' : 'Em que grupo entra cada centro', h('div', { class: 'pilha' },
    h('p', { class: 'mudo' }, 'A escolha vale para todos os meses e não muda os seus lançamentos.'),
    h('div', { class: 'grade' }, s.centers.map(c => campo(c.name, h('select', { name: c.id, value: P.grupoDe(s, metodo, c.id) }, grupos.map(([g, n]) => h('option', { value: g }, n))))))),
    { ok: 'Salvar', onOk: f => { s.plan.maps[metodo] = Object.fromEntries(s.centers.map(c => [c.id, f.get(c.id)])); app.salvar(); toast('Divisão salva.'); } });
}

function definirValores(app, metodo) {
  const s = app.state, vals = s.plan.amounts[metodo] || {}, sug = P.sugestaoPorCentro(s), bz = metodo === 'basezero', renda = P.rendaBase(s, app.mes).valor;
  const status = h('p', { class: 'nota', 'aria-live': 'polite' }), corpo = h('div', { class: 'grade' });
  const inputs = [...s.centers.map(c => [c.id, c.name]), ...(bz ? [[P.POUPAR, 'Poupar e investir']] : [])].map(([id, n]) => [id, n, dinheiro(id, vals[id])]);
  const soma = () => inputs.reduce((a, [, , el]) => { try { return a + lerValor(el.value, 'x'); } catch { return a; } }, 0);
  const conta = () => {
    const t = soma();
    if (bz) { const falta = renda - t; status.className = 'nota ' + (falta === 0 ? '' : falta > 0 ? 'aviso' : 'erro'); status.textContent = !renda ? `Distribuído: ${brl(t)}. Informe a renda em Renda e meta para o app conferir o zero.` : falta > 0 ? `Faltam ${brl(falta)} para distribuir.` : falta < 0 ? `Passou ${brl(-falta)} da renda de ${brl(renda)}.` : 'Cada real da renda tem destino.'; }
    else { status.className = 'nota'; status.textContent = `Total nos envelopes: ${brl(t)}${renda ? ` de ${brl(renda)} de renda` : ''}.`; }
  };
  corpo.append(...inputs.map(([, n, el]) => campo(n, el)));
  corpo.addEventListener('input', conta); conta();
  const preencher = Object.keys(sug).length > 0 && h('button', { type: 'button', class: 'bt', onclick: () => { for (const [id, , el] of inputs) if (sug[id]) el.value = reais(sug[id]); conta(); } }, 'Usar a média dos últimos meses');
  return janela(bz ? 'Distribuir a renda' : 'Definir envelopes', h('div', { class: 'pilha' },
    h('p', { class: 'mudo' }, bz ? 'Dê um destino a cada real, inclusive a poupança, até faltar zero.' : 'Dê limite só às categorias que quer controlar. Deixe em branco as outras.'),
    preencher, corpo, status),
    { ok: 'Salvar', onOk: f => { const o = {}; for (const [id, n] of inputs) { const v = lerValor(f.get(id), n); if (v > 0) o[id] = v; } s.plan.amounts[metodo] = o; app.salvar(); toast(bz ? 'Distribuição salva.' : 'Envelopes salvos.'); } });
}

function planoKakebo(app, r) {
  const s = app.state, ym = app.mes, agora = ym === mesLocal(), m = P.METODOS.kakebo;
  const dia = new Date().getDate(), sem = agora ? Math.min(3, Math.floor((dia - 1) / 7)) : -1;
  const notas = h('textarea', { name: 'nota', rows: 4, maxlength: 2000, id: 'kakebo-nota', value: s.plan.notes[ym] || '', placeholder: 'Ex.: pedir menos delivery nos dias de semana.' });
  const poupou = r.sobra, meta = r.meta;
  const frase = !r.renda.valor ? 'Informe a renda do mês para o kakebo calcular quanto dá para gastar.' : r.resta >= 0 ? `Ainda cabem ${brl(r.resta)} em gastos até o fim de ${mesNome(ym).toLowerCase()}${meta ? `, já separando ${brl(meta)} para a meta` : ''}.` : `Os gastos passaram ${brl(-r.resta)} do que cabia em ${mesNome(ym).toLowerCase()}.`;
  const total = r.semanas.map(w => Object.values(w).reduce((a, b) => a + b, 0)), maxSem = Math.max(1, ...total);
  return [
    folha(null, h('p', { class: 'frase' }, frase), h('dl', { class: 'trio' }, [['Renda', brl(r.renda.valor)], ['Meta de poupança', brl(meta)], ['Pode gastar', brl(r.disponivel)], ['Já gastou', brl(r.gasto)]].map(([a, b]) => h('div', null, h('dt', null, a), h('dd', null, b)))),
      r.disponivel > 0 && h('div', { class: 'medidor grande' + (r.resta < 0 ? ' passou' : '') }, h('i', { style: { width: Math.min(100, r.gasto / r.disponivel * 100) + '%' } }))),
    h('div', { class: 'duas' },
      folha('Os quatro grupos', h('ul', { class: 'pilha j' }, r.linhas.map((l, i) => metaLinha({ nome: l.nome, ajuda: l.ajuda, alvo: 0, real: l.real, extra: h('i', { class: 'ponto g' + (i + 1) }) }))), h('div', null, h('button', { class: 'bt', onclick: () => mapear(app, 'kakebo') }, 'Escolher o grupo de cada centro'))),
      folha('Semana a semana', h('ul', { class: 'semanas' }, r.semanas.map((w, i) => h('li', { class: i === sem ? 'agora' : null }, h('span', null, P.SEMANAS[i], i === sem && h('small', null, ' (esta semana)')), h('span', { class: 'pilhada', role: 'img', 'aria-label': m.grupos.map(g => `${g[1]}: ${brl(w[g[0]])}`).join(', ') }, m.grupos.map((g, k) => w[g[0]] > 0 && h('i', { class: 'g' + (k + 1), style: { width: w[g[0]] / maxSem * 100 + '%' } }))), h('strong', { class: 'num' }, brl0(total[i]))))),
        h('div', { class: 'legenda' }, m.grupos.map((g, k) => h('span', null, h('i', { class: 'g' + (k + 1) }), g[1]))),
        r.disponivel > 0 && agora && h('p', { class: 'mudo peq' }, `Para fechar o mês dentro do plano, o ideal é gastar até ${brl(Math.max(0, r.resta) / Math.max(1, 4 - sem))} por semana daqui em diante.`))),
    folha('Fim do mês: as quatro perguntas',
      h('ol', { class: 'perguntas' },
        h('li', null, h('strong', null, 'Quanto dinheiro você tem?'), h('span', null, brl(r.renda.valor))),
        h('li', null, h('strong', null, 'Quanto gostaria de poupar?'), h('span', null, brl(meta))),
        h('li', null, h('strong', null, 'Quanto está gastando?'), h('span', null, brl(r.gasto))),
        h('li', null, h('strong', null, 'Como pode melhorar?'), h('span', { class: 'mudo' }, 'Anote abaixo.'))),
      r.receitas > 0 && h('p', { class: 'nota ' + (poupou >= meta ? '' : 'aviso') }, poupou >= meta ? `Sobraram ${brl(poupou)} das receitas: a meta de ${brl(meta)} foi cumprida.` : `Sobraram ${brl(Math.max(0, poupou))} das receitas. Faltaram ${brl(meta - Math.max(0, poupou))} para a meta.`),
      h('label', { class: 'campo', for: 'kakebo-nota' }, h('span', null, `Anotações de ${mesNome(ym).toLowerCase()}`)), notas,
      h('div', null, h('button', { class: 'bt', onclick: () => { const v = notas.value.trim(); if (v) s.plan.notes[ym] = v.slice(0, 2000); else delete s.plan.notes[ym]; app.salvar(); toast('Anotação salva.'); } }, 'Salvar anotação'))),
  ];
}

function planoPercentuais(app, r) {
  const k = r.metodo, atingir = new Set(['sobra', 'educacao', 'doacao']), cores = { necessidades: 'g1', desejos: 'g2', sobra: 'g3', educacao: 'g5', diversao: 'g2', doacao: 'g4' };
  const sobra = r.linhas.find(l => l.sobra), regra = 20;
  const frase = !r.renda.valor ? 'Informe a renda do mês para comparar com a regra.' : `Sobraram ${pct(sobra.realPct)} da renda em ${mesNome(app.mes).toLowerCase()}. A regra pede ${regra}%.`;
  return [
    folha(null, h('p', { class: 'frase' }, frase), divisaoReal(r)),
    folha(k === 'potes' ? 'Os seis potes' : 'As três partes', h('ul', { class: 'pilha j' }, r.linhas.map(l => metaLinha({ nome: `${l.nome} (${l.pct}%)`, ajuda: l.ajuda, alvo: l.alvo, real: l.real, modo: atingir.has(l.chave) ? 'atingir' : 'limite', extra: h('i', { class: 'ponto ' + cores[l.chave] }) }))),
      h('div', null, h('button', { class: 'bt', onclick: () => mapear(app, k) }, k === 'potes' ? 'Escolher o pote de cada centro' : 'Escolher o que é necessidade e desejo'))),
  ];
}
/** Barra com o que aconteceu, ao lado da barra da regra. */
function divisaoReal(r) {
  if (!r.renda.valor) return null;
  const cores = { necessidades: 'g1', desejos: 'g2', sobra: 'g3', educacao: 'g5', diversao: 'g2', doacao: 'g4' };
  const barra = (titulo, itens) => h('div', { class: 'pilha j' }, h('span', { class: 'mudo peq' }, titulo), h('div', { class: 'divisao' }, itens.filter(([, v]) => v > 0).map(([n, v, c]) => h('span', { class: 'seg ' + c, style: { flexGrow: String(v) }, title: `${n}: ${pct(v)}` }, v >= 8 ? `${dec(v, 0)}%` : ''))));
  return h('div', { class: 'pilha j' }, barra('A regra', r.linhas.map(l => [l.nome, l.pct, cores[l.chave]])), barra('O seu mês', r.linhas.map(l => [l.nome, l.realPct, cores[l.chave]])));
}

function planoValores(app, r) {
  const bz = r.metodo === 'basezero', temValores = r.linhas.some(l => l.alvo > 0) || r.poupar > 0;
  if (!temValores) return [folha(null, h('div', { class: 'vazio' }, h('p', null, bz ? 'Dê um destino a cada real da renda para começar.' : 'Escolha as categorias que quer controlar e dê um limite a cada uma.'), h('button', { class: 'bt pri', onclick: () => definirValores(app, r.metodo) }, bz ? 'Distribuir a renda' : 'Definir envelopes')))];
  const vazios = bz ? [] : r.linhas.filter(l => l.real >= l.alvo);
  const frase = bz ? (!r.renda.valor ? 'Informe a renda do mês para conferir o zero.' : r.falta > 0 ? `Faltam ${brl(r.falta)} da renda sem destino.` : r.falta < 0 ? `O plano passou ${brl(-r.falta)} da renda.` : 'Cada real da renda tem destino.')
    : vazios.length ? `${plural(vazios.length, 'envelope esvaziou', 'envelopes esvaziaram')} em ${mesNome(app.mes).toLowerCase()}: ${vazios.map(l => l.nome).join(', ')}.` : 'Todos os envelopes ainda têm dinheiro.';
  const linhas = r.linhas.filter(l => bz ? l.alvo > 0 || l.real > 0 : true);
  return [
    folha(null, h('p', { class: 'frase' }, frase), h('dl', { class: 'trio' }, [['Renda', brl(r.renda.valor)], [bz ? 'Planejado' : 'Nos envelopes', brl(r.planejado)], ['Gasto no mês', brl(r.gasto)], !bz && ['Fora dos envelopes', brl(r.fora)]].filter(Boolean).map(([a, b]) => h('div', null, h('dt', null, a), h('dd', null, b))))),
    folha(bz ? 'Planejado e realizado' : 'Seus envelopes', h('ul', { class: 'pilha j' }, linhas.map(l => metaLinha({ nome: l.nome, alvo: l.alvo, real: l.real, ajuda: !bz && l.real >= l.alvo && l.alvo ? 'Envelope vazio: segure esses gastos até o mês que vem.' : '' })),
      bz && metaLinha({ nome: 'Poupar e investir', alvo: r.poupar, real: r.poupado, modo: 'atingir', ajuda: 'Comparado com o que sobrou das receitas.' })),
      h('div', null, h('button', { class: 'bt', onclick: () => definirValores(app, r.metodo) }, bz ? 'Mudar a distribuição' : 'Mudar os envelopes'))),
  ];
}

function plano(app, t) {
  const s = app.state, k = s.plan.method;
  if (!k || app.params.escolher) return escolherMetodo(app, t);
  const m = P.METODOS[k], ym = app.mes || mesLocal(), r = P.planoDoMes(s, ym, k);
  if (!app.mes) app.mes = ym;
  const origem = { informada: 'informada por você', mes: `receitas de ${mesNome(ym).toLowerCase()}`, tipica: 'média dos últimos meses', nenhuma: 'sem receitas ainda' }[r.renda.origem];
  const seletor = mesesDados(s).length > 0 && h('div', { class: 'mes' }, (() => { const ms = mesesDados(s), i = ms.indexOf(app.mes), vai = x => { app.mes = x; app.tela(); }; return [h('button', { class: 'bt', 'aria-label': 'Mês anterior', disabled: i <= 0, onclick: () => vai(ms[i - 1]) }, '‹'), h('select', { 'aria-label': 'Mês', value: app.mes, onchange: e => vai(e.target.value) }, [...ms].reverse().map(x => h('option', { value: x }, mesNome(x)))), h('button', { class: 'bt', 'aria-label': 'Próximo mês', disabled: i < 0 || i >= ms.length - 1, onclick: () => vai(ms[i + 1]) }, '›')]; })());
  const topo = h('div', { class: 'faixa-metodo' },
    h('div', { class: 'pilha j', style: { flex: '1 1 260px' } }, h('span', { class: 'mudo peq' }, 'Método em uso'), h('h2', null, m.nome), h('span', { class: 'mudo peq' }, `Renda considerada: ${brl(r.renda.valor)} (${origem})`)),
    h('div', { class: 'linha' }, h('button', { class: 'bt', onclick: () => comoFunciona(app, k) }, 'Como funciona'), h('button', { class: 'bt', onclick: () => ajustarRenda(app) }, k === 'kakebo' ? 'Renda e meta' : 'Renda do mês'), h('button', { class: 'bt txt', onclick: () => { app.params = { escolher: true }; app.tela(); } }, 'Trocar método')));
  const corpo = k === 'kakebo' ? planoKakebo(app, r) : m.valores ? planoValores(app, r) : planoPercentuais(app, r);
  return [cab(t, seletor), h('div', { class: 'pilha' }, topo, !s.tx.length && h('p', { class: 'nota aviso' }, 'Importe seus lançamentos para comparar o plano com o que aconteceu.'), ...corpo)];
}

/* ---------- Ferramentas ---------- */
const FERRAMENTAS = [
  ['dividas', 'Bola de neve ou avalanche', 'Simula a quitação de várias dívidas e mostra qual ordem termina antes e paga menos juros.'],
  ['semanas', 'Desafio das 52 semanas', 'Guarde um valor que cresce toda semana e chegue ao fim do ano com uma reserva.'],
];
function ferramentas(app, t) {
  const f = app.params.ferramenta;
  if (f === 'dividas') return dividas(app);
  if (f === 'semanas') return semanas(app);
  return [cab(t), h('div', { class: 'pilha' }, h('p', { class: 'mudo', style: { maxWidth: '68ch' } }, 'Calculadoras para decisões do dia a dia. Tudo é calculado neste aparelho, e o que você preencher fica salvo no seu cofre cifrado.'),
    h('div', { class: 'metodos' }, FERRAMENTAS.map(([k, n, d]) => h('article', { class: 'metodo' }, h('h2', null, n), h('p', null, d), h('div', { class: 'linha empurra-baixo' }, h('button', { class: 'bt pri', onclick: () => app.ir('ferramentas', { ferramenta: k }) }, 'Abrir'), h('button', { class: 'bt', onclick: () => comoFunciona(app, k) }, 'Como funciona'))))))];
}
const voltarFerr = app => h('button', { class: 'bt txt', onclick: () => app.ir('ferramentas') }, 'Todas as ferramentas');

function editarDivida(app, d) {
  const T = app.state.tools;
  return janela(d ? 'Editar dívida' : 'Incluir dívida', h('div', { class: 'pilha' },
    campo('Nome', h('input', { name: 'n', required: true, maxlength: 60, value: d?.name || '', placeholder: 'Ex.: Cartão de crédito' })),
    h('div', { class: 'grade' }, campo('Saldo devedor hoje', dinheiro('saldo', d?.balance)), campo('Juros ao mês (%)', h('input', { name: 'juros', inputmode: 'decimal', autocomplete: 'off', placeholder: '2,99', value: d ? dec(d.rate / 100, 2) : '' }), 'Use o CET mensal do contrato ou da fatura.'), campo('Parcela mínima', dinheiro('min', d?.min)))),
    { ok: d ? 'Salvar' : 'Incluir', onOk: f => {
      const saldo = lerValor(f.get('saldo'), 'Saldo'), min = lerValor(f.get('min'), 'Parcela mínima'), juros = parseMoney(String(f.get('juros') || '0').replace('%', ''));
      if (!saldo) throw new Error('Informe o saldo devedor.'); if (!min) throw new Error('Informe a parcela mínima.'); if (juros == null || juros < 0 || juros > 10000) throw new Error('Informe os juros ao mês, como 2,99.');
      const n = { id: d?.id || uid(), name: f.get('n').trim().slice(0, 60) || 'Dívida', balance: saldo, rate: juros, min };
      if (d) Object.assign(d, n); else if (T.debts.length >= 30) throw new Error('O limite é de 30 dívidas.'); else T.debts.push(n);
      app.salvar(); toast(d ? 'Dívida atualizada.' : 'Dívida incluída.');
    } });
}
function dividas(app) {
  const T = app.state.tools, ds = T.debts;
  const extraIn = dinheiro('extra', T.extra, { id: 'extra', 'aria-label': 'Valor extra por mês' });
  const salvaExtra = () => { try { T.extra = lerValor(extraIn.value, 'Valor extra'); app.salvar(); } catch (x) { toast(x.message, true); } };
  extraIn.addEventListener('change', salvaExtra);
  const lista = ds.length ? h('ul', { class: 'pilha j' }, ds.map(d => h('li', { class: 'linha item-lista' },
    h('div', { style: { flex: '1 1 200px' } }, h('strong', null, d.name), h('p', { class: 'mudo peq' }, `${brl(d.balance)} · ${dec(d.rate / 100, 2)}% ao mês · mínima ${brl(d.min)}`), P.minimoInsuficiente(d) && h('p', { class: 'peq erro-txt' }, 'A parcela mínima não cobre os juros: pagando só ela, a dívida cresce.')),
    h('button', { class: 'bt txt', 'aria-label': `Editar ${d.name}`, onclick: () => editarDivida(app, d) }, 'Editar'),
    h('button', { class: 'bt txt perigo', 'aria-label': `Excluir ${d.name}`, onclick: async () => { if (await confirmar(`Excluir ${d.name}`, 'A dívida sai da simulação. Seus lançamentos não mudam.', 'Excluir')) { T.debts = ds.filter(x => x !== d); app.salvar(); } } }, 'Excluir')))) : h('p', { class: 'mudo' }, 'Nenhuma dívida cadastrada.');
  const out = [cab('Bola de neve ou avalanche', voltarFerr(app), h('button', { class: 'bt', onclick: () => comoFunciona(app, 'dividas') }, 'Como funciona')),
    h('div', { class: 'duas' }, folha('Suas dívidas', lista, h('div', null, h('button', { class: 'bt pri', onclick: () => editarDivida(app) }, 'Incluir dívida'))),
      folha('Quanto dá para pagar a mais', h('p', { class: 'mudo' }, 'Além das parcelas mínimas, quanto você consegue pôr por mês na quitação?'), campo('Valor extra por mês', extraIn), h('div', null, h('button', { class: 'bt', onclick: salvaExtra }, 'Recalcular'))))];
  if (ds.length) {
    const bn = P.simulaDividas(ds, T.extra, 'bola'), av = P.simulaDividas(ds, T.extra, 'avalanche');
    const bloco = (titulo, x, desc) => h('section', { class: 'folha pilha' }, h('h2', null, titulo), h('p', { class: 'mudo peq' }, desc),
      x.ok ? h('dl', { class: 'trio' }, h('div', null, h('dt', null, 'Prazo'), h('dd', null, anos(x.meses))), h('div', null, h('dt', null, 'Juros pagos'), h('dd', null, brl(x.juros)))) : h('p', { class: 'nota erro' }, 'Com esses valores, as dívidas não acabam em 50 anos. Aumente o valor extra ou renegocie os juros.'),
      x.ok && h('ol', { class: 'passos-num' }, x.ordem.map(o => h('li', null, `${o.nome}: quitada no mês ${o.mes}`))));
    let veredito = '';
    if (bn.ok && av.ok) { const dj = bn.juros - av.juros, dm = bn.meses - av.meses; veredito = dj > 0 ? `A avalanche economiza ${brl(dj)} de juros${dm > 0 ? ` e termina ${plural(dm, 'mês', 'meses')} antes` : ''}. A bola de neve quita a primeira dívida mais cedo, o que ajuda a manter o ânimo.` : dj < 0 ? `Aqui a bola de neve sai mais barata, em ${brl(-dj)}.` : 'Com essas dívidas, os dois jeitos dão o mesmo resultado.'; }
    out.push(veredito && h('p', { class: 'frase' }, veredito), h('div', { class: 'duas' }, bloco('Bola de neve', bn, 'Menor saldo primeiro.'), bloco('Avalanche', av, 'Maior juro primeiro.')), h('p', { class: 'mudo peq' }, 'Simulação com juros compostos mensais e pagamento total constante. Não considera multas, IOF nem mudanças de taxa.'));
  }
  return out.filter(Boolean);
}

function configDesafio(app) {
  const D = app.state.tools.desafio, hoje = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  return janela('Configurar o desafio', h('div', { class: 'pilha' },
    campo('Data de início', h('input', { type: 'date', name: 'inicio', value: D.start || hoje, required: true })),
    campo('Valor base', dinheiro('base', D.base), 'Semana 1 guarda esse valor; a semana 52 guarda 52 vezes ele.'),
    h('fieldset', null, h('legend', null, 'Ordem'), h('div', { class: 'opcoes' }, h('label', null, h('input', { type: 'radio', name: 'ordem', value: 'c', checked: !D.reverse }), 'Crescente: começa pelo menor valor'), h('label', null, h('input', { type: 'radio', name: 'ordem', value: 'd', checked: D.reverse }), 'Decrescente: começa pelo maior valor')))),
    { ok: 'Salvar', onOk: f => { const b = lerValor(f.get('base'), 'Valor base'); if (!b) throw new Error('Informe o valor base.'); if (!/^\d{4}-\d{2}-\d{2}$/.test(f.get('inicio'))) throw new Error('Informe a data de início.'); D.start = f.get('inicio'); D.base = b; D.reverse = f.get('ordem') === 'd'; app.salvar(); toast('Desafio configurado.'); } });
}
function semanas(app) {
  const D = app.state.tools.desafio, r = P.desafio(D), feitas = new Set(D.done);
  const topo = [cab('Desafio das 52 semanas', voltarFerr(app), h('button', { class: 'bt', onclick: () => comoFunciona(app, 'semanas') }, 'Como funciona'), h('button', { class: 'bt', onclick: () => configDesafio(app) }, D.start ? 'Configurar' : 'Começar'))];
  if (!D.start) return [...topo, folha(null, h('div', { class: 'vazio' }, h('p', null, `Com ${brl0(D.base)} de base, você junta ${brl(r.total)} em um ano.`), h('button', { class: 'bt pri', onclick: () => configDesafio(app) }, 'Começar o desafio')))];
  const marca = n => { if (feitas.has(n)) D.done = D.done.filter(x => x !== n); else D.done = [...D.done, n].sort((a, b) => a - b); app.salvar(); };
  return [...topo, h('div', { class: 'pilha' },
    folha(null, h('p', { class: 'frase' }, `Você já guardou ${brl(r.guardado)} de ${brl(r.total)}.`), h('div', { class: 'medidor grande' }, h('i', { style: { width: r.guardado / r.total * 100 + '%' } })),
      h('dl', { class: 'trio' }, [['Semanas feitas', `${r.feitas} de 52`], ['Falta guardar', brl(r.falta)], r.atual ? ['Semana atual', r.atual === 0 ? 'Ainda não começou' : `${r.atual}ª`] : null].filter(Boolean).map(([a, b]) => h('div', null, h('dt', null, a), h('dd', null, b)))),
      r.atrasadas > 0 && h('p', { class: 'nota aviso' }, `${plural(r.atrasadas, 'semana ficou', 'semanas ficaram')} para trás. Dá para guardar o valor delas agora ou seguir e compensar depois.`)),
    folha('Toque na semana em que guardou', h('div', { class: 'grade52' }, Array.from({ length: 52 }, (_, i) => i + 1).map(n => h('button', { type: 'button', class: n === r.atual ? 'agora' : null, 'aria-pressed': String(feitas.has(n)), 'aria-label': `Semana ${n}, ${brl(P.valorSemana(D.base, n, D.reverse))}${feitas.has(n) ? ', guardado' : ''}`, onclick: () => marca(n) }, h('small', null, n), h('span', null, brl0(P.valorSemana(D.base, n, D.reverse))))))))];
}

/* ---------- Como usar ---------- */
const AJUDA = [
  ['Primeiros passos', ['Importe o extrato do banco em Importar arquivos. Três meses já mostram um bom retrato.', 'Revise os lançamentos marcados em amarelo e corrija o centro de custo quando precisar. O app aprende com cada correção.', 'Escolha um método em Planejamento do mês para ter uma meta.']],
  ['Importar extrato e fatura', ['Aceita OFX de qualquer banco, planilhas Excel (XLS e XLSX) e CSV. As colunas de data, descrição e valor são reconhecidas sozinhas; quando não forem, você indica quais são.', 'Importe também a fatura do cartão. Sem ela, os gastos do cartão não aparecem nos centros de custo.', 'Importar o mesmo arquivo de novo não duplica lançamentos.']],
  ['Lançamentos e centros de custo', ['Cada gasto cai num centro de custo, como Moradia ou Lazer. Você pode criar, renomear e excluir centros.', 'Receitas, transferências entre contas e aplicações ficam fora dos gastos.', 'Em Lançamentos, use a busca e o filtro de período para achar qualquer coisa.']],
  ['Navegar pelo celular', ['A barra de baixo leva a Início, Lançamentos e Planejar com um toque. As outras telas ficam em Mais. O voltar do Android fecha o menu ou a janela aberta antes de sair da tela.', 'Em Lançamentos, toque num lançamento para editar a data, o valor, a descrição ou o centro de custo. Arraste para a esquerda para excluir; o aviso que aparece embaixo tem Desfazer.', 'Na Visão geral, deslize o resumo do mês para o lado para ver o mês anterior ou o seguinte. O selo no alto mostra quando o que você fez foi salvo.']],
  ['Lançar falando e atalhos', ['Toque no botão + no meio da barra de baixo (no computador, nos atalhos da Visão geral), escolha Falar e diga, por exemplo, "gastei 68 no mercado e recebi 1.275 de um freela". O app monta os lançamentos para você conferir.', 'Fale os valores em número. O reconhecimento de voz é do Chrome e passa o áudio pelo Google; se preferir, escreva a frase.', 'Os atalhos Entrada e Saída incluem um lançamento à mão.']],
  ['Contas a vencer', ['Cadastre as contas do mês, como aluguel, luz e internet, com o dia do vencimento.', 'A Visão geral avisa quando uma conta vence hoje, está perto de vencer ou atrasou. Marque como paga quando pagar.', 'Toque em Lembrete na agenda para o Google Agenda avisar no celular todo mês, mesmo com o app fechado.']],
  ['Planejamento do mês', ['Escolha entre kakebo, 50/30/20, base zero, envelopes e seis potes. Os cartões mostram para quem cada um serve e quanto trabalho dá.', 'Toque em Como funciona para ver a ideia, um exemplo com os seus números e a história do método.', 'Trocar de método não apaga nada.']],
  ['Ferramentas', ['O simulador de dívidas compara a bola de neve com a avalanche.', 'O desafio das 52 semanas acompanha a sua reserva semana a semana.']],
  ['Carteira e perfil do investidor', ['Importe o relatório de Posição da B3 ou cadastre os investimentos à mão.', 'Responda as 9 perguntas do perfil para ver se a carteira está dentro do teto do seu perfil.', 'O Relatório junta tudo e pode ser salvo em PDF.']],
  ['Finanças compartilhadas', ['Em Segurança e dados, crie um grupo, como Casa, e convide outra pessoa com um código.', 'O grupo tem lançamentos, plano e carteira próprios. Troque entre Pessoal e o grupo no alto do menu.']],
  ['Segurança e celular', ['Seus dados são cifrados neste aparelho antes de serem gravados. Nem quem administra o app consegue lê-los.', 'Guarde a chave de recuperação e baixe uma cópia cifrada de vez em quando.', 'No Chrome do Android, toque em ⋮ e em Instalar app para ter a Gaveta na tela inicial.']],
];
function ajuda(app, t) {
  return [cab(t, h('button', { class: 'bt pri', onclick: () => passoAPasso(true) }, 'Ver o passo a passo')), h('div', { class: 'pilha', style: { maxWidth: '760px' } },
    h('p', { class: 'mudo' }, 'Toque num assunto para abrir.'),
    h('div', { class: 'sanfona' }, AJUDA.map(([n, itens], i) => h('details', { open: i === 0 || null }, h('summary', null, n), h('ul', null, itens.map(x => h('li', null, x)))))),
    h('p', null, 'Quer entender um método de planejamento? Abra ', h('a', { href: '#plano', onclick: () => { app.params = { escolher: true }; } }, 'Planejamento do mês'), ' e toque em Como funciona.'))];
}

/* ---------- Passo a passo do primeiro acesso ---------- */
const TOUR = [
  ['Bem-vindo à Gaveta', 'Cada coisa no seu lugar: os gastos, o plano do mês e a reserva guardada. A Gaveta organiza o dinheiro como uma boa gaveta organiza a casa.', 'logo'],
  ['Traga os seus dados', 'Importe o extrato e a fatura do cartão, ou lance falando. Os gastos se separam sozinhos por centro de custo, e você corrige o que precisar.', 'importar'],
  ['Planeje o mês', 'Escolha um método, como o kakebo ou o 50/30/20, e acompanhe semana a semana quanto ainda cabe.', 'plano'],
  ['Contas e ferramentas', 'Receba aviso das contas que vencem, simule a quitação das dívidas e acompanhe o desafio das 52 semanas.', 'sino'],
  ['Seus dados, só seus', 'Tudo é cifrado neste aparelho. Guarde a chave de recuperação e faça uma cópia de vez em quando.', 'cadeado'],
];
const TOUR_KEY = 'prumo-passo-a-passo-1';
export function passoAPasso(forcar) {
  try { if (!forcar && localStorage.getItem(TOUR_KEY)) return; localStorage.setItem(TOUR_KEY, '1'); } catch { if (!forcar) return; }
  let i = 0; const corpo = h('div', { class: 'tour-corpo', 'aria-live': 'polite' }), pontos = h('div', { class: 'pontos', 'aria-hidden': 'true' }), voltar = h('button', { type: 'button', class: 'bt txt' }, 'Voltar'), prox = h('button', { type: 'button', class: 'bt pri' }, 'Próximo');
  const d = h('dialog', { class: 'tour', 'aria-label': 'Passo a passo da Gaveta' }, h('button', { type: 'button', class: 'bt txt pular', onclick: () => d.close() }, 'Pular'), corpo, pontos, h('div', { class: 'linha' }, voltar, h('span', { class: 'empurra' }), prox));
  const mostra = () => {
    const [t, txt, ic] = TOUR[i];
    corpo.replaceChildren(h('div', { class: 'tour-fig' }, ic === 'logo' ? h('img', { src: 'icon.svg', alt: '' }) : icone(ic)), h('h2', null, t), h('p', null, txt), h('p', { class: 'mudo peq' }, `Passo ${i + 1} de ${TOUR.length}`));
    pontos.replaceChildren(...TOUR.map((_, k) => h('i', { class: k === i ? 'on' : null })));
    voltar.disabled = i === 0; prox.textContent = i === TOUR.length - 1 ? 'Começar' : 'Próximo';
  };
  voltar.onclick = () => { if (i > 0) { i--; mostra(); } };
  prox.onclick = () => { if (i < TOUR.length - 1) { i++; mostra(); } else d.close(); };
  d.addEventListener('close', () => d.remove()); document.body.append(d); mostra(); d.showModal();
}

/* ---------- Sobre ---------- */
function sobre(app, t) {
  return [cab(t), h('div', { class: 'pilha', style: { maxWidth: '720px' } },
    h('section', { class: 'folha pilha sobre' }, h('img', { src: 'icon.svg', alt: '', width: 72, height: 72 }),
      h('p', { class: 'frase' }, 'Cada coisa no seu lugar.'),
      h('p', null, 'É na gaveta que a gente guarda as contas, os recibos e aquela reserva do mês. A Gaveta faz o mesmo com o dinheiro: junta extrato, fatura e investimentos, separa os gastos, ajuda a planejar o mês e compara a carteira com o seu perfil de investidor.'),
      h('p', null, 'Ela nasceu como um projeto pessoal e foi aberto para mais pessoas, com contas separadas e a opção de dividir as finanças da casa. Os dados são cifrados no aparelho antes de saírem dele, e ninguém além de você consegue lê-los.'),
      h('p', { class: 'mudo peq' }, 'A Gaveta é educacional. Ele não recomenda investimentos e não substitui um profissional certificado.'))),
  ];
}

export const PLANEJAR = { plano: ['Planejamento do mês', plano], ferramentas: ['Ferramentas', ferramentas], ajuda: ['Como usar', ajuda], sobre: ['Sobre', sobre] };
