import test from "node:test";
import assert from "node:assert/strict";
import { buildOrderMessage } from "../js/whatsapp.js";

const lines = [
  { slug: "raquete-de-padel-eleven-start", name: "Raquete de Padel Eleven Start", size: null, quantity: 1, unitPrice: 749 },
  { slug: "camiseta-eleven-dry-masculina", name: "Camiseta D'Ávila", size: "M", quantity: 2, unitPrice: 149.9 },
];
const customer = { name: "Maria", city: "Pelotas/RS", notes: "" };

test("cartão leva parcelas e total, sem código do produto", () => {
  const msg = buildOrderMessage(lines, { ...customer, payment: "cartao", installments: 3 });
  assert.doesNotMatch(msg, /cód\./);
  assert.match(msg, /• 1x Raquete de Padel Eleven Start: R\$ 749,00/);
  assert.match(msg, /cartão de crédito em 3x de R\$ 349,60 sem juros \(total: R\$ 1\.048,80\)/);
  assert.match(msg, /confirmação de estoque/);
});

test("apresentação traz nome e cidade, sem duplicar no final", () => {
  const msg = buildOrderMessage(lines, { ...customer, payment: "pix" });
  assert.equal(msg.split("\n")[0], "Olá, ElevenStore! 🏓 Sou Maria, de Pelotas/RS, e quero fechar esse pedido:");
  assert.doesNotMatch(msg, /^Nome:/m);
  assert.doesNotMatch(msg, /^Cidade:/m);
});

test("sem nome e cidade, apresentação cai no fallback", () => {
  const msg = buildOrderMessage(lines, { name: " ", city: "", notes: "", payment: "pix" });
  assert.equal(msg.split("\n")[0], "Olá, ElevenStore! 🏓 Quero fechar esse pedido:");
});

test("pix leva total com desconto e nome com apóstrofo intacto", () => {
  const msg = buildOrderMessage(lines, { ...customer, payment: "pix" });
  assert.match(msg, /Pix \(10% de desconto\): R\$ 943,92/);
  assert.match(msg, /D'Ávila \(tam\. M\)/);
});

test("parcelas pedidas acima do permitido são limitadas", () => {
  const msg = buildOrderMessage([lines[1]], { ...customer, payment: "cartao", installments: 12 });
  assert.match(msg, /em 2x/); // 299,80 com parcela mínima de R$ 100 = 2 parcelas no máximo
});

test("mensagem do pedido não mostra frete por enquanto", () => {
  const msg = buildOrderMessage(lines, { ...customer, payment: "pix" });
  assert.doesNotMatch(msg, /Frete/);
});

test("raquete AMA no pedido libera 12x", () => {
  const ama = [{ slug: "kronos", name: "Raquete Kronos 3K AMA", size: null, quantity: 1, unitPrice: 2499 }];
  const msg = buildOrderMessage(ama, { ...customer, payment: "cartao", installments: 12 });
  assert.match(msg, /em 12x/);
});
