// =====================================================
// Li e Marquei — script da landing page
// Os livros ficam no livros.json. Este arquivo lê a lista
// e monta: contador, trechos, destaque 3D, filtros,
// estante e a gaveta de detalhes.
// =====================================================

// ---------- 1. Configurações ----------
// "chave" é o que você escreve em "categorias" no livros.json
const DESTAQUES = [
  { chave: "todos",      nome: "Livros",     icone: '<path d="M2 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H2zM22 5h-7a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h8z"/>' },
  { chave: "favoritos",  nome: "Favoritos",  icone: '<path d="M12 21s-7-4.5-9.5-9A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 9.5 6c-2.5 4.5-9.5 9-9.5 9z"/>' },
  { chave: "ofertas",    nome: "Ofertas",    icone: '<path d="M6 7h12l-1 13H7zM9 7a3 3 0 0 1 6 0"/>' },
  { chave: "indicacoes", nome: "Indicações", icone: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>' },
];
const DIAS_NOVO = 7;          // selo "Novo" por 7 dias
const TEMPO_TICKER = 5000;    // troca de trecho a cada 5 segundos

// ---------- 2. Estado ----------
let livros = [];
let filtro = "todos";

// ---------- 3. Ajudantes ----------
const $ = (s) => document.querySelector(s);
const escapar = (t) => String(t ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const normalizar = (t) => String(t ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const semMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;

function ehNovo(livro) {
  const dias = (Date.now() - new Date(livro.data + "T00:00:00")) / 86400000;
  return dias > -1 && dias < DIAS_NOVO;
}

function nomeCategoria(chave) {
  return (DESTAQUES.find((d) => d.chave === chave) || {}).nome || chave;
}

// Livro 3D: capa de verdade ou capa desenhada se a imagem faltar
function livro3d(livro) {
  const vazia = `<div class="capa-vazia"><b>${escapar(livro.titulo)}</b><small>${escapar(livro.autor)}</small></div>`;
  const capa = livro.capa
    ? `<img src="${escapar(livro.capa)}" alt="Capa de ${escapar(livro.titulo)}" loading="lazy"
         onerror="this.outerHTML=this.dataset.vazia" data-vazia="${escapar(vazia)}">`
    : vazia;
  return `<div class="livro3d"><div class="corpo"><div class="frente">${capa}</div></div></div>`;
}

function avisar(texto) {
  const t = $("#toast");
  t.textContent = texto;
  t.classList.add("on");
  clearTimeout(avisar.timer);
  avisar.timer = setTimeout(() => t.classList.remove("on"), 2200);
}

// ---------- 4. Contador do hero ----------
function montarContador() {
  const ultima = livros[0]?.data;
  const dataBR = ultima ? ultima.split("-").reverse().join("/") : "";
  $("#contador").innerHTML = `<b>${livros.length}</b> livros na estante${dataBR ? ` · atualizado em ${dataBR}` : ""}`;
}

// ---------- 5. Ticker: trechos passando sozinhos ----------
function montarTicker() {
  const comTrecho = livros.filter((l) => l.trecho);
  const caixa = $("#ticker");
  if (!comTrecho.length) { caixa.hidden = true; return; }

  let i = 0;
  caixa.setAttribute("role", "button");
  caixa.tabIndex = 0;
  caixa.innerHTML = `
    <p class="frase"></p>
    <p class="de"></p>
    <div class="pontos">${comTrecho.slice(0, 6).map(() => "<i></i>").join("")}</div>`;

  const mostrar = () => {
    const l = comTrecho[i];
    caixa.querySelector(".frase").textContent = l.trecho;
    caixa.querySelector(".de").textContent = `${l.titulo} · ${l.autor} — toque para ver o livro`;
    caixa.querySelectorAll(".pontos i").forEach((p, n) => p.classList.toggle("on", n === i % 6));
    caixa.dataset.id = l.id;
  };
  mostrar();

  // troca com fade: tira, espera, troca o texto, mostra de novo
  if (comTrecho.length > 1 && !semMovimento) {
    setInterval(() => {
      caixa.classList.add("troca");
      setTimeout(() => { i = (i + 1) % comTrecho.length; mostrar(); caixa.classList.remove("troca"); }, 500);
    }, TEMPO_TICKER);
  }

  const abrirAtual = () => abrirGaveta(caixa.dataset.id);
  caixa.addEventListener("click", abrirAtual);
  caixa.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrirAtual(); } });
}

