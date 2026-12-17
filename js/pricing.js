/** Regras de preço da loja. Altere aqui e a loja toda acompanha. */
export const PIX_DISCOUNT = 0.1;
export const MAX_INSTALLMENTS = 12;
export const MIN_INSTALLMENT_VALUE = 30;
export const FREE_SHIPPING_FROM = 700;

export const round2 = (value) => Math.round(value * 100) / 100;

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const formatBRL = (value) => brl.format(value).replace(/\u00a0/g, " ");

export const pixPrice = (price) => round2(price * (1 - PIX_DISCOUNT));

export function installments(price) {
  const count = Math.max(1, Math.min(MAX_INSTALLMENTS, Math.floor(price / MIN_INSTALLMENT_VALUE)));
  return { count, value: round2(price / count) };
}

export const discountPercent = (price, compareAt) =>
  compareAt <= price ? 0 : Math.round((1 - price / compareAt) * 100);

export const hasFreeShipping = (subtotal) => subtotal >= FREE_SHIPPING_FROM;
export const missingForFreeShipping = (subtotal) => Math.max(0, round2(FREE_SHIPPING_FROM - subtotal));
