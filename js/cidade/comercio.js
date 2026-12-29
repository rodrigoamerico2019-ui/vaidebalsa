// Comércios: o que cada um vende, passaporte, conchas (moeda do jogo) e pontos
export const PRODUTOS = {
  mercado: { t: "Mercado", i: "mercado", l: [["agua", "Água gelada", "💧", 5], ["gelo", "Saco de gelo", "🧊", 12], ["fruta", "Frutas da estação", "🍍", 10], ["carvao", "Carvão", "🔥", 18]] },
  farmacia: { t: "Farmácia", i: "farmacia", l: [["protetor", "Protetor solar", "🧴", 25], ["repelente", "Repelente de borrachudo", "🦟", 20], ["curativo", "Curativos", "🩹", 8]] },
  restaurante: { t: "Restaurante", i: "restaurante", l: [["peixe", "Peixe grelhado", "🐟", 45], ["prato", "Prato do dia", "🍛", 28], ["suco", "Suco natural", "🍹", 12]] },
  moda: { t: "Moda praia", i: "moda", l: [["canga", "Canga", "🏖️", 22], ["chapeu", "Chapéu", "👒", 25], ["chinelo", "Chinelo", "🩴", 18]] },
  loja: { t: "Loja", i: "moda", l: [["ima", "Ímã de geladeira", "🧲", 8], ["camiseta", "Camiseta de Ilhabela", "👕", 35], ["bone", "Boné", "🧢", 22]] },
  sorvete: { t: "Sorveteria", i: "sorvete", l: [["sorvete", "Casquinha", "🍦", 10], ["acai", "Açaí na tigela", "🍧", 18]] },
  padaria: { t: "Padaria e café", i: "sorvete", l: [["pao", "Pão na chapa", "🥖", 9], ["cafe", "Café", "☕", 6], ["bolo", "Fatia de bolo", "🍰", 11]] },
  lanche: { t: "Lanchonete", i: "restaurante", l: [["lanche", "Lanche da casa", "🍔", 26], ["batata", "Batata frita", "🍟", 15], ["suco", "Suco natural", "🍹", 12]] },
  banco: { t: "Caixa eletrônico", i: "pousada", l: [["saque", "Pegar 50 conchas", "🐚", -50]] },
  posto: { t: "Posto", i: "mercado", l: [["ducha", "Ducha no carro", "🚿", 15], ["agua", "Água gelada", "💧", 6]] },
  bebidas: { t: "Água, refrigerante, gelo e coco", i: "bebidas", l: [["agua", "Água gelada", "💧", 4], ["refri", "Refrigerante", "🥤", 7], ["coco", "Coco gelado", "🥥", 9], ["gelo", "Saco de gelo", "🧊", 12]] },
  frade: { t: "Supermercado", i: "frutas", sec: [
    { n: "Hortifrúti", i: "frutas", l: [["fruta", "Frutas da estação", "🍌", 8], ["salada", "Verduras", "🥬", 6], ["tomate", "Tomates", "🍅", 5]] },
    { n: "Mercearia", i: "mercado", l: [["agua", "Água gelada", "💧", 4], ["cafe500", "Café 500 g", "☕", 16], ["carvao", "Carvão", "🔥", 18], ["gelo", "Saco de gelo", "🧊", 11]] },
    { n: "Caixas", i: "caixas", l: [["sacola", "Sacola retornável", "🛍️", 3], ["chocolate", "Chocolate", "🍫", 6]] }] },
  igreja: { t: "Igreja Batista", i: "culto", l: [] },
  prefeitura: { t: "Paço Municipal", i: "pousada", l: [["mapa", "Mapa e informações da cidade", "🗺️", 0]] },
  pousada: { t: "Pousada", i: "pousada", l: [["mapa", "Dicas de passeio", "🗺️", 0], ["diaria", "Reservar uma noite", "🛏️", 90]] },
};
// cultos divulgados pela igreja: quinta 20h-22h; domingo 9h30-12h e 19h-21h30
export const CULTOS = [[0, 9.5, 12], [0, 19, 21.5], [4, 20, 22]];
export const temCulto = (dia, h) => CULTOS.find((c) => c[0] === dia && h >= c[1] && h < c[2]) || null;
export const proxCulto = (dia, h) => CULTOS.map((c) => ({ c, f: ((c[0] - dia) * 24 + c[1] - h + 168) % 168 })).sort((a, b) => a.f - b.f)[0].c;
export const PONTOS = { visita: 50, compra: 20, etapa: 100, passaporte: 300, praia: 200, concha: 10 };
export const ROTEIRO = [
  { k: "agua", t: "Compre água no mercado", c: ["mercado", "posto", "bebidas"], i: "💧" },
  { k: "protetor", t: "Pegue protetor solar na farmácia", c: ["farmacia"], i: "🧴" },
  { k: "comer", t: "Coma alguma coisa", c: ["restaurante", "lanche", "padaria", "sorvete"], i: "🍽️" },
  { k: "praia", t: "Chegue à praia do Perequê", c: null, i: "🏖️" },
];
const COMIDA = ["peixe", "prato", "lanche", "batata", "pao", "bolo", "sorvete", "acai"];

export function criaJogoComercio(ls) {
  const base = () => ({ pts: 0, conchas: 150, vis: {}, cats: {}, saco: {}, rot: {}, pass: false, saque: 0 });
  let E = base(); try { const s = JSON.parse(ls("vdb-cidade") || "null"); if (s) E = { ...E, ...s }; } catch (e) {}
  const salva = () => ls("vdb-cidade", JSON.stringify(E));
  const J = {
    get E() { return E; }, zera() { E = base(); salva(); },
    fala: () => {}, // (texto, pontos)
    soma(n, por) { E.pts += n; J.fala(por, n); salva(); },
    multa(n) { E.pts = Math.max(0, E.pts - n); salva(); },
    etapa(k) { if (E.rot[k]) return; E.rot[k] = 1; J.soma(k === "praia" ? PONTOS.praia : PONTOS.etapa, "Roteiro: " + ROTEIRO.find((r) => r.k === k).t.toLowerCase()); },
    atual() { return ROTEIRO.find((r) => !E.rot[r.k]); },
    entra(l) { const dobro = l.par ? 2 : 1; if (!E.vis[l.id]) { E.vis[l.id] = 1; J.soma(PONTOS.visita * dobro, "Primeira visita" + (l.par ? " a parceiro (em dobro)" : "")); } if (!E.cats[l.c]) { E.cats[l.c] = 1; if (Object.keys(E.cats).length >= 5 && !E.pass) { E.pass = true; J.soma(PONTOS.passaporte, "Passaporte da Ilha: 5 tipos de comércio"); } } salva(); },
    compra(l, it) { const [k, n, , p] = it; if (p < 0) { if (E.saque >= 3) return "Você já pegou o máximo de conchas hoje."; E.saque++; E.conchas -= p; salva(); return ""; } if (E.conchas < p) return "Faltam conchas. Ache mais na areia da praia ou no caixa."; E.conchas -= p; E.saco[k] = (E.saco[k] || 0) + 1; J.soma(PONTOS.compra * (l.par ? 2 : 1), n); if (k === "agua") J.etapa("agua"); if (k === "protetor") J.etapa("protetor"); if (COMIDA.includes(k)) J.etapa("comer"); salva(); return ""; },
    paga(n) { if (E.conchas < n) return false; E.conchas -= n; salva(); return true; },
    concha() { E.conchas += 5; J.soma(PONTOS.concha, "Concha na areia (+5 🐚)"); },
  };
  return J;
}
