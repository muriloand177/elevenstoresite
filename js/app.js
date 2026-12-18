import {
  STORE, CATEGORIES, COLLECTIONS, PRODUCTS, SORT_OPTIONS,
  getProduct, getCollection, getCollectionProducts, getCategoryName,
  parseSortOrder, replaceCatalog, searchProducts, sortProducts,
} from "./data.js";
import { fetchSupabaseCatalog } from "./catalogo-supabase.js";
import { fetchSupabaseBanners } from "./banners-supabase.js";
import {
  FREE_SHIPPING_FROM, MAX_INSTALLMENTS, PIX_DISCOUNT, SHOW_SHIPPING, isAmaRacket,
  formatBRL, pixPrice, installments, installmentOptions, discountPercent,
  hasFreeShipping, missingForFreeShipping, round2,
} from "./pricing.js";
import {
  MAX_QUANTITY, addItem, clearCart, getCount, getLines, getSubtotal,
  refreshCart, removeItem, setQuantity, subscribe,
} from "./cart.js";
import { buildOrderMessage, whatsappHelpUrl, whatsappUrl } from "./whatsapp.js";
import {
  reserveProduct, releaseProduct, releaseAllReservations,
  hasActiveReservation, renewReservations,
} from "./reservas.js";

const $ = (selector) => document.querySelector(selector);
const esc = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const clamp = (q) => Math.max(1, Math.min(MAX_QUANTITY, Math.round(q)));

const view = $("#view");
const header = $("#header");
const footer = $("#footer");
const drawer = $("#drawer");

const TITLE = `${STORE.name} | Raquetes de Padel e Beach Tennis`;

const BENEFITS = [
  { title: "Parcele sem juros", text: "parcela mínima de R$ 100 · AMA até 12x" },
  ...(SHOW_SHIPPING ? [{ title: "Frete grátis para todo o Brasil", text: `em compras acima de ${formatBRL(FREE_SHIPPING_FROM)}` }] : []),
  { title: "Atendimento especializado", text: "via WhatsApp" },
  { title: "Sua compra segura", text: "direto com a loja oficial" },
  { title: `Desconto de ${Math.round(PIX_DISCOUNT * 100)}%`, text: "para pagamentos via Pix" },
];

const PROMOS = [
  { image: "assets/promo-padel-quadra.svg", alt: "Raquetes de padel cruzadas e bolinhas sobre a quadra azul", label: "Padel", title: "Controle e potência", slug: "raquetes-de-padel" },
  { image: "assets/promo-beach-areia.svg", alt: "Raquete de beach tennis e bolinhas sobre a areia", label: "Beach Tennis", title: "Feitas para a areia", slug: "raquetes-beach-tennis" },
  { image: "assets/promo-acessorios.jpg", alt: "Raqueteira, bolas e acessórios ao lado da quadra", label: "Acessórios", title: "Tudo para o seu jogo", slug: "acessorios" },
];

// Slides fixos: fallback se o Supabase não trouxer banners válidos.
let SLIDES = [
  { image: "assets/hero-padel.jpg", alt: "Jogador de padel saltando para um smash em quadra iluminada à noite", eyebrow: "Coleção 2026", title: "Seu jogo em outro nível", text: "Raquetes de padel em carbono para quem quer controle e potência.", cta: "Ver raquetes de padel", slug: "raquetes-de-padel" },
  { image: "assets/hero-beach.jpg", alt: "Jogadora de beach tennis mergulhando na areia para alcançar a bola", eyebrow: "Beach Tennis", title: "A areia é sua quadra", text: "Raquetes leves e precisas para dominar cada ponto.", cta: "Ver raquetes de beach tennis", slug: "raquetes-beach-tennis" },
  { image: "assets/hero-gear.jpg", alt: "Raquetes, bolas e overgrip sobre fundo azul escuro", eyebrow: "Ofertas", title: "Equipamento completo", text: "Raquetes e acessórios com 10% de desconto no Pix.", cta: "Ver ofertas", slug: "ofertas" },
];

let cartOpen = false;
let cartPayment = "pix";
let productChoice = { slug: null, size: null, qty: 1 };
let slideIndex = 0;
let slideTimer = null;
let autoPlay = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let toastTimer = null;
let lastFocused = null;
let orderSent = false;

/* ---------- Utilitários de página ---------- */

