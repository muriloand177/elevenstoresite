/** Regras de preço da loja. Altere aqui e a loja toda acompanha. */
export const PIX_DISCOUNT = 0.1;
export const MAX_INSTALLMENTS = 12;
export const MIN_INSTALLMENT_VALUE = 30;
export const FREE_SHIPPING_FROM = 700;

export const round2 = (value) => Math.round(value * 100) / 100;

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const formatBRL = (value) => brl.format(value).replace(/\u00a0/g, " ");

export const pixPrice = (price) => round2(price * (1 - PIX_DISCOUNT));

export function maxInstallments(price) {
  return Math.max(1, Math.min(MAX_INSTALLMENTS, Math.floor(price / MIN_INSTALLMENT_VALUE)));
}

/** Parcelas em centavos: a soma é exatamente o total (resto vai nas primeiras). */
export function installmentsFor(price, count) {
  const totalCents = Math.round(price * 100);
  const n = Math.max(1, Math.min(maxInstallments(price), Math.round(count) || 1));
  const base = Math.floor(totalCents / n);
  const remainder = totalCents - base * n;
  const values = Array.from({ length: n }, (_, i) => (base + (i < remainder ? 1 : 0)) / 100);
  return { count: n, value: values[0], lastValue: values[n - 1], values, total: totalCents / 100 };
}

export function installments(price) {
  return installmentsFor(price, maxInstallments(price));
}

export function installmentOptions(price) {
  return Array.from({ length: maxInstallments(price) }, (_, i) => installmentsFor(price, i + 1));
}

export const discountPercent = (price, compareAt) =>
  compareAt <= price ? 0 : Math.round((1 - price / compareAt) * 100);

export const hasFreeShipping = (subtotal) => subtotal >= FREE_SHIPPING_FROM;
export const missingForFreeShipping = (subtotal) => Math.max(0, round2(FREE_SHIPPING_FROM - subtotal));
