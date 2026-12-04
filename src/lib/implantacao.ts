/**
 * Primeiros passos: tudo o que a Invest Cartas faz, no nome dela, para o site
 * ir ao ar (/restrito/implantacao).
 *
 * A regra que desenha tudo: **ninguém além do cliente entra nas contas dele, e
 * nada é pago**. Ele cria cada conta no plano grátis (GitHub, Supabase,
 * Cloudflare); o site é publicado por um botão que copia o código para o
 * GitHub dele; a Seabra entra só por convite, com o próprio login.
 *
 * Os passos até "Site no ar" são feitos no endereço provisório; os seguintes,
 * no painel do site novo, que já tem banco. Cada passo tem uma conferência
 * (ver `src/lib/implantacao-dados.ts`) e o seguinte só abre depois dela.
 *
 * Arquivo puro: o navegador também o importa.
 */

export const IDS_PASSO = [
  "email",
  "github",
  "banco",
  "publicar",
  "convite",
  "dominio",
  "apontar",
  "resend",
  "analytics",
  "ads",
] as const;

export type IdPasso = (typeof IDS_PASSO)[number];

export function ehPasso(valor: string): valor is IdPasso {
  return (IDS_PASSO as readonly string[]).includes(valor);
}

/** Passos feitos no endereço provisório; os outros, no site novo. */
export const PASSOS_PROVISORIO: readonly IdPasso[] = ["email", "github", "banco", "publicar"];

export type EstadoPasso = "pendente" | "feito" | "dispensado";

export interface Instrucao {
  texto: string;
  /** Botão que abre o serviço em outra aba. */
  link?: { rotulo: string; href: string };
  /** Valor para copiar com um clique. */
  copiar?: string[];
}

export interface Passo {
  id: IdPasso;
  titulo: string;
  /** Custo e tempo, numa linha. */
  resumo: string;
  instrucoes: Instrucao[];
  /** O que o cliente cola para a conferência. Sem campo, o passo só tem o botão. */
  campo?: { rotulo: string; exemplo: string; secreto?: boolean };
  /** Sem conferência automática possível: o botão é "Já fiz". */
  semConferencia?: boolean;
  /** O próprio cliente pode pular. */
  opcional?: boolean;
}

/** O que o navegador recebe de cada passo. O segredo em si nunca vai. */
export interface Progresso {
  estado: EstadoPasso;
  valor: string;
  detalhe: string;
  liberado: boolean;
  temSegredo: boolean;
}

export const PROGRESSO_VAZIO: Progresso = {
  estado: "pendente",
  valor: "",
  detalhe: "",
  liberado: false,
  temSegredo: false,
};

export interface Contexto {
  /** E-mail da Seabra, convidado na Cloudflare, no Supabase e no Google. */
  seabraEmail: string;
  /** Usuário da Seabra no GitHub, convidado no repositório. */
  seabraGithub: string;
  /** Repositório-modelo que o botão "Publicar meu site" copia. */
  repositorioModelo: string;
  /** E-mail da empresa (passo 1). */
  empresa: string;
  /** Usuário do GitHub da empresa (passo 2). */
  github: string;
  /** Endereço do banco no Supabase (passo 3). */
  banco: string;
  /** Endereço do site na Cloudflare (passo 4). */
  site: string;
  /** Domínio próprio (opcional). */
  dominio: string;
}

/** Os servidores de nomes que a Cloudflare dá a cada conta terminam assim. */
export const SUFIXO_DNS_CLOUDFLARE = ".ns.cloudflare.com";

/** Link do botão "Publicar meu site": copia o código para o GitHub do cliente e publica na Cloudflare dele. */
export function linkPublicar(repositorio: string): string {
  return `https://deploy.workers.cloudflare.com/?url=${encodeURIComponent(repositorio)}`;
}

