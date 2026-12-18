/**
 * Banners do carrossel vindos da gestão (Supabase), com fallback
 * para os slides fixos de app.js.
 *
 * O site lê SÓ banners ativos (RLS libera select de ativo=true
 * para anon). Se a busca falhar, demorar, vier vazia ou inválida,
 * retorna null e o carrossel continua com os banners atuais —
 * nunca fica em branco.
 */

const SUPABASE_URL = "https://vleruzhdwhvrryszkaqc.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZsZXJ1emhkd2h2cnJ5c3prYXFjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAzNDIxMDMsImV4cCI6MjEwNTkxODEwM30.DtccK8R6Qpxk9mMu1ig0dMrLtp0MXdLQG-aJ5BbnMw0";

const TIMEOUT_MS = 5000;
const MAX_SLIDES = 5;

// Destinos que existem no site (categorias e coleções).
export const BANNER_DESTINOS = [
  "raquetes-de-padel", "raquetes-beach-tennis", "acessorios",
  "vestuario", "lancamentos", "ofertas", "mais-vendidos",
];

const text = (value, max) =>
  (typeof value === "string" ? value.trim().slice(0, max) : "");

/** Converte uma linha da tabela banners no formato do carrossel. */
export function mapBannerRow(row) {
  if (!row || typeof row !== "object") return null;
  const title = text(row.titulo, 60);
  const image = text(row.imagem_url, 500);
  if (!title) return null;
  if (!/^https:\/\/[^\s"'<>]+$/i.test(image) && !/^assets\/[\w./-]+$/.test(image)) return null;
  const slug = BANNER_DESTINOS.includes(text(row.botao_destino, 60))
    ? text(row.botao_destino, 60)
    : "ofertas";
  return {
    image,
    alt: title,
    eyebrow: text(row.selo, 30) || "ElevenStore",
    title,
    text: text(row.texto, 120),
    cta: text(row.botao_texto, 40) || "Ver produtos",
    slug,
  };
}

export function mapBannerRows(rows) {
  if (!Array.isArray(rows)) return [];
  return rows.map(mapBannerRow).filter(Boolean).slice(0, MAX_SLIDES);
}

export async function fetchSupabaseBanners(fetchImpl = fetch) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const url = `${SUPABASE_URL}/rest/v1/banners`
      + "?select=selo,titulo,texto,botao_texto,botao_destino,imagem_url,ordem,ativo"
      + "&ativo=eq.true&order=ordem.asc,id.asc&limit=5";
    const response = await fetchImpl(url, {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        Accept: "application/json",
      },
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const slides = mapBannerRows(await response.json());
    return slides.length ? slides : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
