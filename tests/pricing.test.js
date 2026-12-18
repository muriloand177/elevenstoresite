import test from "node:test";
import assert from "node:assert/strict";
import { installments, installmentsFor, installmentOptions, pixPrice, maxInstallments } from "../js/pricing.js";

test("parcelas somam exatamente o total", () => {
  for (const price of [59.9, 149.9, 449, 749, 1099.9, 1999, 1234.56]) {
    for (const opt of installmentOptions(price)) {
      const sum = Math.round(opt.values.reduce((a, b) => a + b, 0) * 100) / 100;
      assert.equal(sum, Math.round(price * 100) / 100, `${price} em ${opt.count}x`);
    }
  }
});

test("respeita parcela mínima de R$ 100 e teto de 12x", () => {
  assert.equal(maxInstallments(59.9), 1);
  assert.equal(maxInstallments(200), 2); // 2x de R$ 100
  assert.equal(maxInstallments(350), 3);
  assert.equal(installments(1999).count, 12);
  assert.equal(installmentsFor(100, 12).count, 1);
});

test("raquete AMA parcela em até 12x sem juros", () => {
  assert.equal(maxInstallments(1850, "Ivory Athena AMA"), 12);
  assert.equal(installments(2499, "Raquete Kronos 3K AMA").count, 12);
  assert.equal(maxInstallments(90, "Munhequeira AMA Sport"), 1); // não é raquete
});

test("pix aplica 10% com arredondamento", () => {
  assert.equal(pixPrice(100), 90);
  assert.equal(pixPrice(59.9), 53.91);
});

test("Amarela não é marca AMA", async () => {
  const { isAmaRacket } = await import("../js/pricing.js");
  assert.equal(isAmaRacket("Raquete Amarela"), false);
  assert.equal(isAmaRacket("Camiseta Amarela AMA"), false);
  assert.equal(isAmaRacket("Raquete Kronos 3K AMA"), true);
  assert.equal(isAmaRacket("Proteo 2026 - Raquete AMA"), true);
});
