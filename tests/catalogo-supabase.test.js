import test from "node:test";
import assert from "node:assert/strict";
import {
  fetchSupabaseCatalog, mapCatalogRow, mapCatalogRows, siteCategory,
} from "../js/catalogo-supabase.js";
import { PRODUCTS, replaceCatalog } from "../js/data.js";

// Linha como a view catalogo_publico entrega (Fase 1).
const row = {
  id: 7,
  nome: "Raquete de Padel Nova",
  slug: "raquete-de-padel-nova",
  descricao: "Carbono 12K. Equilíbrio entre controle e potência em cada bola.",
  preco: 1599.9,
  preco_antigo: 1999,
  em_oferta: true,
  disponivel: true,
  selo_lancamento: true,
  selo_destaque: false,
  imagem_url: "https://exemplo.supabase.co/storage/v1/object/public/produtos-imagens/foto.jpg",
  categoria_nome: "Padel",
  categoria_slug: "padel",
  subcategoria_nome: "Raquetes",
  subcategoria_slug: "raquetes",
  criado_em: "2026-12-17T00:00:00Z",
};

test("mapeia linha da view para o formato do catálogo do site", () => {
  const p = mapCatalogRow(row);
  assert.equal(p.slug, "raquete-de-padel-nova");
  assert.equal(p.name, "Raquete de Padel Nova");
  assert.equal(p.category, "raquetes-de-padel");
  assert.equal(p.price, 1599.9);
  assert.equal(p.compareAt, 1999);
  assert.equal(p.available, true);
  assert.equal(p.isNew, true);
  assert.equal(p.bestseller, false);
  assert.deepEqual(p.sizes, []);
  assert.equal(p.summary, "Carbono 12K.");
  assert.match(p.image, /^https:\/\//);
  assert.deepEqual(p.specs, [
    { label: "Categoria", value: "Padel" },
    { label: "Subcategoria", value: "Raquetes" },
  ]);
});

test("categoria/subcategoria da gestão viram categoria do site", () => {
  assert.equal(siteCategory("padel", "raquetes"), "raquetes-de-padel");
  assert.equal(siteCategory("beach-tennis", "raquetes"), "raquetes-beach-tennis");
  assert.equal(siteCategory("padel", "bolas"), "acessorios");
  assert.equal(siteCategory("beach-tennis", "raqueteiras"), "acessorios");
  assert.equal(siteCategory("acessorios", "overgrips"), "acessorios");
  assert.equal(siteCategory("vestuario", "camisetas"), "vestuario");
  assert.equal(siteCategory("", ""), "acessorios"); // sem categoria não some da vitrine
});

test("disponivel=false vira esgotado; destaque vira mais vendido", () => {
  const p = mapCatalogRow({ ...row, disponivel: false, selo_destaque: true, selo_lancamento: false });
  assert.equal(p.available, false);
  assert.equal(p.bestseller, true);
  assert.equal(p.isNew, false);
});

test("sem slug/foto/descrição usa reservas; preço antigo inválido some", () => {
  const p = mapCatalogRow({
    ...row, slug: null, imagem_url: null, descricao: null,
    preco_antigo: 100, em_oferta: false,
  });
  assert.equal(p.slug, "produto-7");
  assert.equal(p.image, "assets/p-padel-start.jpg");
  assert.equal(p.summary, "Raquetes · Padel");
  assert.equal(p.compareAt, null);
});

test("linha sem nome ou sem preço positivo é descartada, resto fica", () => {
  const products = mapCatalogRows([
    row,
    { ...row, id: 8, slug: "sem-preco", preco: 0 },
    { ...row, id: 9, slug: "sem-nome", nome: "  " },
    { ...row, id: 10 }, // slug repetido: descartado
    null,
    "lixo",
  ]);
  assert.deepEqual(products.map((p) => p.slug), ["raquete-de-padel-nova"]);
  assert.deepEqual(mapCatalogRows(null), []);
  assert.deepEqual(mapCatalogRows({}), []);
});

test("busca falhou, vazia ou inválida retorna null (fallback data.js)", async () => {
  const ok = (body) => async () => ({ ok: true, json: async () => body });
  assert.equal(await fetchSupabaseCatalog(async () => { throw new Error("rede"); }), null);
  assert.equal(await fetchSupabaseCatalog(async () => ({ ok: false, status: 500 })), null);
  assert.equal(await fetchSupabaseCatalog(ok([])), null);
  assert.equal(await fetchSupabaseCatalog(ok([{ nome: "x", preco: 0 }])), null);
  const products = await fetchSupabaseCatalog(ok([row]));
  assert.equal(products.length, 1);
  assert.equal(products[0].slug, "raquete-de-padel-nova");
});

test("replaceCatalog só troca com produto válido e mantém fallback", () => {
  const before = PRODUCTS;
  assert.equal(replaceCatalog([]), false);
  assert.equal(replaceCatalog(null), false);
  assert.equal(replaceCatalog([{ slug: "x" }]), false);
  assert.equal(PRODUCTS, before);
  assert.equal(replaceCatalog(mapCatalogRows([row])), true);
  assert.equal(PRODUCTS.length, 1);
  assert.equal(PRODUCTS[0].slug, "raquete-de-padel-nova");
});
