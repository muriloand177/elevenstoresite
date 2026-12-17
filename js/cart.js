import { getProduct } from "./data.js";

const STORAGE_KEY = "elevenstore-cart-v1";
export const MAX_QUANTITY = 20;

const clamp = (q) => Math.max(1, Math.min(MAX_QUANTITY, Math.round(q)));
export const lineKey = (slug, size) => `${slug}::${size ?? ""}`;

const listeners = new Set();

function load() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((e) => e && typeof e.slug === "string" && getProduct(e.slug) && typeof e.quantity === "number")
      .map((e) => ({ slug: e.slug, size: typeof e.size === "string" ? e.size : null, quantity: clamp(e.quantity) }));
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
  const key = lineKey(slug, size);
  const found = entries.find((e) => lineKey(e.slug, e.size) === key);
  if (found) found.quantity = clamp(found.quantity + quantity);
  else entries.push({ slug, size, quantity: clamp(quantity) });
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
