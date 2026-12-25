// Planejamento do mês e ferramentas: só cálculos, sem tela. Tudo roda no aparelho, sobre os mesmos lançamentos e centros de custo.
import { RECEITA, TRANSF, INVEST } from './state.js';
import { summary, months, typical, mesLocal } from './finance.js';

/* ---------- Métodos ---------- */
// grupos: [chave, nome, % sugerido ou null, ajuda]. 'sobra' = o que não foi gasto (receitas menos gastos).
export const METODOS = {
  kakebo: {
    nome: 'Kakebo', resumo: 'Diário de gastos japonês: meta no início, quatro grupos e uma reflexão no fim do mês.',
    paraQuem: 'Quem quer entender para onde vai o dinheiro e criar o hábito de pensar antes de gastar.',
    trabalho: 2, trabalhoTxt: 'Médio: uma olhada por semana e a reflexão no fim do mês.',
    divide: 'Você define quanto quer poupar. O resto se divide em sobrevivência, opcionais, cultura e extras, sem percentual fixo.',
    grupos: [['sobrevivencia', 'Sobrevivência', null, 'Moradia, mercado, transporte, saúde'], ['opcionais', 'Opcionais', null, 'Restaurante, delivery, compras, lazer'], ['cultura', 'Cultura', null, 'Livros, cursos, cinema, museus'], ['extras', 'Extras', null, 'Imprevistos e gastos fora do comum']],
    padrao: { moradia: 'sobrevivencia', alimentacao: 'sobrevivencia', transporte: 'sobrevivencia', saude: 'sobrevivencia', impostos: 'sobrevivencia', lazer: 'opcionais', assinaturas: 'opcionais', educacao: 'cultura', outros: 'extras' }, resto: 'opcionais',
  },
  r503020: {
    nome: '50/30/20', resumo: 'Uma regra de proporção: metade para o essencial, 30% para desejos e 20% para o futuro.',
    paraQuem: 'Quem quer começar hoje com uma regra fácil de lembrar, sem cuidar de cada categoria.',
    trabalho: 1, trabalhoTxt: 'Baixo: o app compara o seu mês com a regra.',
    divide: 'Percentuais fixos da renda: 50% necessidades, 30% desejos e 20% para poupar, investir ou quitar dívidas.',
    grupos: [['necessidades', 'Necessidades', 50, 'Contas que você teria de pagar de qualquer jeito'], ['desejos', 'Desejos', 30, 'O que melhora a vida, mas daria para cortar'], ['sobra', 'Poupar e investir', 20, 'O que sobra das receitas depois dos gastos']],
    padrao: { moradia: 'necessidades', alimentacao: 'necessidades', transporte: 'necessidades', saude: 'necessidades', educacao: 'necessidades', impostos: 'necessidades', lazer: 'desejos', assinaturas: 'desejos', outros: 'desejos' }, resto: 'desejos',
  },
  basezero: {
    nome: 'Base zero', resumo: 'Cada real da renda recebe um destino, inclusive a poupança, até sobrar zero para distribuir.',
    paraQuem: 'Quem tem renda previsível e quer controle total, decidindo o mês inteiro antes de ele começar.',
    trabalho: 3, trabalhoTxt: 'Alto: você distribui a renda toda no começo do mês.',
    divide: 'Renda menos os valores de cada centro de custo e da poupança tem de dar zero. Nada fica sem destino.',
    grupos: [], valores: true,
  },
  envelopes: {
    nome: 'Envelopes', resumo: 'Um limite para cada categoria. Quando o envelope esvazia, os gastos dele param até o mês seguinte.',
    paraQuem: 'Quem estoura sempre as mesmas categorias, como delivery, compras ou lazer.',
    trabalho: 2, trabalhoTxt: 'Médio: você define os limites e acompanha o que resta.',
    divide: 'Só as categorias que você escolher ganham limite. O resto da renda fica livre, sem obrigação de distribuir tudo.',
    grupos: [], valores: true,
  },
  potes: {
    nome: 'Seis potes', resumo: 'Percentuais fixos para seis objetivos: hoje, futuro, estudo, diversão e doação.',
    paraQuem: 'Quem quer equilibrar o presente e o futuro e reservar espaço para estudar, se divertir e ajudar alguém.',
    trabalho: 1, trabalhoTxt: 'Baixo: o app compara o seu mês com os seis percentuais.',
    divide: 'Percentuais fixos da renda: 55% necessidades, 10% liberdade financeira, 10% educação, 10% longo prazo, 10% diversão e 5% doação.',
    grupos: [['necessidades', 'Necessidades', 55, 'Contas do dia a dia'], ['sobra', 'Liberdade financeira e longo prazo', 20, 'Investimentos que geram renda e reservas para metas grandes (10% + 10%)'], ['educacao', 'Educação', 10, 'Cursos, livros, formação'], ['diversao', 'Diversão', 10, 'Gastar sem culpa com o que dá prazer'], ['doacao', 'Doação', 5, 'Ajudar pessoas e causas']],
    padrao: { moradia: 'necessidades', alimentacao: 'necessidades', transporte: 'necessidades', saude: 'necessidades', impostos: 'necessidades', outros: 'necessidades', educacao: 'educacao', lazer: 'diversao', assinaturas: 'diversao' }, resto: 'necessidades',
  },
};
export const ORDEM = ['kakebo', 'r503020', 'basezero', 'envelopes', 'potes'];
export const POUPAR = '_poupar';

