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
  pousada: { t: "Pousada", i: "pousada", l: [["mapa", "Dicas de passeio", "🗺️", 0], ["diaria", "Reservar uma noite", "🛏️", 90]] },
};
export const PONTOS = { visita: 50, compra: 20, etapa: 100, passaporte: 300, praia: 200, concha: 10 };
export const ROTEIRO = [
  { k: "agua", t: "Compre água no mercado", c: ["mercado", "posto"], i: "💧" },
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
    concha() { E.conchas += 5; J.soma(PONTOS.concha, "Concha na areia (+5 🐚)"); },
  };
  return J;
}
