/**
 * Catálogo vindo da gestão (Supabase), com fallback para o catálogo
 * manual de data.js.
 *
 * O site lê SÓ a view pública `catalogo_publico` (produtos ativos,
 * sem custo e sem estoque exato — só `disponivel`). A chave abaixo é
 * a anon/publishable: pública por design, igual à que a gestão já
 * usa no navegador. Quem protege os dados é o RLS + a view.
 *
 * Abordagem: a página abre e renderiza na hora com o catálogo de
 * data.js (nunca em branco, sem esperar rede). Em paralelo busca a
 * view; se vier pelo menos 1 produto válido, troca o catálogo e
 * re-renderiza a rota atual. Se a busca falhar, demorar, vier vazia
 * ou inválida, fica o catálogo atual — sem erro na tela.
 */

const SUPABASE_URL = "https://vleruzhdwhvrryszkaqc.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZsZXJ1emhkd2h2cnJ5c3prYXFjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAzNDIxMDMsImV4cCI6MjEwNTkxODEwM30.DtccK8R6Qpxk9mMu1ig0dMrLtp0MXdLQG-aJ5BbnMw0";

const TIMEOUT_MS = 5000;

const COLUMNS = [
  "id", "nome", "slug", "descricao", "preco", "preco_antigo",
  "em_oferta", "disponivel", "selo_lancamento", "selo_destaque",
  "imagem_url", "categoria_nome", "categoria_slug",
  "subcategoria_nome", "subcategoria_slug", "criado_em",
].join(",");

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * A gestão organiza por categoria/subcategoria (padel/raquetes,
 * beach-tennis/raquetes, acessorios, vestuario); o site tem 4
 * categorias próprias. Bolas e raqueteiras de padel/beach tennis
 * caem em Acessórios, como no catálogo manual. Produto sem
 * categoria (ou com categoria nova ainda sem página no site) também
 * vai para Acessórios, para nunca sumir da vitrine.
 */
export function siteCategory(categoriaSlug, subcategoriaSlug) {
  if (categoriaSlug === "padel" && subcategoriaSlug === "raquetes") return "raquetes-de-padel";
  if (categoriaSlug === "beach-tennis" && subcategoriaSlug === "raquetes") return "raquetes-beach-tennis";
  if (categoriaSlug === "vestuario") return "vestuario";
  return "acessorios";
}

/** Foto reserva (já existe no site) quando o produto ainda não tem foto. */
const FALLBACK_IMAGE = {
  "raquetes-de-padel": "assets/p-padel-start.jpg",
  "raquetes-beach-tennis": "assets/p-beach-areia.jpg",
  acessorios: "assets/p-raqueteira.jpg",
  vestuario: "assets/p-camiseta.jpg",
};

const text = (value) => (typeof value === "string" ? value.trim() : "");
const money = (value) => {
  const n = typeof value === "string" ? Number(value.replace(",", ".")) : Number(value);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
};

/** Primeira frase da descrição, curta, para o resumo do card/PDP. */
function summarize(descricao, fallback) {
  const clean = descricao.replace(/\s+/g, " ");
  if (!clean) return fallback;
  const sentence = clean.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? clean;
  return sentence.length > 140 ? `${sentence.slice(0, 137).trimEnd()}...` : sentence;
}

/**
 * Converte uma linha da view catalogo_publico no formato que o site
 * já usa (o mesmo de data.js). Retorna null para linha inutilizável
 * (sem nome ou sem preço positivo) em vez de derrubar a vitrine.
 *
 * Campos que a view não tem, por enquanto:
 * - sizes: sempre [] (sem grade de tamanhos; vestuário vende sem
 *   escolher tamanho até a gestão ganhar esse cadastro).
 * - specs: montado de categoria/subcategoria, quando houver.
 */
export function mapCatalogRow(row) {
  if (!row || typeof row !== "object") return null;
  const name = text(row.nome);
  const price = money(row.preco);
  if (!name || !(price > 0)) return null;

  const category = siteCategory(text(row.categoria_slug), text(row.subcategoria_slug));
  const slug = SLUG_RE.test(text(row.slug)) ? text(row.slug) : `produto-${row.id ?? ""}`;
  if (!SLUG_RE.test(slug)) return null;

  const compareAtRaw = money(row.preco_antigo);
  const compareAt = row.em_oferta !== false && compareAtRaw > price ? compareAtRaw : null;

  const descricao = text(row.descricao);
  const categoriaNome = text(row.categoria_nome);
  const subcategoriaNome = text(row.subcategoria_nome);
  const summary = summarize(
    descricao,
    [subcategoriaNome, categoriaNome].filter(Boolean).join(" · ") || "Produto ElevenStore.",
  );

  const image = /^https:\/\/[^\s"'<>]+$/i.test(text(row.imagem_url))
    ? text(row.imagem_url)
    : FALLBACK_IMAGE[category];

  const specs = [
    ...(categoriaNome ? [{ label: "Categoria", value: categoriaNome }] : []),
    ...(subcategoriaNome ? [{ label: "Subcategoria", value: subcategoriaNome }] : []),
  ];

  return {
    supabaseId: Number(row.id) || null,
    slug,
    name,
    category,
    price,
    compareAt,
    image,
    summary,
    description: descricao || summary,
    specs,
    // disponivel=false (estoque zerado na gestão) = esgotado no site.
    available: row.disponivel !== false,
    sizes: [],
    isNew: row.selo_lancamento === true,
    // Selo destaque alimenta a coleção "Mais Vendidos" do site.
    bestseller: row.selo_destaque === true,
  };
}

/** Mapeia a lista inteira, descartando inválidos e slugs repetidos. */
export function mapCatalogRows(rows) {
  if (!Array.isArray(rows)) return [];
  const seen = new Set();
  const products = [];
  for (const row of rows) {
    const product = mapCatalogRow(row);
    if (!product || seen.has(product.slug)) continue;
    seen.add(product.slug);
    products.push(product);
  }
  return products;
}

/**
 * Busca a view pública. Retorna a lista de produtos no formato do
 * site, ou null em qualquer problema (rede, HTTP, timeout, JSON
 * inválido ou nenhum produto válido) — quem chama mantém o
 * catálogo de data.js nesse caso.
 */
export async function fetchSupabaseCatalog(fetchImpl = fetch) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const url = `${SUPABASE_URL}/rest/v1/catalogo_publico`
      + `?select=${COLUMNS}&order=selo_destaque.desc,criado_em.desc`;
    const response = await fetchImpl(url, {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        Accept: "application/json",
      },
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const products = mapCatalogRows(await response.json());
    return products.length ? products : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
