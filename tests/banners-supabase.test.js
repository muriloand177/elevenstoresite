import test from "node:test";
import assert from "node:assert/strict";
import { fetchSupabaseBanners, mapBannerRow, mapBannerRows } from "../js/banners-supabase.js";

const row = {
  selo: "Promoção", titulo: "Semana da Raquete AMA", texto: "12x sem juros.",
  botao_texto: "Ver ofertas", botao_destino: "ofertas",
  imagem_url: "https://elevenstoresite.vercel.app/assets/hero-padel.jpg",
  ordem: 1, ativo: true,
};

test("mapeia banner válido", () => {
  const s = mapBannerRow(row);
  assert.equal(s.title, "Semana da Raquete AMA");
  assert.equal(s.slug, "ofertas");
  assert.equal(s.eyebrow, "Promoção");
});

test("destino inválido cai para ofertas; sem título/foto é descartado", () => {
  assert.equal(mapBannerRow({ ...row, botao_destino: "https://mal.example" }).slug, "ofertas");
  assert.equal(mapBannerRow({ ...row, titulo: "" }), null);
  assert.equal(mapBannerRow({ ...row, imagem_url: "javascript:alert(1)" }), null);
  assert.equal(mapBannerRows("nada").length, 0);
  assert.equal(mapBannerRows(Array(9).fill(row)).length, 5);
});

test("fetch com erro/vazio retorna null (fallback)", async () => {
  assert.equal(await fetchSupabaseBanners(async () => ({ ok: false })), null);
  assert.equal(await fetchSupabaseBanners(async () => ({ ok: true, json: async () => [] })), null);
  const ok = await fetchSupabaseBanners(async () => ({ ok: true, json: async () => [row] }));
  assert.equal(ok.length, 1);
});
