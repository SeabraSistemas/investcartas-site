@AGENTS.md

# Invest Cartas — Guia para Claude

Site próprio da **Invest Cartas** (Rafael Valadão e Blanca Felete, Florianópolis): vitrine de cartas de crédito contempladas, com contato por WhatsApp e formulário. Montado no modelo da Ranove (`~/Projects/ranove`), de onde veio a central de chamados.

Diferença para a Ranove: **Supabase e Vercel são da conta deles**, no plano gratuito. Ver `docs/implantacao.md`.

## Stack

Next.js 16 (App Router) + React 19 + Tailwind v4 + Radix UI + Supabase (só no servidor, service role). PT-BR.

```bash
npm run dev -- -p 3210
npm run build
npm run lint
npm run typecheck
```

## Regras

1. **Texto do site em `CONTEUDO_PADRAO` (`src/content/site.ts`)**, nunca escrito no componente. O cliente edita tudo em `/restrito/conteudo`; o que ele grava fica por cima do original (tabela `conteudo`, ou `.local/conteudo.json` sem Supabase fora de produção). Componentes de servidor leem `conteudoDoSite()`; os de cliente, `useConteudo()`. **Nunca importar `CONTEUDO_PADRAO` num componente.** O editor é desenhado pela forma do objeto: campo novo ali aparece no painel sozinho (rótulo em `ROTULO_CAMPO`, `src/lib/conteudo.ts`).
2. **Dinheiro em centavos inteiros**; formatar só na tela com `formatarReais()`.
3. **Cartas só por `src/lib/cartas-dados.ts`**: sem Supabase devolve as cartas de exemplo (`src/data/cartas-exemplo.ts`, copiadas da página de parceiro, não são estoque real); com Supabase, só a tabela `cartas`.
4. **Filtros na URL** (`/cartas?tipo=imovel&credito_max=700.000`), filtrados no servidor. Ver `src/lib/cartas.ts`.
5. **Área restrita** (`/restrito`, cadeado no rodapé): Chamados, Cartas, Contatos e Textos do site. Sessão por cookie assinado (`src/lib/sessao.ts`); toda autorização nas server actions.
6. **Texto corrido justificado** (classe `texto-corrido`); sem parágrafos explicando como a tela funciona.
7. Server Components por padrão; `"use client"` só com interação.

## Identidade

Preto carvão e dourado metálico do logotipo (tokens em `src/app/globals.css`). Títulos em Playfair Display, interface em Montserrat. O símbolo é SVG (`src/components/layout/marca.tsx`), redesenhado a partir do logotipo.
