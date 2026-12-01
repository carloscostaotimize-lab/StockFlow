const CHAVE = "stockflow-dados";
const $ = id => document.getElementById(id);
const fmtData = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const hoje = () => fmtData(new Date());
const diasAtras = n => { const d = new Date(); d.setDate(d.getDate() - n); return fmtData(d); };
const brl = v => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Dados de demonstração (exemplos, não são dados reais)
function demo() {
  return {
    produtos: [
      { id: 1, nome: "Parafuso 6mm (caixa)", sku: "PAR-006", categoria: "Ferragens", custo: 12, preco: 20, qtd: 120, min: 40 },
      { id: 2, nome: "Fita isolante", sku: "FIT-001", categoria: "Elétrica", custo: 4.5, preco: 9, qtd: 18, min: 30 },
      { id: 3, nome: "Cabo flexível 2,5mm (rolo)", sku: "CAB-025", categoria: "Elétrica", custo: 180, preco: 260, qtd: 4, min: 10 },
      { id: 4, nome: "Tinta branca 18L", sku: "TIN-018", categoria: "Pintura", custo: 210, preco: 320, qtd: 0, min: 5 },
      { id: 5, nome: "Luva de proteção", sku: "LUV-010", categoria: "Segurança", custo: 7, preco: 14, qtd: 75, min: 25 }
    ],
    movs: [
      { id: 101, data: diasAtras(3), produtoId: 1, produtoNome: "Parafuso 6mm (caixa)", tipo: "entrada", qtd: 60, obs: "Reposição" },
      { id: 102, data: diasAtras(2), produtoId: 4, produtoNome: "Tinta branca 18L", tipo: "saida", qtd: 5, obs: "Obra do cliente" },
      { id: 103, data: diasAtras(1), produtoId: 2, produtoNome: "Fita isolante", tipo: "saida", qtd: 12, obs: "Uso interno" },
      { id: 104, data: diasAtras(1), produtoId: 5, produtoNome: "Luva de proteção", tipo: "entrada", qtd: 50, obs: "Compra mensal" }
    ]
  };
}

let dados;
try { dados = JSON.parse(localStorage.getItem(CHAVE)) || demo(); } catch (e) { dados = demo(); }
const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(dados)); } catch (e) {} };

function aviso(texto, erro) {
  const a = $("aviso");
  a.textContent = texto;
  a.className = erro ? "erro" : "ok";
  a.hidden = false;
  clearTimeout(aviso.t);
  aviso.t = setTimeout(() => { a.hidden = true; }, 3500);
}

function status(p) {
  if (p.qtd === 0) return ["Sem estoque", "vermelho"];
  if (p.qtd <= p.min / 2) return ["Crítico", "vermelho"];
  if (p.qtd <= p.min) return ["Baixo", "laranja"];
  return ["Normal", "verde"];
}

const linhaMov = m => `<tr><td>${m.data.split("-").reverse().join("/")}</td><td>${esc(m.produtoNome)}</td><td><span class="selo ${m.tipo === "entrada" ? "verde" : "azul"}">${m.tipo === "entrada" ? "Entrada" : "Saída"}</span></td><td>${m.qtd}</td><td>${esc(m.obs || "")}</td></tr>`;
const cabecaMov = "<thead><tr><th>Data</th><th>Produto</th><th>Tipo</th><th>Qtd</th><th>Observação</th></tr></thead>";

