/** Regras de preço da loja. Altere aqui e a loja toda acompanha. */
export const PIX_DISCOUNT = 0.1;
export const MAX_INSTALLMENTS = 12;
export const MIN_INSTALLMENT_VALUE = 100;
export const FREE_SHIPPING_FROM = 700;
// Frete escondido da interface por enquanto (pedido do Murilo, 18/12/2026).
// A lógica continua aqui: para reativar, mude para true.
export const SHOW_SHIPPING = false;

export const round2 = (value) => Math.round(value * 100) / 100;

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const formatBRL = (value) => brl.format(value).replace(/\u00a0/g, " ");

export const pixPrice = (price) => round2(price * (1 - PIX_DISCOUNT));

/** Raquete AMA pode parcelar em até 12x sem juros. */
export function isAmaRacket(productName) {
  // Fronteira de palavra: "Amarela" NÃO é a marca AMA.
  const n = String(productName || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return /\bama\b/.test(n) && (/\braquete\b/.test(n) || /\b(kronos|medusa|proteo|ivory|athena)\b/.test(n));
}

/**
 * Parcela mínima de R$ 100 sem juros para todos os produtos
 * (ex.: R$ 200 -> até 2x; R$ 350 -> até 3x). Raquete AMA: até 12x.
 */
export function maxInstallments(price, productName) {
  if (isAmaRacket(productName)) return MAX_INSTALLMENTS;
  return Math.max(1, Math.min(MAX_INSTALLMENTS, Math.floor(price / MIN_INSTALLMENT_VALUE)));
}

/** Parcelas em centavos: a soma é exatamente o total (resto vai nas primeiras). */
export function installmentsFor(price, count, productName) {
  const totalCents = Math.round(price * 100);
  const n = Math.max(1, Math.min(maxInstallments(price, productName), Math.round(count) || 1));
  const base = Math.floor(totalCents / n);
  const remainder = totalCents - base * n;
  const values = Array.from({ length: n }, (_, i) => (base + (i < remainder ? 1 : 0)) / 100);
  return { count: n, value: values[0], lastValue: values[n - 1], values, total: totalCents / 100 };
}

export function installments(price, productName) {
  return installmentsFor(price, maxInstallments(price, productName), productName);
}

export function installmentOptions(price, productName) {
  return Array.from({ length: maxInstallments(price, productName) }, (_, i) =>
    installmentsFor(price, i + 1, productName));
}

export const discountPercent = (price, compareAt) =>
  compareAt <= price ? 0 : Math.round((1 - price / compareAt) * 100);

export const hasFreeShipping = (subtotal) => subtotal >= FREE_SHIPPING_FROM;
export const missingForFreeShipping = (subtotal) => Math.max(0, round2(FREE_SHIPPING_FROM - subtotal));
