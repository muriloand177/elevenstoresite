export const STORE = {
  name: "ElevenStore",
  tagline: "Padel e Beach Tennis",
  description:
    "Raquetes, bolas, acessórios e vestuário para padel e beach tennis. Monte seu pedido e finalize pelo WhatsApp.",
  /** WhatsApp que recebe os pedidos, no formato internacional (só números). */
  whatsappNumber: "5553991730616",
  whatsappDisplay: "(53) 99173-0616",
};

export const CATEGORIES = [
  { slug: "raquetes-de-padel", name: "Raquetes de Padel", description: "Do primeiro jogo ao nível competição: controle, potência e carbono de verdade." },
  { slug: "raquetes-beach-tennis", name: "Raquetes Beach Tennis", description: "Raquetes leves e precisas para dominar a areia em qualquer nível." },
  { slug: "acessorios", name: "Acessórios", description: "Bolas, raqueteiras e tudo o que não pode faltar na quadra." },
  { slug: "vestuario", name: "Vestuário", description: "Peças leves, de secagem rápida, feitas para jogar no calor." },
];

const SPECIAL_COLLECTIONS = [
  { slug: "lancamentos", name: "Lançamentos", description: "As novidades que acabaram de chegar na ElevenStore." },
  { slug: "ofertas", name: "Ofertas", description: "Produtos com preço reduzido, enquanto durarem os estoques." },
  { slug: "mais-vendidos", name: "Mais Vendidos", description: "Os favoritos de quem joga padel e beach tennis." },
];

export const COLLECTIONS = [...CATEGORIES, ...SPECIAL_COLLECTIONS];

const APPAREL_SIZES = ["P", "M", "G", "GG"];