// ---------- 6. Destaque: o livro mais recente em 3D ----------
function montarDestaque() {
  const l = livros.find((x) => x.destaque) || livros[0];  // "destaque": true fixa um livro
  if (!l) return;
  $("#destaque").innerHTML = `
    ${livro3d(l)}
    <div>
      <span class="etiqueta">${ehNovo(l) ? "Novo no feed" : "Em destaque"}</span>
      <h3>${escapar(l.titulo)}</h3>
      <p class="autor">${escapar(l.autor)}</p>
      ${l.trecho ? `<p class="trecho">“${escapar(l.trecho)}”</p>` : ""}
      <a class="comprar" href="${escapar(l.link)}" target="_blank" rel="noopener sponsored nofollow">Ver na Amazon →</a>
    </div>`;

  // o livro inclina seguindo o dedo/mouse
  const caixa = $("#destaque");
  const corpo = caixa.querySelector(".corpo");
  if (semMovimento) return;
  caixa.addEventListener("pointermove", (e) => {
    const r = caixa.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    corpo.style.transform = `rotateY(${-22 + x * 30}deg) rotateX(${4 - y * 16}deg)`;
  });
  caixa.addEventListener("pointerleave", () => { corpo.style.transform = ""; });
}

// ---------- 7. Filtros (destaques) com contagem ----------
function montarChips() {
  const contar = (chave) => chave === "todos"
    ? livros.length
    : livros.filter((l) => (l.categorias || []).includes(chave)).length;

  $("#chips").innerHTML = DESTAQUES.map((d) => `
    <button class="chip" type="button" data-chave="${d.chave}" aria-pressed="${d.chave === filtro}">
      <span class="bola">
        <svg viewBox="0 0 24 24" fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d.icone}</svg>
        <span class="qtd">${contar(d.chave)}</span>
      </span>
      ${d.nome}
    </button>`).join("");

  $("#chips").addEventListener("click", (e) => {
    const b = e.target.closest(".chip");
    if (!b) return;
    filtro = b.dataset.chave;
    document.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", c.dataset.chave === filtro));
    montarGrade();
  });
}

// ---------- 8. Estante ----------
function montarGrade() {
  const busca = normalizar($("#busca").value.trim());
  const visiveis = livros.filter((l) =>
    (filtro === "todos" || (l.categorias || []).includes(filtro)) &&
    (!busca || normalizar(`${l.titulo} ${l.autor} ${l.trecho}`).includes(busca)));

  $("#grade").innerHTML = visiveis.map((l, n) => `
    <li class="reveal" style="transition-delay:${Math.min(n, 6) * 70}ms">
      <button class="cartao" type="button" data-id="${escapar(l.id)}">
        ${livro3d(l)}
        <span>
          ${ehNovo(l) ? '<span class="novo">● Novo no feed</span>' : ""}
          <span class="nome" style="display:block">${escapar(l.titulo)}</span>
          <span class="autor">${escapar(l.autor)}</span>
        </span>
      </button>
    </li>`).join("");

  const aviso = $("#aviso");
  aviso.hidden = visiveis.length > 0;
  aviso.textContent = "Nenhum livro encontrado por aqui. Tente outra palavra ou outro destaque.";
  observarEntradas();
}

