import test from "node:test";
import assert from "node:assert/strict";

// localStorage falso antes de importar o carrinho (ele carrega na importação)
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, v),
};
store.set("elevenstore-cart-v1", JSON.stringify([
  { slug: "camiseta-eleven-dry-masculina", size: "M", quantity: 2 },
  { slug: "camiseta-eleven-dry-masculina", size: "M", quantity: 3 }, // duplicata: funde
  { slug: "camiseta-eleven-dry-masculina", size: "XXL", quantity: 1 }, // tamanho inválido: rejeita
  { slug: "bolas-de-padel-eleven-tubo-com-3", size: "M", quantity: 1 }, // sem tamanho: rejeita
  { slug: "nao-existe", size: null, quantity: 1 },
]));

const cart = await import("../js/cart.js");

test("load funde duplicatas e rejeita tamanho inválido", () => {
  const lines = cart.getLines();
  assert.equal(lines.length, 1);
  assert.equal(lines[0].quantity, 5);
  assert.equal(lines[0].size, "M");
});

test("addItem valida produto, tamanho e teto", () => {
  assert.equal(cart.addItem("nao-existe", null, 1), false);
  assert.equal(cart.addItem("camiseta-eleven-dry-masculina", "XXL", 1), false);
  assert.equal(cart.addItem("bolas-de-padel-eleven-tubo-com-3", null, 50), true);
  assert.equal(cart.getLines().find((l) => l.slug.startsWith("bolas")).quantity, 20);
});

test("clearCart esvazia", () => {
  cart.clearCart();
  assert.equal(cart.getCount(), 0);
});
