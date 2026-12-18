import test from "node:test";
import assert from "node:assert/strict";

// localStorage mínimo para o token
globalThis.localStorage = {
  _m: new Map(),
  getItem(k) { return this._m.get(k) ?? null; },
  setItem(k, v) { this._m.set(k, v); },
};
const { reserveProduct, hasActiveReservation, releaseAllReservations } =
  await import("../js/reservas.js");

const product = { slug: "raquete-x", supabaseId: 2 };

test("reserva confirmada marca ativa", async () => {
  const fetchOk = async () => ({
    ok: true,
    json: async () => ({ ok: true, disponivel_para_voce: 1, reservado_ate: "2026-12-18T13:30:00Z" }),
  });
  const res = await reserveProduct(product, 1, fetchOk);
  assert.equal(res.ok, true);
  assert.equal(hasActiveReservation(), true);
});

test("última unidade reservada por outro trava", async () => {
  const fetchBusy = async () => ({
    ok: true,
    json: async () => ({ ok: false, disponivel_para_voce: 0 }),
  });
  const res = await reserveProduct(product, 1, fetchBusy);
  assert.equal(res.ok, false);
  assert.equal(res.availableForYou, 0);
});

test("RPC inexistente (SQL não rodado) não quebra a compra", async () => {
  const fetch404 = async () => ({ ok: false, json: async () => ({}) });
  const res = await reserveProduct(product, 1, fetch404);
  assert.equal(res.ok, true);
  assert.equal(res.fallback, true);
});

test("produto sem id do Supabase segue sem reserva", async () => {
  const res = await reserveProduct({ slug: "manual" }, 1, async () => { throw new Error("não chama"); });
  assert.equal(res.ok, true);
  assert.equal(res.fallback, true);
});

test("liberar tudo limpa as ativas", async () => {
  await releaseAllReservations(async () => ({ ok: true, json: async () => ({ ok: true }) }));
  assert.equal(hasActiveReservation(), false);
});