/** Grupo de cada centro de custo no método, com o padrão para os centros que a pessoa não mexeu. */
export function grupoDe(state, metodo, centro) {
  const m = METODOS[metodo], esc = state.plan.maps[metodo]?.[centro];
  if (!m.grupos.length) return null;
  const ok = new Set(m.grupos.map(g => g[0]).filter(g => g !== 'sobra'));
  return ok.has(esc) ? esc : ok.has(m.padrao[centro]) ? m.padrao[centro] : m.resto;
}

/** Renda usada no plano: a informada, senão as receitas do mês, senão a mediana dos últimos meses. */
export function rendaBase(state, ym) {
  if (state.plan.income > 0) return { valor: state.plan.income, origem: 'informada' };
  const r = summary(state, ym).income; if (r > 0) return { valor: r, origem: 'mes' };
  const t = typical(state).income; if (t > 0) return { valor: t, origem: 'tipica' };
  return { valor: 0, origem: 'nenhuma' };
}

/** Semanas do mês: 1–7, 8–14, 15–21, 22–28 e 29 em diante. */
export const semanaDoMes = iso => Math.min(3, Math.floor((+iso.slice(8, 10) - 1) / 7));
export const SEMANAS = ['Dias 1 a 7', 'Dias 8 a 14', 'Dias 15 a 21', 'Dia 22 ao fim'];

/** Mês planejado: valores por grupo (ou por centro, nos métodos de valores) comparados ao que aconteceu. */
export function planoDoMes(state, ym, metodo = state.plan.method) {
  const m = METODOS[metodo], sm = summary(state, ym), renda = rendaBase(state, ym), meta = state.plan.save;
  const out = { metodo, renda, gasto: sm.spend, sobra: sm.income - sm.spend, receitas: sm.income, investido: sm.invested, linhas: [], semanas: null };
  if (m.grupos.length) {
    const gasto = {}; for (const [c, v] of Object.entries(sm.byCenter)) { const g = grupoDe(state, metodo, c); gasto[g] = (gasto[g] || 0) + v; }
    const livre = metodo === 'kakebo' ? Math.max(0, renda.valor - meta) : 0;
    out.linhas = m.grupos.map(([k, nome, p, ajuda]) => {
      const real = k === 'sobra' ? Math.max(0, sm.income - sm.spend) : gasto[k] || 0;
      const alvo = p != null ? Math.round(renda.valor * p / 100) : null;
      return { chave: k, nome, ajuda, pct: p, alvo, real, realPct: renda.valor > 0 ? real / renda.valor * 100 : 0, sobra: k === 'sobra' };
    });
    if (metodo === 'kakebo') {
      out.meta = meta; out.disponivel = livre; out.resta = livre - sm.spend;
      out.semanas = SEMANAS.map(() => Object.fromEntries(m.grupos.map(g => [g[0], 0])));
      for (const t of state.tx) if (t.date.startsWith(ym) && t.cat !== RECEITA && t.cat !== TRANSF && t.cat !== INVEST) out.semanas[semanaDoMes(t.date)][grupoDe(state, metodo, t.cat)] -= t.amount;
    }
  } else {
    const vals = state.plan.amounts[metodo] || {};
    const centros = state.centers.filter(c => metodo === 'basezero' || vals[c.id] > 0);
    out.linhas = centros.map(c => ({ chave: c.id, nome: c.name, alvo: vals[c.id] || 0, real: sm.byCenter[c.id] || 0 }));
    out.planejado = out.linhas.reduce((s, l) => s + l.alvo, 0);
    if (metodo === 'basezero') { out.poupar = vals[POUPAR] || 0; out.planejado += out.poupar; out.falta = renda.valor - out.planejado; out.poupado = Math.max(0, sm.income - sm.spend); }
    else out.fora = Object.entries(sm.byCenter).filter(([c]) => !(vals[c] > 0)).reduce((s, [, v]) => s + v, 0);
  }
  return out;
}

