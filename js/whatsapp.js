import { STORE } from "./data.js";
import {
  PIX_DISCOUNT, SHOW_SHIPPING, formatBRL, hasFreeShipping, installmentsFor, isAmaRacket, pixPrice, round2,
} from "./pricing.js";

export function buildOrderMessage(lines, customer) {
  const subtotal = round2(lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0));
  const items = lines.map((l) => {
    const size = l.size ? ` (tam. ${l.size})` : "";
    return `• ${l.quantity}x ${l.name}${size}: ${formatBRL(round2(l.unitPrice * l.quantity))}`;
  });

  let paymentLine;
  if (customer.payment === "pix") {
    paymentLine = `Pagamento: Pix (${Math.round(PIX_DISCOUNT * 100)}% de desconto): ${formatBRL(pixPrice(subtotal))}`;
  } else {
    const amaLine = lines.find((l) => isAmaRacket(l.name));
    const plan = installmentsFor(subtotal, customer.installments ?? 1, amaLine ? amaLine.name : "");
    paymentLine = plan.count === 1
      ? `Pagamento: cartão de crédito à vista: ${formatBRL(plan.total)}`
      : `Pagamento: cartão de crédito em ${plan.count}x de ${formatBRL(plan.value)} sem juros (total: ${formatBRL(plan.total)})`;
  }

  const name = customer.name.trim();
  const city = customer.city.trim();
  const intro = name && city
    ? `Olá, ${STORE.name}! 🏓 Sou ${name}, de ${city}, e quero fechar esse pedido:`
    : name
      ? `Olá, ${STORE.name}! 🏓 Sou ${name} e quero fechar esse pedido:`
      : city
        ? `Olá, ${STORE.name}! 🏓 Sou de ${city} e quero fechar esse pedido:`
        : `Olá, ${STORE.name}! 🏓 Quero fechar esse pedido:`;

  const parts = [
    intro,
    "",
    ...items,
    "",
    `Subtotal: ${formatBRL(subtotal)}`,
    paymentLine,
    ...(SHOW_SHIPPING ? [hasFreeShipping(subtotal) ? "Frete: grátis" : "Frete: a combinar"] : []),
    "Pedido sujeito à confirmação de estoque pela loja.",
  ];
  if (customer.notes.trim()) parts.push("", `Observações: ${customer.notes.trim()}`);
  return parts.join("\n");
}

export const whatsappUrl = (message) =>
  `https://wa.me/${STORE.whatsappNumber}?text=${encodeURIComponent(message)}`;

export const whatsappHelpUrl = () =>
  whatsappUrl(`Olá! Vim pelo site da ${STORE.name} e gostaria de ajuda.`);
