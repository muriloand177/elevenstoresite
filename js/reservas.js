/**
 * Trava de estoque (reserva temporária) — pedido do Murilo, 18/12/2026.
 *
 * Ao adicionar ao carrinho, o site chama a RPC `reservar_produto` no
 * Supabase: se houver unidade livre (estoque menos reservas ativas de
 * outros clientes), ela fica reservada pra este navegador por 15 min.
 * Se outro cliente já reservou a última unidade, a RPC devolve
 * ok=false e quantas unidades ainda dá pra levar — o site trava aí.
 *
 * Segurança/fallback: a tabela de reservas não é acessível direto pelo
 * anon, só pelas RPCs. Se a RPC ainda não existir no banco (SQL não
 * rodado), der erro de rede ou o produto não tiver id do Supabase
 * (catálogo manual), a compra segue como antes, sem travar o cliente.
 */

const SUPABASE_URL = "https://vleruzhdwhvrryszkaqc.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZsZXJ1emhkd2h2cnJ5c3prYXFjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAzNDIxMDMsImV4cCI6MjEwNTkxODEwM30.DtccK8R6Qpxk9mMu1ig0dMrLtp0MXdLQG-aJ5BbnMw0";
const TOKEN_KEY = "elevenstore-reserva-token";
const TIMEOUT_MS = 4000;

// slug -> { qty, expiresAt } das reservas confirmadas deste navegador.
const active = new Map();

function token() {
  try {
    let t = localStorage.getItem(TOKEN_KEY);
    if (!t) {
      t = (crypto.randomUUID ? crypto.randomUUID() : `r-${Date.now()}-${Math.random().toString(36).slice(2)}`);
      localStorage.setItem(TOKEN_KEY, t);
    }
    return t;
  } catch {
    return "sem-token";
  }
}

async function rpc(name, body, fetchImpl = fetch) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetchImpl(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!response.ok) return null; // RPC inexistente/erro: fallback
    return await response.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Tenta reservar `quantity` unidades do produto pra este navegador.
 * Retorna { ok, availableForYou, fallback } — fallback=true significa
 * "não deu pra conferir" e a compra segue como antes.
 */
export async function reserveProduct(product, quantity, fetchImpl = fetch) {
  const id = Number(product?.supabaseId);
  if (!id || !(quantity > 0)) return { ok: true, fallback: true };
  const result = await rpc("reservar_produto", {
    p_produto_id: id,
    p_token: token(),
    p_quantidade: Math.round(quantity),
  }, fetchImpl);
  if (!result || typeof result.ok !== "boolean") return { ok: true, fallback: true };
  if (result.ok) {
    active.set(product.slug, {
      qty: Math.round(quantity),
      expiresAt: result.reservado_ate || null,
    });
  }
  return {
    ok: result.ok,
    availableForYou: Number(result.disponivel_para_voce ?? 0),
    expiresAt: result.reservado_ate || null,
    fallback: false,
  };
}

export async function releaseProduct(product, fetchImpl = fetch) {
  const id = Number(product?.supabaseId);
  if (product?.slug) active.delete(product.slug);
  if (!id) return;
  await rpc("liberar_reserva", { p_token: token(), p_produto_id: id }, fetchImpl);
}

export async function releaseAllReservations(fetchImpl = fetch) {
  active.clear();
  await rpc("liberar_reserva", { p_token: token(), p_produto_id: null }, fetchImpl);
}

export function hasActiveReservation() {
  return active.size > 0;
}

/** Renova as reservas dos itens que continuam no carrinho. */
export async function renewReservations(lines) {
  const bySlug = new Map();
  for (const line of lines || []) {
    const found = bySlug.get(line.slug);
    if (found) found.qty += line.quantity;
    else bySlug.set(line.slug, { product: line.product, qty: line.quantity });
  }
  for (const { product, qty } of bySlug.values()) {
    if (active.has(product.slug)) await reserveProduct(product, qty);
  }
}