export function montarPassos(contexto: Contexto): Passo[] {
  const conta = contexto.empresa || "o e-mail da empresa";
  const dominio = contexto.dominio || "o seu domínio";
  const github = contexto.github || "seu-usuario";
  const banco = contexto.banco || "o endereço do passo 3";

  const passos: Passo[] = [
    {
      id: "email",
      titulo: "E-mail da empresa",
      resumo: "Grátis · 2 minutos",
      instrucoes: [
        {
          texto:
            "Use o Gmail da empresa. Ele vai ser o dono de todas as contas do site, e com ele você entra em todas sem criar senha nova.",
        },
        {
          texto:
            "Ligue a verificação em duas etapas nesse Gmail. É ela que protege todas as contas dos próximos passos.",
          link: { rotulo: "Abrir a segurança do Google", href: "https://myaccount.google.com/signinoptions/two-step-verification" },
        },
        { texto: "Digite o e-mail abaixo e confira." },
      ],
      campo: { rotulo: "E-mail da empresa", exemplo: "invest.cartas@gmail.com" },
    },
    {
      id: "github",
      titulo: "Conta do código",
      resumo: "Grátis · 5 minutos",
      instrucoes: [
        {
          texto: `Abra o GitHub, clique em "Continue with Google" e escolha ${conta}.`,
          link: { rotulo: "Abrir o GitHub", href: "https://github.com/signup" },
        },
        {
          texto: 'Escolha um nome de usuário curto, como "investcartas", e termine o cadastro. É nessa conta que fica o código do site.',
        },
        { texto: "Cole abaixo o nome de usuário que você escolheu." },
      ],
      campo: { rotulo: "Usuário do GitHub", exemplo: "investcartas" },
    },
    {
      id: "banco",
      titulo: "Banco de dados",
      resumo: "Grátis · 10 minutos",
      instrucoes: [
        {
          texto: 'Abra o Supabase e clique em "Continue with GitHub". Autorize com a conta do passo 2.',
          link: { rotulo: "Abrir o Supabase", href: "https://supabase.com/dashboard/sign-in" },
        },
        {
          texto: 'Crie a organização: nome "Invest Cartas", tipo "Company" e plano "Free". Clique em "Create organization".',
        },
        {
          texto:
            'Crie o projeto: nome "investcartas" e região "South America (São Paulo)". Em "Database password", clique em "Generate a password" e depois em "Copy". Guarde essa senha: ela vai no passo 4.',
        },
        { texto: 'Clique em "Create new project" e espere uns dois minutos, até a tela do projeto abrir.' },
        {
          texto: 'Na tela do projeto, logo abaixo do nome, aparece um endereço terminado em .supabase.co. Clique em "Copy" ao lado dele e cole abaixo.',
        },
      ],
      campo: { rotulo: "Project URL", exemplo: "https://abcdefghijklmnopqrst.supabase.co" },
    },
    {
      id: "publicar",
      titulo: "Site no ar",
      resumo: "Grátis · 15 minutos",
      instrucoes: [
        {
          texto: `Abra a Cloudflare, clique em "Google" e escolha ${conta}. Se ela pedir, confirme o e-mail que chegar.`,
          link: { rotulo: "Abrir a Cloudflare", href: "https://dash.cloudflare.com/sign-up" },
        },
        {
          texto:
            'Clique no botão abaixo. Se a Cloudflare perguntar a conta, escolha a sua. Em "Git account", clique em "New GitHub connection" e autorize a conta do passo 2.',
          link: { rotulo: "Publicar meu site", href: linkPublicar(contexto.repositorioModelo) },
        },
        {
          texto: 'Deixe marcada a caixa "Create private Git repository" e o "Project name" como veio ("investcartas").',
        },
        { texto: "Mais abaixo aparecem três campos. Preencha cada um com o que está no Supabase:" },
        { texto: `SUPABASE_URL: o mesmo endereço do passo 3 (${banco}).` },
        {
          texto:
            'SUPABASE_SECRET_KEY: no Supabase, clique na engrenagem no canto de baixo à esquerda ("Project Settings") e depois em "API Keys". Em "Secret keys", clique no ícone de copiar ao lado da chave que começa com "sb_secret_".',
        },
        {
          texto:
            'POSTGRES_URL: no Supabase, clique em "Connect" no topo da tela, depois no quadro "Direct" e marque "Session pooler". Copie o endereço que aparece embaixo e troque [YOUR-PASSWORD] pela senha que você guardou no passo 3, sem os colchetes.',
        },
        {
          texto:
            'Não mexa nos campos de baixo ("Build command" e os outros). Clique em "Deploy" e espere uns cinco minutos. Quando terminar, copie o endereço que termina em .workers.dev e cole abaixo. A conferência prepara o banco do seu site.',
        },
      ],
      campo: { rotulo: "Endereço do site", exemplo: "investcartas.investcartas.workers.dev" },
    },
    {
      id: "convite",
      titulo: "Liberar meu acesso",
      resumo: "Grátis · 10 minutos",
      semConferencia: true,
      instrucoes: [
        {
          texto:
            'Código: abra os colaboradores, clique em "Add people", cole o usuário abaixo, escolha na lista e clique em "Add to repository".',
          link: { rotulo: "Abrir os colaboradores", href: `https://github.com/${github}/investcartas/settings/access` },
          copiar: [contexto.seabraGithub],
        },
        {
          texto:
            'Site: abra o convite da Cloudflare e cole o e-mail abaixo em "Adicionar endereços de e-mail". Em "Pesquisar por nome da função", digite workers e ligue "Workers Admin". Clique em "Criar política" e depois em "Convidar membros".',
          link: { rotulo: "Abrir o convite da Cloudflare", href: "https://dash.cloudflare.com/?to=/:account/members/invite" },
          copiar: [contexto.seabraEmail],
        },
        {
          texto:
            'Banco: abra a equipe do Supabase, clique em "Invite members", cole o e-mail abaixo, escolha "Developer" e clique em "Invite".',
          link: { rotulo: "Abrir a equipe do Supabase", href: "https://supabase.com/dashboard/org/_/team" },
          copiar: [contexto.seabraEmail],
        },
      ],
    },
    {
      id: "dominio",
      titulo: "Endereço próprio",
      resumo: "R$ 40 por ano · 10 minutos",
      instrucoes: [
        {
          texto:
            "É o nome do site que as pessoas digitam, como investcartas.com.br. Ele é comprado no Registro.br, fica no nome da empresa e é renovado uma vez por ano. Se a empresa já tem um, pule para o último item.",
        },
        {
          texto:
            'Abra o Registro.br, digite o nome que você quer em "PESQUISAR DOMÍNIO" e aperte Enter. Se aparecer "Domínio disponível para registro", ele está livre. Se não, clique em "PESQUISAR NOVAMENTE" e tente outro nome.',
          link: { rotulo: "Abrir o Registro.br", href: "https://registro.br" },
        },
        {
          texto:
            'Deixe marcado "R$ 40,00 por 1 ano" e clique em "REGISTRAR". Entre com a conta da empresa ou crie uma com o CNPJ (ou o CPF), usando o e-mail do passo 1.',
        },
        { texto: "Confirme o registro e pague por Pix, boleto ou cartão. O pagamento vai direto ao Registro.br." },
        { texto: "Digite o domínio abaixo, sem www, e confira. Se acabou de pagar, a confirmação pode levar alguns minutos." },
      ],
      campo: { rotulo: "Domínio", exemplo: "investcartas.com.br" },
    },
    {
      id: "apontar",
      titulo: "Ligar o endereço ao site",
      resumo: "Grátis · 15 minutos",
      instrucoes: [
        {
          texto: `Na Cloudflare, abra "Adicionar um domínio", digite ${dominio} e continue. Escolha o plano "Free" e siga até aparecerem dois servidores de nomes, terminados em .ns.cloudflare.com.`,
          link: { rotulo: "Abrir a Cloudflare", href: "https://dash.cloudflare.com/?to=/:account/add-site" },
        },
        {
          texto: `No Registro.br, clique em ${dominio} e depois em "Alterar servidores DNS". Apague o que estiver nos campos, cole os dois servidores da Cloudflare, um em cada campo, e salve.`,
          link: { rotulo: "Abrir o Registro.br", href: "https://registro.br/painel/" },
        },
        {
          texto: `Volte à Cloudflare e abra o site: "Workers e Pages" → "investcartas" → "Configurações" → "Domínios e rotas" → "Adicionar" → "Domínio personalizado". Digite ${dominio} e confirme.`,
          link: { rotulo: "Abrir o site na Cloudflare", href: "https://dash.cloudflare.com/?to=/:account/workers/services/view/investcartas/production/settings" },
        },
        {
          texto:
            "A troca leva de alguns minutos a duas horas para valer. Clique em conferir; se ainda não tiver valido, volte mais tarde e confira de novo.",
        },
      ],
    },
    {
      id: "resend",
      titulo: "Avisos por e-mail",
      resumo: "Grátis · 5 minutos",
      instrucoes: [
        {
          texto:
            'Entre no Resend clicando em "Sign up with GitHub". É ele que manda para o seu e-mail cada contato novo do site.',
          link: { rotulo: "Abrir o Resend", href: "https://resend.com/signup" },
        },
        {
          texto:
            'Abra a página de chaves, clique em "Create API Key", dê o nome "site", escolha "Full access" e confirme.',
          link: { rotulo: "Abrir as chaves", href: "https://resend.com/api-keys" },
        },
        { texto: "A chave aparece uma única vez. Copie e cole abaixo; ela fica guardada só no banco do seu site." },
      ],
      campo: { rotulo: "Chave do Resend", exemplo: "re_...", secreto: true },
    },
    {
      id: "analytics",
      titulo: "Google Analytics",
      resumo: "Grátis · 10 minutos",
      instrucoes: [
        {
          texto: `Entre com ${conta} e clique em "Começar a medir". Nome da conta: "Invest Cartas". Nome da propriedade: "Site". Fuso horário e moeda: Brasil e Real.`,
          link: { rotulo: "Abrir o Analytics", href: "https://analytics.google.com" },
        },
        {
          texto: `Na escolha da plataforma, clique em "Web", digite ${contexto.dominio || contexto.site.replace(/^https?:\/\//, "") || "o endereço do site"} e dê o nome "Site". Vai aparecer o "ID da métrica", que começa com G-.`,
        },
        {
          texto:
            'Convide a Seabra: clique na engrenagem "Administrador", em "Gerenciamento de acesso à conta", no botão "+" e em "Adicionar usuários". Cole o e-mail abaixo e marque "Administrador".',
          copiar: [contexto.seabraEmail],
        },
        { texto: "Cole abaixo o ID da métrica. O site passa a medir as visitas sozinho." },
      ],
      campo: { rotulo: "ID da métrica", exemplo: "G-XXXXXXXXXX" },
    },
    {
      id: "ads",
      titulo: "Google Ads",
      resumo: "Conta grátis, anúncios pagos · 15 minutos",
      instrucoes: [
        {
          texto: `Entre com ${conta} e crie a conta. Se o Google pedir para montar uma campanha logo de cara, procure a opção de pular ou de criar a conta sem campanha; as campanhas eu monto depois.`,
          link: { rotulo: "Abrir o Google Ads", href: "https://ads.google.com" },
        },
        {
          texto:
            "Cadastre a forma de pagamento da empresa quando o Google pedir. O cartão fica só com o Google e nada é cobrado enquanto não houver anúncio rodando.",
        },
        {
          texto:
            'Convide a Seabra: no menu "Administrador", abra "Acesso e segurança", clique no botão "+", cole o e-mail abaixo, escolha "Administrador" e envie o convite.',
          copiar: [contexto.seabraEmail],
        },
        { texto: "Copie o número da conta, que fica no canto de cima da tela e tem dez dígitos, e cole abaixo." },
      ],
      campo: { rotulo: "Número da conta", exemplo: "123-456-7890" },
    },
  ];
  return passos;
}

/** O primeiro passo ainda por fazer entre os dados, ou `null` quando acabou. */
export function passoAtual(progresso: Record<IdPasso, Progresso>, ids: readonly IdPasso[] = IDS_PASSO): IdPasso | null {
  return ids.find((id) => progresso[id].estado === "pendente") ?? null;
}

/** Um passo só abre quando todos os anteriores estão resolvidos. */
export function passoAberto(id: IdPasso, progresso: Record<IdPasso, Progresso>, ids: readonly IdPasso[] = IDS_PASSO): boolean {
  const atual = passoAtual(progresso, ids);
  if (atual === null) return true;
  return ids.indexOf(id) <= ids.indexOf(atual);
}

/** Mesmo endereço, escrito de jeitos diferentes: "https://x.vercel.app/" → "https://x.vercel.app". */
export function normalizarSite(bruto: string): string {
  const limpo = bruto.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/[/?#].*$/, "");
  return limpo ? `https://${limpo}` : "";
}