const RAW_PRODUCTS = [
  {
    slug: "raquete-de-padel-eleven-carbon-12k",
    name: "Raquete de Padel Eleven Carbon 12K",
    category: "raquetes-de-padel",
    price: 1999, compareAt: 2499,
    image: "assets/p-padel-carbon.jpg",
    summary: "Formato gota, carbono 12K. Equilíbrio entre controle e potência.",
    description: "A Carbon 12K é a raquete mais versátil da linha. O formato gota entrega um ponto doce generoso sem abrir mão de força no smash, e a face em carbono 12K dá uma resposta firme e previsível em cada bola.",
    specs: [
      { label: "Formato", value: "Gota" }, { label: "Face", value: "Carbono 12K" },
      { label: "Núcleo", value: "EVA Soft" }, { label: "Peso", value: "360 a 375 g" },
      { label: "Nível", value: "Intermediário a avançado" },
    ],
    available: true, sizes: [], isNew: true, bestseller: true,
  },
  {
    slug: "raquete-de-padel-eleven-start",
    name: "Raquete de Padel Eleven Start",
    category: "raquetes-de-padel",
    price: 749, compareAt: 899,
    image: "assets/p-padel-start.jpg",
    summary: "Leve e fácil de jogar. A primeira raquete ideal.",
    description: "Pensada para quem está começando. Face em fibra de vidro, mais macia e tolerante, com ponto doce amplo para acertar a bola desde a primeira aula.",
    specs: [
      { label: "Formato", value: "Redondo" }, { label: "Face", value: "Fibra de vidro" },
      { label: "Núcleo", value: "EVA Soft" }, { label: "Peso", value: "345 a 360 g" },
      { label: "Nível", value: "Iniciante" },
    ],
    available: true, sizes: [], isNew: false, bestseller: false,
  },
  {
    slug: "raquete-beach-tennis-eleven-mare-12k",
    name: "Raquete Beach Tennis Eleven Maré 12K",
    category: "raquetes-beach-tennis",
    price: 1299, compareAt: 1599,
    image: "assets/p-beach-mare.jpg",
    summary: "Carbono 12K com face áspera. Potência com muito efeito.",
    description: "A Maré 12K une saída de bola rápida e tratamento áspero na face para saques e smashes com muito efeito. Uma raquete completa para quem já compete.",
    specs: [
      { label: "Face", value: "Carbono 12K com textura" }, { label: "Núcleo", value: "EVA Soft" },
      { label: "Comprimento", value: "50 cm" }, { label: "Espessura", value: "22 mm" },
      { label: "Peso", value: "330 a 345 g" },
    ],
    available: true, sizes: [], isNew: true, bestseller: true,
  },
  {
    slug: "raquete-beach-tennis-eleven-areia-3k",
    name: "Raquete Beach Tennis Eleven Areia 3K",
    category: "raquetes-beach-tennis",
    price: 1099.9, compareAt: null,
    image: "assets/p-beach-areia.jpg",
    summary: "Carbono 3K. Toque macio e ótimo controle na rede.",
    description: "Face em carbono 3K, mais flexível, para quem valoriza controle e conforto. A Areia perdoa golpes fora do centro e protege o braço em jogos longos.",
    specs: [
      { label: "Face", value: "Carbono 3K" }, { label: "Núcleo", value: "EVA Soft" },
      { label: "Comprimento", value: "50 cm" }, { label: "Espessura", value: "22 mm" },
      { label: "Peso", value: "325 a 340 g" },
    ],
    available: true, sizes: [], isNew: false, bestseller: true,
  },
  {
    slug: "bolas-de-padel-eleven-tubo-com-3",
    name: "Bolas de Padel Eleven Pro, tubo com 3",
    category: "acessorios",
    price: 59.9, compareAt: null,
    image: "assets/p-bolas-padel.jpg",
    summary: "Tubo pressurizado com 3 bolas de alta durabilidade.",
    description: "Bolas pressurizadas com feltro reforçado, que mantêm o quique por mais partidas. Indicadas para treino e jogo.",
    specs: [
      { label: "Quantidade", value: "3 bolas" }, { label: "Embalagem", value: "Tubo pressurizado" },
      { label: "Uso", value: "Treino e competição" },
    ],
    available: true, sizes: [], isNew: false, bestseller: true,
  },
  {
    slug: "raqueteira-de-padel-eleven-pro",
    name: "Raqueteira de Padel Eleven Pro",
    category: "acessorios",
    price: 449, compareAt: 549,
    image: "assets/p-raqueteira.jpg",
    summary: "Cabe duas raquetes, roupa, tênis e tudo o mais.",
    description: "Dois compartimentos laterais térmicos para raquetes, bolso ventilado para tênis e alças acolchoadas que viram mochila. Espaço de sobra para o dia de jogo.",
    specs: [
      { label: "Capacidade", value: "Até 2 raquetes" }, { label: "Bolso para tênis", value: "Sim, ventilado" },
      { label: "Alças", value: "Acolchoadas, tipo mochila" },
    ],
    available: true, sizes: [], isNew: true, bestseller: false,
  },
  {
    slug: "camiseta-eleven-dry-masculina",
    name: "Camiseta Eleven Dry Masculina",
    category: "vestuario",
    price: 149.9, compareAt: null,
    image: "assets/p-camiseta.jpg",
    summary: "Tecido leve de secagem rápida, com proteção UV.",
    description: "Camiseta em poliamida leve, com secagem rápida e proteção solar. Modelagem que acompanha o movimento sem prender.",
    specs: [
      { label: "Tecido", value: "Poliamida com elastano" }, { label: "Proteção", value: "UV 50+" },
      { label: "Modelagem", value: "Regular" },
    ],
    available: true, sizes: APPAREL_SIZES, isNew: true, bestseller: false,
  },
  {
    slug: "viseira-eleven-sun",
    name: "Viseira Eleven Sun",
    category: "vestuario",
    price: 69.9, compareAt: 89.9,
    image: "assets/p-viseira.jpg",
    summary: "Leve, ajustável e com forro que absorve o suor.",
    description: "Viseira em tecido de secagem rápida, com regulagem traseira e faixa interna que absorve o suor. Tamanho único.",
    specs: [
      { label: "Tamanho", value: "Único, ajustável" }, { label: "Tecido", value: "Poliéster de secagem rápida" },
    ],
    available: true, sizes: [], isNew: false, bestseller: false,
  },
];

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const IMAGE_RE = /^(?:assets\/[a-z0-9._-]+|https:\/\/[^\s"'<>]+)$/i;

/** Descarta produto malformado em vez de derrubar a vitrine inteira. */
function isValidProduct(p) {
  const ok = p && SLUG_RE.test(p.slug ?? "") && typeof p.name === "string" && p.name.trim()
    && CATEGORIES.some((c) => c.slug === p.category)
    && Number.isFinite(p.price) && p.price > 0
    && (p.compareAt === null || (Number.isFinite(p.compareAt) && p.compareAt > 0))
    && IMAGE_RE.test(p.image ?? "")
    && Array.isArray(p.sizes) && p.sizes.every((s) => typeof s === "string" && s.trim())
    && Array.isArray(p.specs);
  if (!ok) console.warn("Produto ignorado por dados inválidos:", p?.slug ?? p);
  return ok;
}

/** available: false tira o produto da compra (selo Esgotado). Omitido = disponível. */
export let PRODUCTS = RAW_PRODUCTS.filter(isValidProduct)
  .map((p) => ({ available: true, ...p }));

/**
 * Troca o catálogo manual pelo catálogo da gestão (Supabase, ver
 * catalogo-supabase.js), já mapeado para este mesmo formato.
 * Só troca se vier pelo menos 1 produto válido: lista vazia ou
 * inválida mantém o catálogo atual, para o site nunca ficar em
 * branco. Retorna true se trocou.
 */
export function replaceCatalog(products) {
  if (!Array.isArray(products)) return false;
  const valid = products.filter(isValidProduct)
    .map((p) => ({ available: true, ...p }));
  if (valid.length === 0) return false;
  PRODUCTS = valid;
  return true;
}

export const SORT_OPTIONS = [
  { value: "destaques", label: "Destaques" },
  { value: "menor-preco", label: "Menor preço" },
  { value: "maior-preco", label: "Maior preço" },
  { value: "maior-desconto", label: "Maior desconto" },
];

export const getProduct = (slug) => PRODUCTS.find((p) => p.slug === slug);
export const getCollection = (slug) => COLLECTIONS.find((c) => c.slug === slug);
export const getCategoryName = (slug) => CATEGORIES.find((c) => c.slug === slug)?.name ?? "";

export function getCollectionProducts(slug) {
  switch (slug) {
    case "lancamentos": return PRODUCTS.filter((p) => p.isNew);
    case "ofertas": return PRODUCTS.filter((p) => p.compareAt !== null);
    case "mais-vendidos": return PRODUCTS.filter((p) => p.bestseller);
    default: return PRODUCTS.filter((p) => p.category === slug);
  }
}

export const parseSortOrder = (value) =>
  SORT_OPTIONS.some((o) => o.value === value) ? value : "destaques";

const discountOf = (p) => (p.compareAt === null ? 0 : 1 - p.price / p.compareAt);

export function sortProducts(products, order) {
  const list = [...products];
  if (order === "menor-preco") return list.sort((a, b) => a.price - b.price);
  if (order === "maior-preco") return list.sort((a, b) => b.price - a.price);
  if (order === "maior-desconto") return list.sort((a, b) => discountOf(b) - discountOf(a));
  return list;
}

const normalize = (text) =>
  text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/** Busca por todas as palavras digitadas, ignorando acentos e maiúsculas. */
export function searchProducts(query) {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  return PRODUCTS.filter((p) => {
    const haystack = normalize(`${p.name} ${getCategoryName(p.category)} ${p.summary}`);
    return words.every((w) => haystack.includes(w));
  });
}