function setMeta(name, content) {
  let el = document.querySelector(`meta[name="${name}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.name = name;
    document.head.append(el);
  }
  el.content = content;
}

function setPage(title, description, noindex = false) {
  document.title = title;
  setMeta("description", description);
  setMeta("robots", noindex ? "noindex" : "index, follow");
}

function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2500);
}

/* ---------- Blocos reutilizáveis ---------- */

function productCard(p) {
  const parcel = installments(p.price, p.name);
  const off = p.compareAt ? discountPercent(p.price, p.compareAt) : 0;
  const soldOut = p.available === false;
  const action = soldOut
    ? `<button class="btn btn-soldout" disabled aria-disabled="true">Esgotado</button>`
    : p.sizes.length
      ? `<a class="btn btn-outline" href="#/produto/${esc(p.slug)}">Escolher tamanho</a>`
      : `<button class="btn btn-primary" data-add="${esc(p.slug)}">Comprar</button>`;
  return `
    <article class="card${soldOut ? " is-soldout" : ""}">
      <a class="card-media" href="#/produto/${esc(p.slug)}">
        <img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" width="1024" height="1024" />
        ${soldOut ? "" : `<span class="badges">
          ${off ? `<span class="badge badge-sale">-${off}% OFF</span>` : ""}
          ${p.isNew ? `<span class="badge badge-ink">Lançamento</span>` : ""}
        </span>`}
      </a>
      <div class="card-body">
        <h3><a href="#/produto/${esc(p.slug)}">${esc(p.name)}</a></h3>
        <div class="price-stack">
          ${p.compareAt ? `<s>${formatBRL(p.compareAt)}</s>` : ""}
          <strong class="price">${formatBRL(p.price)}</strong>
          ${parcel.count > 1 ? `<small>ou ${parcel.count}x de ${formatBRL(parcel.value)} sem juros</small>` : ""}
          <small class="pix">${formatBRL(pixPrice(p.price))} à vista no Pix</small>
        </div>
        ${action}
      </div>
    </article>`;
}

const grid = (products) => `<div class="grid">${products.map(productCard).join("")}</div>`;

const shelf = (title, slug, products) => `
  <section class="container shelf">
    <div class="shelf-head">
      <h2 class="display-title">${esc(title)}</h2>
      <a href="#/categoria/${esc(slug)}">Ver tudo →</a>
    </div>
    ${grid(products)}
  </section>`;

const notFound = (title, text) => `
  <div class="container page center">
    <h1 class="display-title">${esc(title)}</h1>
    <p class="muted">${esc(text)}</p>
    <a class="btn btn-primary" href="#/">Voltar para a loja</a>
  </div>`;

const stepper = (key, qty, label) => `
  <div class="stepper">
    <button data-qty="${esc(key)}" data-delta="-1" ${qty <= 1 ? "disabled" : ""} aria-label="Diminuir quantidade de ${esc(label)}">−</button>
    <span aria-live="polite">${qty}</span>
    <button data-qty="${esc(key)}" data-delta="1" ${qty >= MAX_QUANTITY ? "disabled" : ""} aria-label="Aumentar quantidade de ${esc(label)}">+</button>
  </div>`;

/* ---------- Carrossel ---------- */

function pauseIcon() {
  return autoPlay
    ? '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="6" y="5" width="4" height="14" rx="1"></rect><rect x="14" y="5" width="4" height="14" rx="1"></rect></svg>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5.5v13l11-6.5z"></path></svg>';
}

function heroHtml() {
  return `
    <section class="hero" aria-roledescription="carrossel" aria-label="Destaques da loja">
      <div class="hero-track">
        ${SLIDES.map((s, i) => `
          <div class="slide${i === 0 ? " is-active" : ""}" aria-hidden="${i !== 0}">
            <img src="${esc(s.image)}" alt="${esc(s.alt)}" ${i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} />
            <div class="slide-text container">
              <div class="slide-box">
                <p class="eyebrow">${esc(s.eyebrow)}</p>
                <h2 class="display-title">${esc(s.title)}</h2>
                <p>${esc(s.text)}</p>
                <a class="btn btn-highlight" href="#/categoria/${esc(s.slug)}">${esc(s.cta)}</a>
              </div>
            </div>
          </div>`).join("")}
      </div>
      ${SLIDES.length > 1 ? `<button class="hero-arrow prev" data-slide-step="-1" aria-label="Banner anterior">‹</button>
      <button class="hero-arrow next" data-slide-step="1" aria-label="Próximo banner">›</button>
      <div class="hero-dots">` : `<div class="hero-dots" hidden>`}
        ${SLIDES.map((_, i) => `<button data-slide="${i}" aria-label="Ir para o banner ${i + 1}"${i === 0 ? ' class="is-current"' : ""}></button>`).join("")}
        <button class="pause" data-action="pause" aria-label="${autoPlay ? "Pausar carrossel" : "Retomar carrossel"}">${pauseIcon()}</button>
      </div>
    </section>`;
}

function showSlide(index) {
  slideIndex = (index + SLIDES.length) % SLIDES.length;
  document.querySelectorAll(".slide").forEach((el, i) => {
    el.classList.toggle("is-active", i === slideIndex);
    el.setAttribute("aria-hidden", String(i !== slideIndex));
  });
  document.querySelectorAll("[data-slide]").forEach((el, i) => el.classList.toggle("is-current", i === slideIndex));
}

function startSlides() {
  stopSlides();
  if (autoPlay) slideTimer = setInterval(() => showSlide(slideIndex + 1), 6000);
}

function stopSlides() {
  clearInterval(slideTimer);
  slideTimer = null;
}

/* ---------- Cabeçalho, menu, rodapé e gaveta ---------- */

function renderHeader() {
  const navLinks = [
    ...CATEGORIES.map((c) => ({ slug: c.slug, name: c.name, sale: false })),
    { slug: "lancamentos", name: "Lançamentos", sale: false },
    { slug: "ofertas", name: "Ofertas", sale: true },
  ]
    .map((l) => `<li><a class="nav-link${l.sale ? " nav-sale" : ""}" href="#/categoria/${esc(l.slug)}">${esc(l.name)}</a></li>`)
    .join("");

  header.innerHTML = `
    <p class="top-strip">Loja oficial ${esc(STORE.name)} · Padel e Beach Tennis</p>
    <div class="bar">
      <div class="container bar-inner">
        <button class="icon-btn menu-btn" data-action="menu" aria-label="Abrir menu" aria-expanded="false">☰</button>
        <a href="#/" class="logo" aria-label="${esc(STORE.name)}, página inicial">
          <img src="assets/logo-escuro.png" alt="${esc(STORE.name)}" />
        </a>
        <form class="search" role="search" data-search>
          <input name="q" type="search" maxlength="80" placeholder="O que deseja procurar?" aria-label="Buscar produtos" />
          <button type="submit">Buscar</button>
        </form>
        <a class="help-link" href="${whatsappHelpUrl()}" target="_blank" rel="noopener">Atendimento</a>
        <button class="cart-btn" data-action="cart-open" aria-label="Abrir carrinho">
          Carrinho <span id="cart-count" class="count">0</span>
        </button>
      </div>
    </div>
    <nav class="main-nav" id="main-nav" aria-label="Categorias">
      <div class="container"><ul>${navLinks}</ul></div>
    </nav>`;
  updateCartCount();
}

function renderFooter() {
  footer.innerHTML = `
    <div class="brand-line" aria-hidden="true"></div>
    <div class="container footer-grid">
      <div>
        <img class="footer-logo" src="assets/logo-escuro.png" alt="${esc(STORE.name)}" />
      </div>
      <nav aria-label="Rodapé">
        <h2>Categorias</h2>
        <ul>${COLLECTIONS.map((c) => `<li><a href="#/categoria/${esc(c.slug)}">${esc(c.name)}</a></li>`).join("")}</ul>
      </nav>
      <div>
        <h2>Atendimento</h2>
        <p>Tire dúvidas e feche seu pedido direto com a gente.</p>
        <a class="btn btn-whatsapp" href="${whatsappHelpUrl()}" target="_blank" rel="noopener">${esc(STORE.whatsappDisplay)}</a>
      </div>
    </div>
    <div class="footer-bottom">
      <div class="container"><p>© ${new Date().getFullYear()} ${esc(STORE.name)}. Todos os direitos reservados.</p></div>
    </div>`;
}

function updateCartCount() {
  const el = $("#cart-count");
  if (el) el.textContent = getCount();
}

function renderDrawer() {
  const lines = getLines();
  const subtotal = getSubtotal();
  const body = lines.length === 0
    ? `<div class="empty">
         <p><strong>Seu carrinho está vazio</strong></p>
         <p class="muted">Escolha seus produtos e finalize pelo WhatsApp.</p>
         <button class="btn btn-primary" data-action="cart-close">Continuar comprando</button>
       </div>`
    : `<ul class="drawer-lines">
         ${lines.map((l) => `
           <li class="drawer-line">
             <img src="${esc(l.product.image)}" alt="" />
             <div>
               <p class="line-name">${esc(l.product.name)}</p>
               ${l.size ? `<p class="muted">Tamanho ${esc(l.size)}</p>` : ""}
               <div class="line-actions">
                 ${stepper(l.key, l.quantity, l.product.name)}
                 <strong>${formatBRL(l.total)}</strong>
                 <button class="icon-btn" data-remove="${esc(l.key)}" aria-label="Remover ${esc(l.product.name)}">✕</button>
               </div>
             </div>
           </li>`).join("")}
       </ul>
       <div class="drawer-foot">
         ${hasActiveReservation() ? `<p class="pix-note">Reservado pra ti por 15 min</p>` : ""}
         <div class="row"><span>Subtotal</span><strong>${formatBRL(subtotal)}</strong></div>
         <p class="pix-note">${formatBRL(pixPrice(subtotal))} à vista no Pix</p>
         ${SHOW_SHIPPING ? `<p class="muted">${hasFreeShipping(subtotal)
           ? "Você ganhou frete grátis neste pedido."
           : `Faltam ${formatBRL(missingForFreeShipping(subtotal))} para o frete grátis.`}</p>` : ""}
         <a class="btn btn-primary btn-block" href="#/carrinho" data-action="cart-close">Finalizar pedido</a>
         <button class="btn btn-ghost btn-block" data-action="cart-close">Continuar comprando</button>
       </div>`;

  drawer.innerHTML = `
    <div class="drawer-overlay" data-action="cart-close"></div>
    <aside class="drawer-panel" role="dialog" aria-modal="true" aria-label="Seu carrinho" tabindex="-1">
      <header class="drawer-head">
        <h2>Seu carrinho</h2>
        <button class="icon-btn" data-action="cart-close" aria-label="Fechar carrinho">✕</button>
      </header>
      ${body}
    </aside>`;
  drawer.hidden = !cartOpen;
}

function setCartOpen(open) {
  if (open && !cartOpen) lastFocused = document.activeElement;
  cartOpen = open;
  renderDrawer();
  if (open) drawer.querySelector(".drawer-panel")?.focus();
  else if (lastFocused?.isConnected) lastFocused.focus();
}

function toggleMenu() {
  const nav = $("#main-nav");
  const open = !nav.classList.contains("open");
  nav.classList.toggle("open", open);
  $("[data-action='menu']").setAttribute("aria-expanded", String(open));
}

function closeMenu() {
  $("#main-nav").classList.remove("open");
  $("[data-action='menu']").setAttribute("aria-expanded", "false");
}

/* ---------- Páginas ---------- */

function homeView() {
  setPage(TITLE, STORE.description);
  const rackets = [...getCollectionProducts("raquetes-de-padel"), ...getCollectionProducts("raquetes-beach-tennis")];
  const extras = [...getCollectionProducts("acessorios"), ...getCollectionProducts("vestuario")];
  return `
    <h1 class="sr-only">${esc(STORE.name)}: loja de padel e beach tennis</h1>
    ${heroHtml()}
    <section class="container benefits">
      ${BENEFITS.map((b) => `<div><strong>${esc(b.title)}</strong><span>${esc(b.text)}</span></div>`).join("")}
    </section>
    <section class="container promos" aria-label="Campanhas">
      ${PROMOS.map((p) => `
        <a class="promo" href="#/categoria/${esc(p.slug)}">
          <img src="${esc(p.image)}" alt="${esc(p.alt)}" loading="lazy" />
          <div class="promo-text">
            <p class="eyebrow">${esc(p.label)}</p>
            <p class="display-title promo-title">${esc(p.title)}</p>
            <p class="promo-cta">Conheça →</p>
          </div>
        </a>`).join("")}
    </section>
    ${shelf("Lançamentos", "lancamentos", getCollectionProducts("lancamentos"))}
    ${shelf("Raquetes", "raquetes-de-padel", rackets)}
    ${shelf("Acessórios e Vestuário", "acessorios", extras)}
    ${shelf("Ofertas", "ofertas", getCollectionProducts("ofertas").slice(0, 4))}`;
}

function categoryView(slug, params) {
  const c = getCollection(slug);
  if (!c) return notFound("Categoria não encontrada", "Essa categoria não existe ou mudou de endereço.");
  const order = parseSortOrder(params.get("ordem"));
  const products = sortProducts(getCollectionProducts(slug), order);
  setPage(`${c.name} | ${STORE.name}`, c.description);
  return `
    <div class="container page">
      <nav class="crumbs"><a href="#/">Início</a> / <span>${esc(c.name)}</span></nav>
      <div class="page-head">
        <div>
          <h1 class="display-title">${esc(c.name)}</h1>
          <p class="muted">${esc(c.description)}</p>
        </div>
        <div class="sort">
          <span>${products.length} ${products.length === 1 ? "produto" : "produtos"}</span>
          <label>Ordenar
            <select data-sort="${esc(slug)}">
              ${SORT_OPTIONS.map((o) => `<option value="${esc(o.value)}"${o.value === order ? " selected" : ""}>${o.label}</option>`).join("")}
            </select>
          </label>
        </div>
      </div>
      <div class="mt">
        ${products.length ? grid(products) : `<p class="empty-msg">Ainda não há produtos nesta categoria.</p>`}
      </div>
    </div>`;
}

function productView(slug) {
  const p = getProduct(slug);
  if (!p) return notFound("Produto não encontrado", "Esse produto não existe mais ou mudou de endereço.");
  if (productChoice.slug !== slug) productChoice = { slug, size: null, qty: 1 };
  setPage(`${p.name} | ${STORE.name}`, p.summary);

  const parcel = installments(p.price, p.name);
  const off = p.compareAt ? discountPercent(p.price, p.compareAt) : 0;
  const related = PRODUCTS.filter((i) => i.slug !== p.slug && i.category === p.category)
    .concat(PRODUCTS.filter((i) => i.category !== p.category && i.bestseller))
    .slice(0, 4);
  const question = whatsappUrl(`Olá! Tenho uma dúvida sobre o produto "${p.name}" da ${STORE.name}.`);

  const soldOut = p.available === false;
  const sizes = p.sizes.length
    ? `<fieldset class="sizes">
         <legend>Tamanho</legend>
         ${p.sizes.map((s) => `<button class="size-btn${productChoice.size === s ? " is-selected" : ""}" data-size="${esc(s)}" aria-pressed="${productChoice.size === s}">${esc(s)}</button>`).join("")}
         <p id="size-error" class="error" hidden>Escolha um tamanho para continuar.</p>
       </fieldset>`
    : "";

  return `
    <div class="container page">
      <nav class="crumbs">
        <a href="#/">Início</a> /
        <a href="#/categoria/${esc(p.category)}">${esc(getCategoryName(p.category))}</a> /
        <span>${esc(p.name)}</span>
      </nav>

      <div class="pdp">
        <div class="pdp-media${soldOut ? " is-soldout" : ""}">
          <img src="${esc(p.image)}" alt="${esc(p.name)}" width="1024" height="1024" fetchpriority="high" />
          ${!soldOut && off ? `<span class="badge badge-sale">-${off}% OFF</span>` : ""}
        </div>
        <div class="pdp-info">
          ${p.isNew && !soldOut ? `<p class="eyebrow-dark">Lançamento</p>` : ""}
          <h1 class="display-title">${esc(p.name)}</h1>
          <p class="muted">${esc(p.summary)}</p>
          <div class="price-box">
            ${p.compareAt ? `<s>${formatBRL(p.compareAt)}</s>` : ""}
            <strong class="big-price">${formatBRL(p.price)}</strong>
            ${parcel.count > 1 ? `<p>ou <b>${parcel.count}x</b> de <b>${formatBRL(parcel.value)}</b> sem juros</p>` : ""}
            <p class="pix-tag">${formatBRL(pixPrice(p.price))} à vista no Pix</p>
          </div>
          ${sizes}
          <div class="buy-row">
            <div class="stepper">
              <button data-pqty="-1" aria-label="Diminuir quantidade">−</button>
              <span id="pqty">${productChoice.qty}</span>
              <button data-pqty="1" aria-label="Aumentar quantidade">+</button>
            </div>
            <button class="btn ${soldOut ? "btn-soldout" : "btn-primary"} btn-grow" data-add-product ${soldOut ? "disabled aria-disabled=\"true\"" : ""}>${soldOut ? "Esgotado" : "Adicionar ao carrinho"}</button>
          </div>
          <a class="btn btn-whatsapp-outline btn-block" href="${question}" target="_blank" rel="noopener" style="margin-top:0.75rem">
            Tirar dúvida pelo WhatsApp
          </a>
          <ul class="perks">
            ${SHOW_SHIPPING ? `<li>Frete grátis em compras acima de ${formatBRL(FREE_SHIPPING_FROM)}</li>` : ""}
            <li>Pagamento combinado pelo WhatsApp: Pix ou cartão</li>
            <li>Pedido confirmado pela loja conforme o estoque</li>
          </ul>
        </div>
      </div>

      <div class="pdp-details">
        <section>
          <h2 class="display-title">Descrição</h2>
          <p>${esc(p.description)}</p>
        </section>
        <section>
          <h2 class="display-title">Ficha técnica</h2>
          <dl class="specs">
            ${p.specs.map((s) => `<div><dt>${esc(s.label)}</dt><dd>${esc(s.value)}</dd></div>`).join("")}
          </dl>
        </section>
      </div>

      ${related.length ? `<section class="mt"><h2 class="display-title shelf-title">Você também pode gostar</h2>${grid(related)}</section>` : ""}
    </div>`;
}

function searchView(q) {
  setPage(`Busca | ${STORE.name}`, `Busque raquetes, acessórios e vestuário na ${STORE.name}.`, true);
  const results = q ? searchProducts(q) : [];
  return `
    <div class="container page">
      <h1 class="display-title">${q ? `Resultados para "${esc(q)}"` : "Buscar produtos"}</h1>
      <p class="muted" role="status">${q
        ? `${results.length} ${results.length === 1 ? "produto encontrado" : "produtos encontrados"}`
        : "Digite o que procura no campo de busca, no topo da página."}</p>
      ${results.length
        ? `<div class="mt">${grid(results)}</div>`
        : `<div class="box">
             <p><strong>${q ? "Não encontramos nada com esse termo." : "Ou navegue pelas categorias:"}</strong></p>
             <ul class="chips">
               ${CATEGORIES.map((c) => `<li><a class="chip" href="#/categoria/${esc(c.slug)}">${esc(c.name)}</a></li>`).join("")}
             </ul>
           </div>`}
    </div>`;
}

const payButton = (value, label) =>
  `<button type="button" class="pay${cartPayment === value ? " is-selected" : ""}" data-pay="${esc(value)}" aria-pressed="${cartPayment === value}">${label}</button>`;

function totalsHtml() {
  const subtotal = getSubtotal();
  const total = cartPayment === "pix" ? pixPrice(subtotal) : subtotal;
  return `
    <dl class="totals">
      <div><dt>Subtotal</dt><dd>${formatBRL(subtotal)}</dd></div>
      ${cartPayment === "pix" ? `<div class="pix-row"><dt>Desconto no Pix</dt><dd>- ${formatBRL(round2(subtotal - total))}</dd></div>` : ""}
      ${SHOW_SHIPPING ? `<div>
        <dt>Frete</dt>
        <dd>${hasFreeShipping(subtotal)
          ? "Grátis"
          : `A combinar (faltam ${formatBRL(missingForFreeShipping(subtotal))} para grátis)`}</dd>
      </div>` : ""}
      <div class="grand"><dt>Total</dt><dd>${formatBRL(total)}</dd></div>
    </dl>`;
}

function installmentFieldHtml() {
  if (cartPayment !== "cartao") return "";
  const amaLine = getLines().find((l) => isAmaRacket(l.product.name));
  const options = installmentOptions(getSubtotal(), amaLine ? amaLine.product.name : "")
    .map((o) => `<option value="${o.count}">${o.count}x de ${formatBRL(o.value)} sem juros</option>`)
    .join("");
  return `<label>Parcelas no cartão
            <select name="installments">${options}</select>
          </label>`;
}

function cartView() {
  setPage(`Carrinho | ${STORE.name}`, "Confira seu pedido e finalize pelo WhatsApp.", true);
  const lines = getLines();
  if (lines.length === 0) {
    if (orderSent) {
      return `
      <div class="container page center">
        <h1 class="display-title">Pedido enviado!</h1>
        <p class="muted">Confira o WhatsApp: é só apertar “enviar” por lá. A loja confirma o pedido conforme o estoque.</p>
        <a class="btn btn-primary" href="#/">Ver produtos</a>
      </div>`;
    }
    return `
      <div class="container page center">
        <h1 class="display-title">Seu carrinho está vazio</h1>
        <p class="muted">Escolha seus produtos e finalize o pedido direto pelo WhatsApp.</p>
        <a class="btn btn-primary" href="#/">Ver produtos</a>
      </div>`;
  }
  return `
    <div class="container page">
      <h1 class="display-title">Seu pedido</h1>
      ${hasActiveReservation() ? `<p class="muted">Reservado pra ti por 15 min — finalize pelo WhatsApp para garantir.</p>` : ""}
      <div class="checkout">
        <ul class="cart-list">
          ${lines.map((l) => `
            <li class="cart-row">
              <a href="#/produto/${esc(l.product.slug)}"><img src="${esc(l.product.image)}" alt="${esc(l.product.name)}" /></a>
              <div>
                <a class="line-name" href="#/produto/${esc(l.product.slug)}">${esc(l.product.name)}</a>
                <p class="muted">${l.size ? `Tamanho ${esc(l.size)} · ` : ""}${formatBRL(l.product.price)} cada</p>
                <div class="line-actions">
                  ${stepper(l.key, l.quantity, l.product.name)}
                  <button class="icon-btn" data-remove="${esc(l.key)}" aria-label="Remover ${esc(l.product.name)}">✕</button>
                  <strong>${formatBRL(l.total)}</strong>
                </div>
              </div>
            </li>`).join("")}
        </ul>

        <form id="checkout-form" class="checkout-form" novalidate>
          <h2>Finalizar pelo WhatsApp</h2>
          <p class="muted">Enviamos seu pedido pronto para a loja. Pagamento e entrega são combinados na conversa, e o pedido é confirmado pela loja conforme o estoque.</p>
          <label>Seu nome
            <input name="name" maxlength="80" autocomplete="name" />
          </label>
          <p id="name-error" class="error" hidden>Informe seu nome para enviar o pedido.</p>
          <label>Cidade e estado <small>(opcional)</small>
            <input name="city" maxlength="80" autocomplete="address-level2" />
          </label>
          <fieldset>
            <legend>Forma de pagamento</legend>
            <div class="pay-options">
              ${payButton("pix", `Pix (${Math.round(PIX_DISCOUNT * 100)}% off)`)}
              ${payButton("cartao", "Cartão")}
            </div>
          </fieldset>
          <div id="installment-field">${installmentFieldHtml()}</div>
          <label>Observações <small>(opcional)</small>
            <textarea name="notes" maxlength="300" rows="3"></textarea>
          </label>
          <div id="cart-totals">${totalsHtml()}</div>
          <button type="submit" class="btn btn-whatsapp btn-block">Enviar pedido pelo WhatsApp</button>
        </form>
      </div>
    </div>`;
}

/* ---------- Roteamento por hash (#/categoria/slug?ordem=...) ---------- */

function currentRoute() {
  const raw = location.hash.replace(/^#/, "") || "/";
  const [path, query = ""] = raw.split("?");
  return { parts: path.split("/").filter(Boolean), params: new URLSearchParams(query) };
}

function render(scrollToTop = true) {
  stopSlides();
  const form = $("#checkout-form");
  const saved = form ? Object.fromEntries(new FormData(form)) : null;

  const { parts, params } = currentRoute();
  let html;
  if (parts.length === 0) html = homeView();
  else if (parts[0] === "categoria" && parts[1]) html = categoryView(parts[1], params);
  else if (parts[0] === "produto" && parts[1]) html = productView(parts[1]);
  else if (parts[0] === "busca") html = searchView((params.get("q") || "").trim().slice(0, 80));
  else if (parts[0] === "carrinho") html = cartView();
  else html = notFound("Página não encontrada", "A página que você procura não existe ou mudou de endereço.");

  view.innerHTML = html;

  // Mantém o que o cliente já digitou quando o carrinho é atualizado.
  const newForm = $("#checkout-form");
  if (saved && newForm) {
    for (const [key, value] of Object.entries(saved)) {
      if (newForm.elements[key]) newForm.elements[key].value = value;
    }
  }

  if (parts.length === 0) startSlides();
  if (scrollToTop) window.scrollTo(0, 0);
}

function navigate() {
  cartOpen = false;
  renderDrawer();
  closeMenu();
  render(true);
}

/* ---------- Pedido ---------- */

function submitOrder(form) {
  const data = new FormData(form);
  const name = String(data.get("name") ?? "").trim();
  if (name.length < 2) {
    const err = $("#name-error");
    if (err) err.hidden = false;
    return;
  }
  const lines = getLines().filter((l) => l.product.available !== false);
  if (lines.length === 0) return;
  const message = buildOrderMessage(
    lines.map((l) => ({ slug: l.product.slug, name: l.product.name, size: l.size, quantity: l.quantity, unitPrice: l.product.price })),
    {
      name,
      city: String(data.get("city") ?? ""),
      payment: cartPayment,
      installments: Number(data.get("installments") ?? 1),
      notes: String(data.get("notes") ?? ""),
    },
  );
  const opened = window.open(whatsappUrl(message), "_blank", "noopener,noreferrer");
  if (!opened) {
    toast("Permita pop-ups para abrir o WhatsApp e concluir o pedido.");
    return;
  }
  orderSent = true;
  releaseAllReservations();
  clearCart();
  toast("Pedido enviado! Confira o WhatsApp.");
}

function cartQtyOf(slug) {
  return getLines().filter((l) => l.slug === slug).reduce((s, l) => s + l.quantity, 0);
}

// Trava de estoque: antes de adicionar, reserva no Supabase (15 min).
// Se outro cliente já reservou a última unidade, não adiciona além do
// disponível. Sem a RPC no banco (SQL não rodado), segue como antes.
async function addWithReservation(p, size, qty) {
  const desired = cartQtyOf(p.slug) + qty;
  const res = await reserveProduct(p, desired);
  if (!res.ok) {
    const canAdd = Math.max(0, (res.availableForYou ?? 0) - cartQtyOf(p.slug));
    if (canAdd <= 0) {
      toast("Última unidade reservada por outro cliente — tenta de novo em alguns minutos.");
      return false;
    }
    addItem(p.slug, size, canAdd);
    toast(`Só restam ${res.availableForYou} pra ti agora — adicionei ${canAdd}.`);
    return true;
  }
  addItem(p.slug, size, qty);
  return true;
}

async function addFromProductPage() {
  const p = getProduct(productChoice.slug);
  if (!p || p.available === false) return;
  if (p.sizes.length && !productChoice.size) {
    const err = $("#size-error");
    if (err) err.hidden = false;
    return;
  }
  if (await addWithReservation(p, productChoice.size, productChoice.qty)) {
    toast(`Adicionado ao carrinho: ${p.name}`);
    setCartOpen(true);
  }
}

/* ---------- Eventos ---------- */

document.addEventListener("click", (e) => {
  const el = e.target.closest(
    "[data-action],[data-add],[data-remove],[data-qty],[data-slide],[data-slide-step],[data-pay],[data-size],[data-pqty],[data-add-product]",
  );
  if (!el) return;
  const d = el.dataset;

  if (d.action === "menu") toggleMenu();
  else if (d.action === "cart-open") setCartOpen(true);
  else if (d.action === "cart-close") setCartOpen(false);
  else if (d.action === "pause") {
    autoPlay = !autoPlay;
    el.innerHTML = pauseIcon();
    el.setAttribute("aria-label", autoPlay ? "Pausar carrossel" : "Retomar carrossel");
    autoPlay ? startSlides() : stopSlides();
  } else if (d.add !== undefined) {
    const p = getProduct(d.add);
    if (p) addWithReservation(p, null, 1).then((ok) => { if (ok) toast(`Adicionado ao carrinho: ${p.name}`); });
  } else if (d.remove !== undefined) {
    const line = getLines().find((l) => l.key === d.remove);
    removeItem(d.remove);
    if (line && cartQtyOf(line.slug) === 0) releaseProduct(line.product);
    else if (line) reserveProduct(line.product, cartQtyOf(line.slug));
  } else if (d.qty !== undefined) {
    const line = getLines().find((l) => l.key === d.qty);
    if (line) {
      const next = line.quantity + Number(d.delta);
      if (Number(d.delta) > 0) {
        // Aumentar quantidade também passa pela trava de estoque.
        reserveProduct(line.product, cartQtyOf(line.slug) + Number(d.delta)).then((res) => {
          if (res.ok) setQuantity(d.qty, next);
          else toast("Última unidade reservada por outro cliente — tenta de novo em alguns minutos.");
        });
      } else {
        setQuantity(d.qty, next);
        const rest = cartQtyOf(line.slug);
        if (rest > 0) reserveProduct(line.product, rest);
        else releaseProduct(line.product);
      }
    }
  } else if (d.slide !== undefined) {
    showSlide(Number(d.slide));
    startSlides();
  } else if (d.slideStep !== undefined) {
    showSlide(slideIndex + Number(d.slideStep));
    startSlides();
  } else if (d.pay !== undefined) {
    cartPayment = d.pay;
    document.querySelectorAll("[data-pay]").forEach((b) => {
      const on = b.dataset.pay === cartPayment;
      b.classList.toggle("is-selected", on);
      b.setAttribute("aria-pressed", String(on));
    });
    const totals = $("#cart-totals");
    if (totals) totals.innerHTML = totalsHtml();
    const field = $("#installment-field");
    if (field) field.innerHTML = installmentFieldHtml();
  } else if (d.size !== undefined) {
    productChoice.size = d.size;
    document.querySelectorAll("[data-size]").forEach((b) => {
      const on = b.dataset.size === productChoice.size;
      b.classList.toggle("is-selected", on);
      b.setAttribute("aria-pressed", String(on));
    });
    const err = $("#size-error");
    if (err) err.hidden = true;
  } else if (d.pqty !== undefined) {
    productChoice.qty = clamp(productChoice.qty + Number(d.pqty));
    $("#pqty").textContent = productChoice.qty;
  } else if (d.addProduct !== undefined) addFromProductPage();
});

document.addEventListener("change", (e) => {
  if (e.target.matches("[data-sort]")) {
    const value = e.target.value;
    const slug = e.target.dataset.sort;
    location.hash = `#/categoria/${slug}${value === "destaques" ? "" : `?ordem=${value}`}`;
  }
});

