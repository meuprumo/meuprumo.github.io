export const RECEITA = '_receita', TRANSF = '_transf', INVEST = '_invest';
export const SPECIAL = [{ id: RECEITA, name: 'Receita' }, { id: TRANSF, name: 'Transferência entre contas' }, { id: INVEST, name: 'Investimento ou resgate' }];
export const DEFAULT_CENTERS = [
  ['moradia', 'Moradia'], ['alimentacao', 'Alimentação'], ['transporte', 'Transporte'], ['saude', 'Saúde'], ['educacao', 'Educação'],
  ['lazer', 'Lazer'], ['assinaturas', 'Assinaturas'], ['impostos', 'Impostos e taxas'], ['outros', 'Outros'],
].map(([id, name]) => ({ id, name }));
export const CLASSES = {
  posfixado: 'Pós-fixado', prefixado: 'Prefixado', ipca: 'IPCA+', fundos: 'Fundos de investimento', fii: 'Fundos imobiliários',
  etf: 'ETFs', acoes: 'Ações', exterior: 'Exterior e BDRs', cripto: 'Criptoativos', outros: 'Outros',
};
export const uid = () => crypto.randomUUID();
export const emptyState = () => ({ schema: 1, demo: false, centers: DEFAULT_CENTERS.map(c => ({ ...c })), rules: [], tx: [], accounts: [], imports: [], assets: [], profile: null, consent: null, backupAt: '', groups: [], plan: emptyPlan(), tools: emptyTools(), bills: [] });
export const emptyPlan = () => ({ method: '', income: 0, save: 0, maps: {}, amounts: {}, notes: {} });
export const emptyTools = () => ({ debts: [], extra: 0, desafio: { start: '', base: 100, reverse: false, done: [] } });
const METODOS = ['kakebo', 'r503020', 'basezero', 'envelopes', 'potes'], GRUPOS = ['sobrevivencia', 'opcionais', 'cultura', 'extras', 'necessidades', 'desejos', 'educacao', 'diversao', 'doacao'];

const S = (v, n = 300) => typeof v === 'string' ? v.slice(0, n) : '';
const D = v => /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '';
const I = v => Number.isSafeInteger(v) ? v : 0;
const L = v => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [];

