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

## Onde editar

- WhatsApp, produtos e disponibilidade: `js/data.js`
  (campo `available: false` marca o produto como esgotado)
- Preços, Pix, parcelas e frete grátis: `js/pricing.js`
- Carrinho: `js/cart.js` · Mensagem do pedido: `js/whatsapp.js`

## Testes

```sh
node --test "tests/*.test.js"
```