/** Sugestão de valor por centro: mediana dos últimos meses fechados, arredondada para cima em R$ 10. */
export function sugestaoPorCentro(state, hoje = mesLocal()) {
  const fech = months(state).filter(m => m < hoje), uso = (fech.length ? fech : months(state)).slice(-6), r = {};
  for (const c of state.centers) {
    const v = uso.map(m => summary(state, m).byCenter[c.id] || 0).sort((a, b) => a - b), k = v.length >> 1;
    const med = !v.length ? 0 : v.length % 2 ? v[k] : (v[k - 1] + v[k]) / 2;
    if (med > 0) r[c.id] = Math.ceil(med / 1000) * 1000;
  }
  return r;
}

/** Recomendação pela dor principal, para quem não sabe qual método escolher. */
export const DORES = [
  ['kakebo', 'Não sei para onde vai o meu dinheiro'], ['r503020', 'Quero uma regra simples para começar já'],
  ['envelopes', 'Sempre estouro as mesmas categorias'], ['basezero', 'Quero planejar cada real do mês'], ['potes', 'Quero pensar no futuro sem largar o presente'],
];

/* ---------- Dívidas: bola de neve e avalanche ---------- */
/**
 * Simula a quitação mês a mês com pagamento total constante (mínimos + extra). O que sobra vai para a dívida-alvo:
 * bola de neve = menor saldo primeiro; avalanche = maior juro primeiro. Quando uma dívida acaba, a parcela dela vai para a próxima.
 * Juros em centésimos de ponto percentual ao mês (299 = 2,99% a.m.).
 */
export function simulaDividas(dividas, extra, modo, limite = 600) {
  const ds = dividas.filter(d => d.balance > 0).map(d => ({ ...d, saldo: d.balance, fim: 0, jurosPagos: 0 }));
  if (!ds.length) return { ok: true, meses: 0, juros: 0, ordem: [], total: 0 };
  const orcamento = ds.reduce((s, d) => s + d.min, 0) + Math.max(0, extra);
  let mes = 0, juros = 0, pago = 0;
  const alvo = () => ds.filter(d => d.saldo > 0).sort(modo === 'avalanche' ? (a, b) => b.rate - a.rate || a.saldo - b.saldo : (a, b) => a.saldo - b.saldo || b.rate - a.rate);
  while (ds.some(d => d.saldo > 0) && mes < limite) {
    mes++;
    for (const d of ds) if (d.saldo > 0) { const j = Math.round(d.saldo * d.rate / 10000); d.saldo += j; d.jurosPagos += j; juros += j; }
    let resto = orcamento;
    for (const d of ds) if (d.saldo > 0) { const p = Math.min(d.min, d.saldo, resto); d.saldo -= p; resto -= p; pago += p; }
    for (const d of alvo()) { if (resto <= 0) break; const p = Math.min(d.saldo, resto); d.saldo -= p; resto -= p; pago += p; }
    for (const d of ds) if (d.saldo <= 0 && !d.fim) d.fim = mes;
  }
  const ok = ds.every(d => d.saldo <= 0);
  return { ok, meses: ok ? mes : null, juros, total: pago, ordem: [...ds].sort((a, b) => (a.fim || 1e9) - (b.fim || 1e9)).map(d => ({ id: d.id, nome: d.name, mes: d.fim || null, juros: d.jurosPagos })) };
}
/** Juros do primeiro mês maiores que a parcela mínima: a dívida cresce mesmo pagando o mínimo. */
export const minimoInsuficiente = d => d.balance > 0 && Math.round(d.balance * d.rate / 10000) >= d.min;

/* ---------- Desafio das 52 semanas ---------- */
export const valorSemana = (base, n, invertido) => base * (invertido ? 53 - n : n);
export const TOTAL_52 = 1378; // 1 + 2 + … + 52
export function desafio(d, hoje = new Date()) {
  const feitas = new Set(d.done), guardado = [...feitas].reduce((s, n) => s + valorSemana(d.base, n, d.reverse), 0), total = d.base * TOTAL_52;
  let atual = null; if (d.start) { const ini = new Date(d.start + 'T12:00:00'), dias = Math.floor((hoje - ini) / 864e5); atual = dias < 0 ? 0 : Math.min(52, Math.floor(dias / 7) + 1); }
  const atrasadas = atual ? Array.from({ length: atual }, (_, i) => i + 1).filter(n => !feitas.has(n)).length : 0;
  return { guardado, total, falta: total - guardado, feitas: feitas.size, atual, atrasadas };
}

