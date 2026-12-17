# ElevenStore — site estático

Site estático (HTML, CSS e JavaScript puro) da ElevenStore: catálogo de padel e
beach tennis com carrinho e finalização de pedido pelo WhatsApp.

## Como rodar localmente

- Não abra o `index.html` com duplo clique (o navegador bloqueia os módulos JS).
- VS Code: instale a extensão "Live Server" e clique em "Go Live" no `index.html`.
- Terminal: dentro desta pasta, rode `npx serve .` e abra o endereço mostrado.

## Como publicar sem custo

- Netlify Drop: arraste a pasta descompactada em https://app.netlify.com/drop
- GitHub Pages: suba estes arquivos num repositório e ative Pages na branch principal.

Ao publicar com domínio próprio, atualize `sitemap.xml`, `robots.txt` e as
metatags `og:image`/`canonical` do `index.html` para URLs absolutas.

## Catálogo: gestão (Supabase) com reserva manual

Ao abrir, o site mostra na hora o catálogo manual de `js/data.js` e, em
paralelo, busca os produtos ativos da gestão na view pública
`catalogo_publico` do Supabase (`js/catalogo-supabase.js`). Se vier pelo
menos 1 produto válido, a vitrine troca para o catálogo da gestão
(preço, preço antigo/oferta, selos de lançamento e destaque, foto e
esgotado quando o estoque zera). Se a busca falhar ou não houver produto
ativo, fica o catálogo manual — o site nunca abre em branco.

Para um produto aparecer: na gestão, preencher nome e preço de venda
(maior que zero) e marcar como ativo no site. Slug, descrição, categoria
e foto são opcionais (sem foto entra uma imagem reserva da categoria;
sem categoria o produto cai em Acessórios). Tamanhos de vestuário ainda
não vêm da gestão: esses produtos vendem sem escolha de tamanho.

## Onde editar

- WhatsApp e catálogo reserva: `js/data.js`
  (campo `available: false` marca o produto como esgotado)
- Ligação com a gestão (URL/chave pública e mapeamento): `js/catalogo-supabase.js`
- Preços, Pix, parcelas e frete grátis: `js/pricing.js`
- Carrinho: `js/cart.js` · Mensagem do pedido: `js/whatsapp.js`

## Testes

```sh
node --test "tests/*.test.js"
```
