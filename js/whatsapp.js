import { STORE } from "./data.js";
import {
  PIX_DISCOUNT, formatBRL, hasFreeShipping, installmentsFor, pixPrice, round2,
} from "./pricing.js";

export function buildOrderMessage(lines, customer) {
  const subtotal = round2(lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0));
  const items = lines.map((l) => {
    const size = l.size ? ` (tam. ${l.size})` : "";
    const code = l.slug ? ` [cód. ${l.slug}]` : "";
    return `• ${l.quantity}x ${l.name}${size}${code}: ${formatBRL(round2(l.unitPrice * l.quantity))}`;
  });

  let paymentLine;
  if (customer.payment === "pix") {
    paymentLine = `Pagamento: Pix (${Math.round(PIX_DISCOUNT * 100)}% de desconto): ${formatBRL(pixPrice(subtotal))}`;
  } else {
    const plan = installmentsFor(subtotal, customer.installments ?? 1);
    paymentLine = plan.count === 1
      ? `Pagamento: cartão de crédito à vista: ${formatBRL(plan.total)}`
      : `Pagamento: cartão de crédito em ${plan.count}x de ${formatBRL(plan.value)} sem juros (total: ${formatBRL(plan.total)})`;
  }

  const parts = [
    `Olá! Quero fazer um pedido na ${STORE.name}:`,
    "",
    ...items,
    "",
    `Subtotal: ${formatBRL(subtotal)}`,
    paymentLine,
    hasFreeShipping(subtotal) ? "Frete: grátis" : "Frete: a combinar",
    "Pedido sujeito à confirmação de estoque pela loja.",
    "",
    `Nome: ${customer.name.trim()}`,
  ];
  if (customer.city.trim()) parts.push(`Cidade: ${customer.city.trim()}`);
  if (customer.notes.trim()) parts.push(`Observações: ${customer.notes.trim()}`);
  return parts.join("\n");
}

export const whatsappUrl = (message) =>
  `https://wa.me/${STORE.whatsappNumber}?text=${encodeURIComponent(message)}`;

export const whatsappHelpUrl = () =>
  whatsappUrl(`Olá! Vim pelo site da ${STORE.name} e gostaria de ajuda.`);
