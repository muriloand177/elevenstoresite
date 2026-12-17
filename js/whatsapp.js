import { STORE } from "./data.js";
import { PIX_DISCOUNT, formatBRL, hasFreeShipping, pixPrice, round2 } from "./pricing.js";

export function buildOrderMessage(lines, customer) {
  const subtotal = round2(lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0));
  const items = lines.map((l) => {
    const size = l.size ? ` (tam. ${l.size})` : "";
    return `• ${l.quantity}x ${l.name}${size}: ${formatBRL(round2(l.unitPrice * l.quantity))}`;
  });

  const parts = [
    `Olá! Quero fazer um pedido na ${STORE.name}:`,
    "",
    ...items,
    "",
    `Subtotal: ${formatBRL(subtotal)}`,
    customer.payment === "pix"
      ? `Pagamento: Pix (${Math.round(PIX_DISCOUNT * 100)}% de desconto): ${formatBRL(pixPrice(subtotal))}`
      : "Pagamento: cartão de crédito",
    hasFreeShipping(subtotal) ? "Frete: grátis" : "Frete: a combinar",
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