// ---------- 9. Gaveta de detalhes ----------
function abrirGaveta(id) {
  const l = livros.find((x) => x.id === id);
  if (!l) return;
  const tags = (l.categorias || []).map((c) => `<span>${escapar(nomeCategoria(c))}</span>`).join("");

  $("#gaveta-corpo").innerHTML = `
    <div class="puxador"></div>
    <button class="fechar" type="button" aria-label="Fechar">×</button>
    <div class="topo">
      ${livro3d(l)}
      <div>
        <h3 id="gaveta-titulo">${escapar(l.titulo)}</h3>
        <p class="autor">${escapar(l.autor)}</p>
        ${tags ? `<div class="tags">${tags}</div>` : ""}
      </div>
    </div>
    ${l.trecho ? `<blockquote>${escapar(l.trecho)}</blockquote>` : ""}
    <div class="acoes">
      <a class="comprar" href="${escapar(l.link)}" target="_blank" rel="noopener sponsored nofollow">Ver na Amazon →</a>
      <button class="secundario" type="button" data-compartilhar>Compartilhar</button>
    </div>`;

  const gaveta = $("#gaveta");
  if (!gaveta.open) gaveta.showModal();
  history.replaceState(null, "", "#" + l.id);   // o endereço vira o link direto do livro

  gaveta.querySelector(".fechar").onclick = () => gaveta.close();
  gaveta.querySelector("[data-compartilhar]").onclick = () => compartilhar(l);
}

async function compartilhar(l) {
  const url = location.origin + location.pathname + "#" + l.id;
  try {
    if (navigator.share) {
      await navigator.share({ title: l.titulo, text: `${l.titulo} — indicação do Li e Marquei`, url });
    } else {
      await navigator.clipboard.writeText(url);
      avisar("Link copiado!");
    }
  } catch { /* a pessoa cancelou o compartilhamento: não faz nada */ }
}

function configurarGaveta() {
  const gaveta = $("#gaveta");
  // tocar fora do conteúdo fecha
  gaveta.addEventListener("click", (e) => { if (e.target === gaveta) gaveta.close(); });
  gaveta.addEventListener("close", () => history.replaceState(null, "", location.pathname));
  // tocar num livro da estante abre
  $("#grade").addEventListener("click", (e) => {
    const c = e.target.closest(".cartao");
    if (c) abrirGaveta(c.dataset.id);
  });
}

// ---------- 10. Animação de entrada ao rolar ----------
const observador = "IntersectionObserver" in window
  ? new IntersectionObserver((itens) => itens.forEach((it) => {
      if (it.isIntersecting) { it.target.classList.add("in"); observador.unobserve(it.target); }
    }), { threshold: 0.12 })
  : null;

function observarEntradas() {
  document.querySelectorAll(".reveal:not(.in)").forEach((el) =>
    observador ? observador.observe(el) : el.classList.add("in"));
}

// ---------- 11. Barra do topo aparece ao rolar ----------
function configurarBarra() {
  const barra = $("#barra");
  const atualizar = () => barra.classList.toggle("visivel", scrollY > 160);
  addEventListener("scroll", atualizar, { passive: true });
  atualizar();
}

// ---------- 12. Começo de tudo ----------
async function iniciar() {
  configurarBarra();
  configurarGaveta();
  try {
    const resposta = await fetch("livros.json", { cache: "no-cache" });
    livros = await resposta.json();
    livros.sort((a, b) => String(b.data).localeCompare(String(a.data)));  // mais recentes primeiro
  } catch (erro) {
    console.error("Não consegui ler o livros.json:", erro);
    $("#aviso").hidden = false;
    $("#aviso").textContent = "Não foi possível carregar os livros agora. Tente atualizar a página.";
    return;
  }

  montarContador();
  montarTicker();
  montarDestaque();
  montarChips();
  montarGrade();
  $("#busca").addEventListener("input", montarGrade);
  observarEntradas();

  // link direto: seusite.netlify.app/#id-do-livro abre a gaveta daquele livro
  const id = decodeURIComponent(location.hash.slice(1));
  if (id) abrirGaveta(id);
}

iniciar();
