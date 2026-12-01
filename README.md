# Li e Marquei: landing page da bio

Página do link da bio do @liemarqueioficial. Cada trecho postado no feed ganha um cartão com capa, trecho e link de afiliado da Amazon.

## Arquivos

| Arquivo | Para que serve | Você mexe? |
|---|---|---|
| `livros.json` | A lista de livros | **Sim, a cada post** |
| `capas/` | As imagens das capas | **Sim, a cada post** |
| `img/logo.png` | Logo do perfil | Troque pelo arquivo original em boa qualidade |
| `index.html` | A estrutura da página | Raramente |
| `style.css` | Cores, fontes e layout | Raramente |
| `script.js` | Lê o `livros.json` e monta a página | Raramente |
| `netlify.toml` | Configuração do Netlify | Não |

## Adicionar um livro novo (a cada post)

1. Salve a capa em `capas/`, com nome sem acento e sem espaço. Exemplo: `capas/mindset.jpg`.
2. No `livros.json`, copie um bloco `{ ... }`, cole no começo da lista e troque os dados:

```json
{
  "id": "mindset",
  "titulo": "Mindset",
  "autor": "Carol S. Dweck",
  "trecho": "O trecho que você postou",
  "capa": "capas/mindset.jpg",
  "link": "https://amzn.to/SEU-LINK",
  "categorias": ["favoritos"],
  "data": "2026-12-02"
},
```

- `id`: vira o link direto do livro (`seusite.netlify.app/#mindset` abre a gaveta daquele livro).
- `categorias`: pode ter `favoritos`, `ofertas` e `indicacoes`, quantas quiser, ou `[]` para nenhuma.
- `data`: formato ano-mês-dia. A página põe o mais recente em cima, usa ele como livro em destaque (3D) e mostra o selo "Novo no feed" por 7 dias.
- `destaque` (opcional): coloque `"destaque": true` num livro para fixar ele no topo, mesmo que não seja o mais recente.
- Atenção à vírgula: todo bloco termina com `},`, menos o último da lista, que termina só com `}`.

3. Commit no GitHub. O Netlify publica sozinho em uns 30 segundos.

## Testar no computador

O `fetch` do `livros.json` não funciona abrindo o `index.html` com dois cliques. Abra a pasta no VS Code e use a extensão **Live Server** ("Open with Live Server").