/* ---------- Contas a vencer ---------- */
const ultimoDia = ym => new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate();
const somaMes = (ym, n) => { const d = new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const diasEntre = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
export const hojeLocal = (d = new Date()) => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
/** Próximo vencimento de cada conta e a situação dela hoje. Mensal: o mês atual, ou o seguinte se já foi paga. */
export function vencimentos(bills, hoje = hojeLocal()) {
  const ym = hoje.slice(0, 7);
  return bills.map(b => {
    let ref = ym, due;
    if (b.kind === 'unica') { due = b.date; ref = due.slice(0, 7); }
    else { if (b.paid.includes(ym)) ref = somaMes(ym, 1); due = `${ref}-${String(Math.min(b.day, ultimoDia(ref))).padStart(2, '0')}`; }
    const pago = b.paid.includes(ref), dias = diasEntre(hoje, due);
    const estado = pago ? 'paga' : dias < 0 ? 'atrasada' : dias === 0 ? 'hoje' : dias <= 5 ? 'breve' : 'futura';
    return { bill: b, due, ref, dias, estado };
  }).sort((a, b) => ({ atrasada: 0, hoje: 1, breve: 2, futura: 3, paga: 4 })[a.estado] - ({ atrasada: 0, hoje: 1, breve: 2, futura: 3, paga: 4 })[b.estado] || a.due.localeCompare(b.due));
}
/** Link para criar o lembrete no Google Agenda (repete todo mês nas contas mensais). Só o nome da conta vai no link. */
export function linkAgenda(b, due) {
  const d = due.replace(/-/g, ''), fim = hojeLocal(new Date(new Date(due + 'T12:00:00').getTime() + 864e5)).replace(/-/g, '');
  const p = new URLSearchParams({ action: 'TEMPLATE', text: `Vence: ${b.name}`, dates: `${d}/${fim}`, details: 'Lembrete criado pela Gaveta.' });
  if (b.kind === 'mensal') p.set('recur', b.day > 28 ? 'RRULE:FREQ=MONTHLY;BYMONTHDAY=-1' : `RRULE:FREQ=MONTHLY;BYMONTHDAY=${b.day}`);
  return 'https://calendar.google.com/calendar/render?' + p;
}

/* ---------- Lançar falando ---------- */
const NUM = /(?:r\$\s*)?(\d{1,3}(?:\.\d{3})+|\d+)(?:[.,](\d{1,2}))?(?:\s*(mil))?(?:\s*(?:reais|real|conto|contos|pila))?(?:\s*e\s*(\d{1,2})\s*centavos)?/i;
const ENTRADA = /\b(recebi|ganhei|entrou|entraram|caiu|ca[ií]ram|depositaram|sal[aá]rio|reembolso|vendi)\b/i;
const VAZIAS = new Set('eu gastei gastou paguei pagou comprei comprou recebi ganhei entrou entraram caiu cairam caíram depositaram vendi hoje ontem anteontem de do da dos das no na nos nas em com um uma uns umas o a os as reais real conto contos pila centavos e pra para por mais foi foram mil r$ meu minha'.split(' '));
/** Transforma uma frase falada em lançamentos: "gastei 68 no mercado e recebi 1.275 de um freela". */
export function lerFala(texto, hoje = hojeLocal()) {
  const ontem = hojeLocal(new Date(new Date(hoje + 'T12:00:00').getTime() - 864e5)), antes = hojeLocal(new Date(new Date(hoje + 'T12:00:00').getTime() - 2 * 864e5));
  const partes = String(texto).replace(/\s+/g, ' ').split(/[;\n]|,(?!\d)|\.(?!\d)|\s+e\s+(?=(?:gastei|paguei|comprei|recebi|ganhei|entrou|caiu|depositaram|vendi|mais|tamb[eé]m|hoje|ontem)\b)|\s+e\s+(?=(?:r\$\s*)?\d)(?!\d{1,2}\s*centavos)/i).map(x => x.trim()).filter(Boolean);
  const out = []; let dirAnterior = 'out', dataAnterior = hoje;
  for (const p of partes) {
    const m = p.match(NUM); if (!m) continue;
    let v = +m[1].replace(/\./g, '') * 100 + (m[2] ? +m[2].padEnd(2, '0') : 0); if (m[3]) v *= 1000; if (m[4]) v += +m[4];
    if (!(v > 0)) continue;
    const dir = ENTRADA.test(p) ? 'in' : /\b(gastei|paguei|comprei|gastou|pagou)\b/i.test(p) ? 'out' : dirAnterior; dirAnterior = dir;
    const date = /\banteontem\b/i.test(p) ? antes : /\bontem\b/i.test(p) ? ontem : /\bhoje\b/i.test(p) ? hoje : dataAnterior; dataAnterior = date;
    const palavras = p.replace(m[0], ' ').toLowerCase().replace(/[^\p{L}\d\s]/gu, ' ').split(/\s+/).filter(w => w && !VAZIAS.has(w));
    const desc = palavras.join(' ').replace(/^./, c => c.toUpperCase()) || (dir === 'in' ? 'Entrada' : 'Gasto');
    out.push({ date, desc, amount: dir === 'in' ? v : -v });
  }
  return out;
}