function telaDashboard() {
  const P = dados.produtos, mes = hoje().slice(0, 7);
  const soma = t => dados.movs.filter(m => m.tipo === t && m.data.startsWith(mes)).reduce((s, m) => s + m.qtd, 0);
  const kpis = [
    ["Produtos cadastrados", P.length, ""],
    ["Itens em estoque", P.reduce((s, p) => s + p.qtd, 0), ""],
    ["Estoque baixo", P.filter(p => p.qtd > 0 && p.qtd <= p.min).length, "alerta"],
    ["Sem estoque", P.filter(p => p.qtd === 0).length, "alerta"],
    ["Valor do estoque", brl(P.reduce((s, p) => s + p.qtd * p.custo, 0)), ""],
    ["Entradas no mês", soma("entrada"), "bom"],
    ["Saídas no mês", soma("saida"), ""]
  ];
  const cat = {};
  P.forEach(p => { cat[p.categoria] = (cat[p.categoria] || 0) + p.qtd; });
  const max = Math.max(1, ...Object.values(cat));
  const barras = Object.entries(cat).map(([c, q]) => `<div class="barra"><span>${esc(c)}</span><div><i style="width:${q / max * 100}%"></i></div><b>${q}</b></div>`).join("") || '<p class="vazio">Nenhum produto cadastrado. Vá em Produtos para começar.</p>';
  const rec = dados.movs.slice(-5).reverse().map(linhaMov).join("");
  $("dashboard").innerHTML = `<h2>Dashboard</h2>
    <div class="kpis">${kpis.map(k => `<div class="card kpi"><small>${k[0]}</small><b class="${k[2] && k[1] > 0 ? k[2] : (k[2] === "bom" ? "bom" : "")}">${k[1]}</b></div>`).join("")}</div>
    <div class="card"><h3>Estoque por categoria (itens)</h3>${barras}</div>
    <h3>Últimas movimentações</h3>
    <div class="tabela">${rec ? `<table>${cabecaMov}<tbody>${rec}</tbody></table>` : '<p class="vazio">Nenhuma movimentação ainda.</p>'}</div>`;
}

function linhasProdutos(filtro) {
  const f = filtro.trim().toLowerCase();
  const lista = dados.produtos.filter(p => p.nome.toLowerCase().includes(f) || p.sku.toLowerCase().includes(f));
  if (!lista.length) return '<tr><td colspan="7" class="vazio">Nenhum produto encontrado.</td></tr>';
  return lista.map(p => {
    const [t, c] = status(p);
    return `<tr><td>${esc(p.nome)}</td><td>${esc(p.sku)}</td><td>${esc(p.categoria)}</td><td>${p.qtd}</td><td>${brl(p.qtd * p.custo)}</td><td><span class="selo ${c}">${t}</span></td><td><button class="excluir" data-id="${p.id}">Excluir</button></td></tr>`;
  }).join("");
}

function telaProdutos() {
  $("produtos").innerHTML = `<h2>Produtos</h2>
    <form id="fProd" class="card grade">
      <input name="nome" placeholder="Nome" required>
      <input name="sku" placeholder="SKU (código)" required>
      <input name="categoria" placeholder="Categoria" required>
      <input name="custo" type="number" step="0.01" min="0" placeholder="Custo (R$)" required>
      <input name="preco" type="number" step="0.01" min="0" placeholder="Preço de venda (R$)" required>
      <input name="qtd" type="number" step="1" min="0" placeholder="Quantidade inicial" required>
      <input name="min" type="number" step="1" min="0" placeholder="Estoque mínimo" required>
      <button class="primario">Cadastrar produto</button>
    </form>
    <input id="busca" class="busca" placeholder="Pesquisar por nome ou SKU">
    <div class="tabela"><table><thead><tr><th>Nome</th><th>SKU</th><th>Categoria</th><th>Qtd</th><th>Valor (custo)</th><th>Situação</th><th></th></tr></thead><tbody id="corpoProd"></tbody></table></div>`;
  const corpo = $("corpoProd"), busca = $("busca");
  corpo.innerHTML = linhasProdutos("");
  busca.oninput = () => { corpo.innerHTML = linhasProdutos(busca.value); };

  $("fProd").onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    const sku = d.sku.trim().toUpperCase();
    const qtd = Number(d.qtd), min = Number(d.min);
    if (dados.produtos.some(p => p.sku === sku)) return aviso("Já existe um produto com esse SKU.", true);
    if (!Number.isInteger(qtd) || qtd < 0 || !Number.isInteger(min) || min < 0) return aviso("Quantidade e estoque mínimo devem ser números inteiros, sem negativos.", true);
    const p = { id: Date.now(), nome: d.nome.trim(), sku, categoria: d.categoria.trim(), custo: Number(d.custo), preco: Number(d.preco), qtd, min };
    dados.produtos.push(p);
    if (qtd > 0) dados.movs.push({ id: Date.now() + 1, data: hoje(), produtoId: p.id, produtoNome: p.nome, tipo: "entrada", qtd, obs: "Estoque inicial" });
    salvar();
    e.target.reset();
    busca.value = "";
    corpo.innerHTML = linhasProdutos("");
    aviso("Produto cadastrado.");
  };

  corpo.onclick = e => {
    const b = e.target.closest(".excluir");
    if (!b) return;
    const p = dados.produtos.find(x => String(x.id) === b.dataset.id);
    if (p && confirm(`Excluir "${p.nome}"? O histórico de movimentações será mantido.`)) {
      dados.produtos = dados.produtos.filter(x => x.id !== p.id);
      salvar();
      corpo.innerHTML = linhasProdutos(busca.value);
      aviso("Produto excluído.");
    }
  };
}