/** Aceita qualquer objeto (inclusive cópia restaurada) e devolve um estado íntegro. */
export function normalizeState(o) {
  const s = emptyState(); if (!o || typeof o !== 'object') return s;
  const centers = L(o.centers).map(c => ({ id: S(c.id, 60), name: S(c.name, 40) })).filter(c => c.id && c.name && !c.id.startsWith('_'));
  if (centers.length) s.centers = centers;
  if (!s.centers.some(c => c.id === 'outros')) s.centers.push({ id: 'outros', name: 'Outros' });
  const ok = new Set([...s.centers, ...SPECIAL].map(c => c.id)), cat = c => ok.has(c) ? c : 'outros';
  s.demo = o.demo === true;
  s.tx = L(o.tx).map(t => ({ id: S(t.id, 60) || uid(), date: D(t.date), desc: S(t.desc), amount: I(t.amount), cat: cat(t.cat), account: S(t.account, 80), fitid: S(t.fitid, 120), importId: S(t.importId, 60), review: t.review === true, manual: t.manual === true, ...(t.demo === true && { demo: true }) })).filter(t => t.date && t.amount);
  s.rules = L(o.rules).map(r => ({ key: S(r.key, 80), dir: r.dir === 'in' ? 'in' : 'out', cat: cat(r.cat) })).filter(r => r.key.length >= 3);
  s.accounts = L(o.accounts).map(a => ({ name: S(a.name, 80), type: a.type === 'cartao' ? 'cartao' : 'conta', ext: S(a.ext, 120), ...(a.demo === true && { demo: true }) })).filter(a => a.name);
  s.imports = L(o.imports).map(i => ({ id: S(i.id, 60), file: S(i.file, 160), at: S(i.at, 40), kind: i.kind === 'carteira' ? 'carteira' : 'extrato', account: S(i.account, 80), count: I(i.count), balance: Number.isSafeInteger(i.balance) ? i.balance : null, balanceDate: D(i.balanceDate), ...(i.demo === true && { demo: true }) }));
  s.assets = L(o.assets).map(a => ({ id: S(a.id, 60) || uid(), name: S(a.name, 160), cls: CLASSES[a.cls] ? a.cls : 'outros', issuer: S(a.issuer, 120), inst: S(a.inst, 120), value: I(a.value), issue: D(a.issue), maturity: D(a.maturity), liquid: a.liquid === true, source: a.source === 'b3' ? 'b3' : 'manual', refDate: D(a.refDate), ...(a.demo === true && { demo: true }) })).filter(a => a.name && a.value > 0);
  if (o.profile && typeof o.profile === 'object' && o.profile.answers && typeof o.profile.answers === 'object')
    s.profile = { answers: Object.fromEntries(Object.entries(o.profile.answers).filter(([k, v]) => /^[a-z]{1,20}$/.test(k) && Number.isInteger(v) && v >= 0 && v <= 3)), date: D(o.profile.date), ...(o.profile.demo === true && { demo: true }) };
  s.backupAt = S(o.backupAt, 40);
  // Grupos de finanças compartilhadas: só existem no cofre pessoal (a chave do grupo é segredo de cada membro).
  s.groups = L(o.groups).map(g => ({ id: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(g.id) ? g.id : '', name: S(g.name, 60) || 'Grupo', key: /^[A-Za-z0-9+/]{43}=$/.test(g.key) ? g.key : '' })).filter((g, i, a) => g.id && g.key && a.findIndex(x => x.id === g.id) === i);
  // Planejamento do mês e ferramentas (ficam no cofre cifrado, como o resto).
  const P = o.plan && typeof o.plan === 'object' ? o.plan : {}, V = v => Number.isSafeInteger(v) && v >= 0 && v < 1e12 ? v : 0, obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const centros = new Set(s.centers.map(c => c.id));
  s.plan = { method: METODOS.includes(P.method) ? P.method : '', income: V(P.income), save: V(P.save),
    maps: Object.fromEntries(Object.entries(obj(P.maps)).filter(([m]) => METODOS.includes(m)).map(([m, x]) => [m, Object.fromEntries(Object.entries(obj(x)).filter(([c, g]) => centros.has(c) && GRUPOS.includes(g)))])),
    amounts: Object.fromEntries(Object.entries(obj(P.amounts)).filter(([m]) => m === 'basezero' || m === 'envelopes').map(([m, x]) => [m, Object.fromEntries(Object.entries(obj(x)).filter(([c, v]) => (centros.has(c) || c === '_poupar') && V(v) > 0))])),
    notes: Object.fromEntries(Object.entries(obj(P.notes)).filter(([k, v]) => /^\d{4}-\d{2}$/.test(k) && typeof v === 'string' && v.trim()).sort().slice(-24).map(([k, v]) => [k, v.slice(0, 2000)])) };
  const T = obj(o.tools), DS = obj(T.desafio);
  s.tools = { debts: L(T.debts).map(d => ({ id: S(d.id, 60) || uid(), name: S(d.name, 60) || 'Dívida', balance: V(d.balance), rate: Number.isInteger(d.rate) && d.rate >= 0 && d.rate <= 10000 ? d.rate : 0, min: V(d.min) })).filter(d => d.balance > 0).slice(0, 30), extra: V(T.extra),
    desafio: { start: D(DS.start), base: V(DS.base) || 100, reverse: DS.reverse === true, done: [...new Set(Array.isArray(DS.done) ? DS.done.filter(n => Number.isInteger(n) && n >= 1 && n <= 52) : [])].sort((a, b) => a - b) } };
  // Contas a vencer: mensais (dia do mês) ou únicas (data). paid guarda os meses pagos (AAAA-MM).
  s.bills = L(o.bills).map(b => ({ id: S(b.id, 60) || uid(), name: S(b.name, 60), amount: V(b.amount), kind: b.kind === 'unica' ? 'unica' : 'mensal', day: Number.isInteger(b.day) && b.day >= 1 && b.day <= 31 ? b.day : 1, date: D(b.date), cat: centros.has(b.cat) ? b.cat : '', paid: [...new Set(Array.isArray(b.paid) ? b.paid.filter(m => /^\d{4}-\d{2}$/.test(m)) : [])].sort().slice(-36) })).filter(b => b.name && (b.kind === 'mensal' || b.date)).slice(0, 100);
  if (o.consent) s.consent = { version: S(o.consent.version, 20), date: S(o.consent.date, 40) };
  return s;
}
