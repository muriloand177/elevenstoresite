import { getProduct } from "./data.js";

const STORAGE_KEY = "elevenstore-cart-v1";
export const MAX_QUANTITY = 20;

const clamp = (q) => Math.max(1, Math.min(MAX_QUANTITY, Math.round(q)));
export const lineKey = (slug, size) => `${slug}::${size ?? ""}`;

const listeners = new Set();

function validSize(product, size) {
  if (!product.sizes.length) return size == null;
  return typeof size === "string" && product.sizes.includes(size);
}

function load() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(parsed)) return [];
    const merged = new Map();
    for (const e of parsed) {
      if (!e || typeof e.slug !== "string" || typeof e.quantity !== "number" || !Number.isFinite(e.quantity)) continue;
      const product = getProduct(e.slug);
      if (!product || product.available === false) continue;
      const size = typeof e.size === "string" ? e.size : null;
      if (!validSize(product, size)) continue;
      const key = lineKey(e.slug, size);
      const found = merged.get(key);
      if (found) found.quantity = clamp(found.quantity + e.quantity);
      else merged.set(key, { slug: e.slug, size, quantity: clamp(e.quantity) });
    }
    return [...merged.values()];
  } catch {
    return [];
  }
}

let entries = load();

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Navegação privada ou sem espaço: o carrinho vale só nesta visita.
  }
  listeners.forEach((fn) => fn());
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getLines() {
  return entries.map((e) => {
    const product = getProduct(e.slug);
    return {
      ...e,
      key: lineKey(e.slug, e.size),
      product,
      total: Math.round(product.price * e.quantity * 100) / 100,
    };
  });
}

export const getCount = () => entries.reduce((sum, e) => sum + e.quantity, 0);

export function getSubtotal() {
  return Math.round(getLines().reduce((sum, l) => sum + l.total, 0) * 100) / 100;
}

export function addItem(slug, size, quantity = 1) {
  const product = getProduct(slug);
  if (!product || product.available === false || !validSize(product, size ?? null)) return false;
  const key = lineKey(slug, size);
  const found = entries.find((e) => lineKey(e.slug, e.size) === key);
  if (found) found.quantity = clamp(found.quantity + quantity);
  else entries.push({ slug, size: size ?? null, quantity: clamp(quantity) });
  save();
  return true;
}

/**
 * Revalida o carrinho depois que o catálogo é trocado pelo da gestão
 * (catalogo-supabase.js): tira item que sumiu do catálogo, ficou
 * esgotado ou cujo tamanho não existe mais. Retorna true se mudou.
 */
export function refreshCart() {
  const before = entries.length;
  entries = entries.filter((e) => {
    const product = getProduct(e.slug);
    return product && product.available !== false && validSize(product, e.size);
  });
  if (entries.length === before) return false;
  save();
  return true;
}

export function clearCart() {
  entries = [];
  save();
}

export function setQuantity(key, quantity) {
  const found = entries.find((e) => lineKey(e.slug, e.size) === key);
  if (found) {
    found.quantity = clamp(quantity);
    save();
  }
}

export function removeItem(key) {
  entries = entries.filter((e) => lineKey(e.slug, e.size) !== key);
  save();
}