function telaMovs() {
  const opcoes = dados.produtos.map(p => `<option value="${p.id}">${esc(p.nome)} (estoque: ${p.qtd})</option>`).join("");
  const hist = dados.movs.slice().reverse().map(linhaMov).join("");
  $("movimentacoes").innerHTML = `<h2>Movimentações</h2>
    ${dados.produtos.length ? `<form id="fMov" class="card grade">
      <select name="produto" required>${opcoes}</select>
      <select name="tipo"><option value="entrada">Entrada</option><option value="saida">Saída</option></select>
      <input name="qtd" type="number" step="1" min="1" placeholder="Quantidade" required>
      <input name="obs" placeholder="Observação ou motivo">
      <button class="primario">Registrar</button>
    </form>` : '<p class="vazio">Cadastre um produto antes de registrar movimentações.</p>'}
    <h3>Histórico (não pode ser alterado)</h3>
    <div class="tabela">${hist ? `<table>${cabecaMov}<tbody>${hist}</tbody></table>` : '<p class="vazio">Nenhuma movimentação ainda.</p>'}</div>`;
  const f = $("fMov");
  if (!f) return;
  f.onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f));
    const p = dados.produtos.find(x => String(x.id) === d.produto);
    const qtd = Number(d.qtd);
    if (!p) return aviso("Escolha um produto.", true);
    if (!Number.isInteger(qtd) || qtd <= 0) return aviso("A quantidade deve ser um número inteiro maior que zero.", true);
    if (d.tipo === "saida" && qtd > p.qtd) return aviso("Saída maior que o estoque disponível.", true);
    p.qtd += d.tipo === "entrada" ? qtd : -qtd;
    dados.movs.push({ id: Date.now(), data: hoje(), produtoId: p.id, produtoNome: p.nome, tipo: d.tipo, qtd, obs: d.obs.trim() });
    salvar();
    telaMovs();
    aviso("Movimentação registrada.");
  };
}

const telas = { dashboard: telaDashboard, produtos: telaProdutos, movimentacoes: telaMovs };
function mostrar(nome) {
  document.querySelectorAll(".view").forEach(v => { v.hidden = v.id !== nome; });
  document.querySelectorAll("nav button").forEach(b => b.classList.toggle("ativo", b.dataset.view === nome));
  telas[nome]();
}
document.querySelectorAll("nav button").forEach(b => { b.onclick = () => mostrar(b.dataset.view); });
$("reset").onclick = () => {
  if (confirm("Voltar aos dados de demonstração? Tudo o que você cadastrou será apagado.")) {
    dados = demo();
    salvar();
    mostrar("dashboard");
    aviso("Dados de demonstração restaurados.");
  }
};
mostrar("dashboard");