document.addEventListener("submit", (e) => {
  if (e.target.matches("[data-search]")) {
    e.preventDefault();
    const q = String(new FormData(e.target).get("q") ?? "").trim();
    if (q) location.hash = `#/busca?q=${encodeURIComponent(q.slice(0, 80))}`;
  } else if (e.target.id === "checkout-form") {
    e.preventDefault();
    submitOrder(e.target);
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (cartOpen) setCartOpen(false);
  else if ($("#main-nav")?.classList.contains("open")) {
    closeMenu();
    $("[data-action='menu']")?.focus();
  }
});

/* ---------- Inicialização ---------- */

renderHeader();
renderFooter();
subscribe(() => {
  updateCartCount();
  renderDrawer();
  if (currentRoute().parts[0] === "carrinho") render(false);
});
window.addEventListener("hashchange", navigate);
// Renova as reservas enquanto houver itens no carrinho (a cada 5 min).
setInterval(() => renewReservations(getLines()), 5 * 60 * 1000);
render(true);

/* Catálogo da gestão (Supabase): a página já abriu com o catálogo de
   data.js; se a view pública trouxer produtos, troca e re-renderiza
   a rota atual sem voltar ao topo. Falha/vazio = fica como está. */
fetchSupabaseCatalog().then((products) => {
  if (!products || !replaceCatalog(products)) return;
  refreshCart();
  // Não interrompe quem já está digitando no formulário do pedido:
  // os valores do carrinho são recalculados na hora do envio.
  if (document.activeElement?.closest("#checkout-form")) return;
  render(false);
});

/* Banners da gestão (Supabase): se vier pelo menos 1 válido, troca
   o carrossel; senão ficam os slides fixos acima. */
fetchSupabaseBanners().then((slides) => {
  if (!slides) return;
  SLIDES = slides;
  slideIndex = 0;
  if (currentRoute().parts.length === 0) render(false);
});
