# Colocar no ar

## Primeiros passos (o cliente faz tudo, ninguém entra nas contas dele)

Em `/restrito/implantacao`. Fase 1 no endereço provisório (sem banco, progresso no navegador); fase 2 no painel do site novo (com banco).

| # | Passo | Onde | Conferência |
|---|---|---|---|
| 1 | E-mail da empresa (Gmail que ele já tem) + verificação em duas etapas | provisório | formato |
| 2 | Domínio no Registro.br | provisório | RDAP do Registro.br |
| 3 | Conta no GitHub | provisório | API pública do GitHub |
| 4 | Conta na Vercel (com GitHub) + botão "Publicar meu site": copia o código para o GitHub dele, cria o Supabase pela integração da Vercel e publica | provisório | `POST /api/preparar` no site novo: cria as tabelas e anota os passos 1–4 |
| 5 | Convidar `SeabraSistemas` no repositório | site novo | "Já fiz" (eu aceito o convite) |
| 6 | Domínio na Vercel + servidores DNS no Registro.br | site novo | DNS + `/api/preparar` respondendo no domínio |
| 7 | Resend: chave guardada no banco do site | site novo | API do Resend |
| 8 | Google Analytics: convite + ID guardado no banco | site novo | formato |
| 9 | Google Ads: convite + número da conta | site novo | formato |

Nada depende de variável na Vercel do cliente: o banco vem da integração (`NEXT_PUBLIC_SUPABASE_URL`/`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `POSTGRES_URL_NON_POOLING`), as tabelas são criadas por `src/lib/preparar-banco.ts` (anotadas em `_migracoes`), o segredo da sessão deriva da chave do banco, a senha de admin está embutida como hash em `src/lib/sessao.ts` (texto em `.local/provisorio.env`, `ADMIN_SENHA_EMBUTIDA`), e Analytics, Ads e Resend ficam na tabela `configuracao` (migração 0005; a conversão do Ads eu preencho no painel). O cliente entra com o e-mail dele e a senha 123456.

Depende de um repositório-modelo público (`SITE_MODELO_REPO`, padrão `SeabraSistemas/investcartas-site`) para o botão.

## Subida provisória (sem banco)

https://investcartas-provisorio.vercel.app, projeto `investcartas-provisorio` na minha Vercel, publicado pela linha de comando (`vercel deploy --prod --scope seabrasistemas`). **Sem Supabase**: a vitrine mostra as cartas de exemplo, o painel abre só nos Primeiros passos e o progresso fica no navegador de quem faz (localStorage). Variáveis: `INVEST_CLIENTE_SENHA`, `INVEST_ADMIN_SENHA`, `INVEST_SESSAO_SEGREDO`, `SITE_URL`, `SITE_PROVISORIO=1`; valores em `.local/provisorio.env`. Apagar o projeto quando o site estiver na conta deles.

## Contas definitivas

Tudo nas contas da Invest Cartas (e-mail deles), no plano gratuito.

| Serviço | O que fazer | O que volta para o projeto |
|---|---|---|
| **Domínio** | Registrar (Registro.br) e apontar para a Vercel | `SITE_URL` |
| **Supabase** | Criar projeto (região São Paulo). No SQL Editor, rodar `supabase/migrations/0001_chamados.sql`, `0002_cartas_e_leads.sql`, `0003_conteudo.sql` e `0004_implantacao.sql` | `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` |
| **Vercel** | Importar o repositório, definir as variáveis, ligar o domínio | — |
| **Google Ads / Analytics** | Criar a conta e a ação de conversão "Contato" | `NEXT_PUBLIC_GOOGLE_ADS_ID`, `NEXT_PUBLIC_GOOGLE_ADS_CONVERSAO`, `NEXT_PUBLIC_GA_ID` |
| **Resend** (opcional) | Só se quiserem e-mail a cada chamado ou contato | `RESEND_API_KEY`, `EMAIL_REMETENTE` |

Variáveis obrigatórias na Vercel, além das do Supabase: `INVEST_CLIENTE_SENHA`, `INVEST_ADMIN_SENHA` e `INVEST_SESSAO_SEGREDO` (`openssl rand -hex 32`). Sem elas valem os valores de protótipo do código, que não servem para produção.

Conversão medida: clique em qualquer botão de WhatsApp e envio do formulário (`registrarContato` em `src/components/layout/link-whatsapp.tsx`).

## Pendente do cliente

- Arquivo original do logotipo e foto dos dois para a abertura.
- Razão social e CNPJ (eles mesmos preenchem em Textos do site → Empresa e contatos).
- De onde vêm as cartas: cadastro deles no painel (`/restrito/cartas`, uma a uma ou colando a planilha) ou outra fonte.
- Depoimentos reais e Instagram.
