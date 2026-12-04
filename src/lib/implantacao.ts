/**
 * Primeiros passos: tudo o que a Invest Cartas faz, no nome dela, para o site
 * ir ao ar (/restrito/implantacao).
 *
 * A regra que desenha tudo: **ninguém além do cliente entra nas contas dele**.
 * Ele cria cada conta; o site é publicado por um botão que copia o código para
 * o GitHub dele e cria o banco pela própria Vercel; a Seabra entra só por
 * convite (GitHub, Google) e pelo login de admin do próprio site.
 *
 * Os passos até "Publicar" são feitos no endereço provisório; os seguintes,
 * no painel do site novo, que já tem banco. Cada passo tem uma conferência
 * (ver `src/lib/implantacao-dados.ts`) e o seguinte só abre depois dela.
 *
 * Arquivo puro: o navegador também o importa.
 */

export const IDS_PASSO = [
  "email",
  "dominio",
  "github",
  "publicar",
  "convite",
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
export const PASSOS_PROVISORIO: readonly IdPasso[] = ["email", "dominio", "github", "publicar"];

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
  /** E-mail da Seabra, convidado no Google Analytics e no Google Ads. */
  seabraEmail: string;
  /** Usuário da Seabra no GitHub, convidado no repositório. */
  seabraGithub: string;
  /** Repositório-modelo que o botão "Publicar" copia. */
  repositorioModelo: string;
  /** E-mail da empresa (passo 1). */
  empresa: string;
  /** Domínio registrado (passo 2). */
  dominio: string;
  /** Usuário do GitHub da empresa (passo 3). */
  github: string;
  /** Endereço do site novo na Vercel (passo 4). */
  site: string;
}

export const DNS_VERCEL = ["ns1.vercel-dns.com", "ns2.vercel-dns.com"] as const;

/** Link do botão "Publicar meu site": copia o código e cria o Supabase pela Vercel. */
export function linkPublicar(repositorio: string): string {
  const parametros = new URLSearchParams({
    "repository-url": repositorio,
    "project-name": "investcartas",
    "repository-name": "investcartas",
    stores: JSON.stringify([
      { type: "integration", integrationSlug: "supabase", productSlug: "supabase", protocol: "storage" },
    ]),
  });
  return `https://vercel.com/new/clone?${parametros.toString()}`;
}

export function montarPassos(contexto: Contexto): Passo[] {
  const conta = contexto.empresa || "o e-mail da empresa";
  const dominio = contexto.dominio || "o seu domínio";
  const github = contexto.github || "seu-usuario";

  const passos: Passo[] = [
    {
      id: "email",
      titulo: "E-mail da empresa",
      resumo: "Grátis · 2 minutos",
      instrucoes: [
        {
          texto:
            "Use o Gmail da empresa. Ele vai ser o dono de todas as contas do site; nenhuma senha sai da sua mão.",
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
      id: "dominio",
      titulo: "Domínio",
      resumo: "R$ 40 por ano · 10 minutos",
      instrucoes: [
        {
          texto:
            "Entre no Registro.br com a conta da empresa (ou crie uma, com o CPF ou o CNPJ). Pesquise o endereço que você quer para o site, como investcartas.com.br.",
          link: { rotulo: "Abrir o Registro.br", href: "https://registro.br" },
        },
        {
          texto:
            "Registre e pague direto ao Registro.br, por Pix, boleto ou cartão. Se a empresa já tem um domínio, não precisa comprar outro.",
        },
        { texto: "Digite o domínio abaixo, sem www, e confira. Se acabou de pagar, a confirmação pode levar alguns minutos." },
      ],
      campo: { rotulo: "Domínio", exemplo: "investcartas.com.br" },
    },
    {
      id: "github",
      titulo: "GitHub",
      resumo: "Grátis · 5 minutos",
      instrucoes: [
        {
          texto: `Crie a conta com ${conta}. Escolha um nome de usuário curto, como "investcartas". O GitHub manda um código para o e-mail; digite o código para confirmar.`,
          link: { rotulo: "Abrir o GitHub", href: "https://github.com/signup" },
        },
        {
          texto:
            "É no GitHub que fica o código do site. Essa conta também vai servir de entrada na Vercel e no Resend, sem criar senha nova.",
        },
        { texto: "Cole abaixo o nome de usuário que você escolheu." },
      ],
      campo: { rotulo: "Usuário do GitHub", exemplo: "investcartas" },
    },
    {
      id: "publicar",
      titulo: "Vercel e banco de dados",
      resumo: "Grátis · 15 minutos",
      instrucoes: [
        {
          texto:
            'Crie a conta na Vercel: escolha o plano "Hobby", digite o nome e clique em "Continue with GitHub". Se pedir celular, confirme com o código do SMS.',
          link: { rotulo: "Abrir a Vercel", href: "https://vercel.com/signup" },
        },
        {
          texto:
            'Com a conta criada, clique no botão abaixo. A Vercel copia o site para o seu GitHub: deixe o nome "investcartas" e clique em "Create".',
          link: { rotulo: "Publicar meu site", href: linkPublicar(contexto.repositorioModelo) },
        },
        {
          texto:
            'Na mesma tela, a Vercel pede para criar o banco de dados Supabase. Clique em "Add", escolha o plano "Free", região "São Paulo", aceite os termos e clique em "Create". Depois, "Deploy".',
        },
        {
          texto:
            'Espere a tela de parabéns (uns três minutos). Clique em "Continue to Dashboard" e copie o endereço que aparece em "Domains", terminado em .vercel.app.',
        },
        { texto: "Cole o endereço abaixo. A conferência prepara o banco do seu site." },
      ],
      campo: { rotulo: "Endereço do site na Vercel", exemplo: "investcartas.vercel.app" },
    },
    {
      id: "convite",
      titulo: "Convidar a Seabra no GitHub",
      resumo: "Grátis · 2 minutos",
      semConferencia: true,
      instrucoes: [
        {
          texto:
            'Abra a página de colaboradores do seu site no GitHub e clique em "Add people".',
          link: { rotulo: "Abrir os colaboradores", href: `https://github.com/${github}/investcartas/settings/access` },
        },
        {
          texto:
            'Cole o usuário abaixo, escolha a Seabra na lista e clique em "Add to repository". É por aqui que chegam as melhorias que você pedir nos chamados.',
          copiar: [contexto.seabraGithub],
        },
      ],
    },
    {
      id: "apontar",
      titulo: "Ligar o domínio ao site",
      resumo: "Grátis · 10 minutos",
      instrucoes: [
        {
          texto: `Na Vercel, abra o projeto "investcartas", vá em "Settings" e depois em "Domains". Clique em "Add Domain", digite ${dominio} e confirme. Se perguntar sobre o www, aceite a sugestão.`,
          link: { rotulo: "Abrir a Vercel", href: "https://vercel.com/dashboard" },
        },
        {
          texto: `Entre no Registro.br, clique em ${dominio} e depois em "Alterar servidores DNS". Apague o que estiver nos dois primeiros campos, cole os dois endereços abaixo, um em cada campo, e salve.`,
          link: { rotulo: "Abrir o Registro.br", href: "https://registro.br/painel/" },
          copiar: [...DNS_VERCEL],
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
          texto: `Na escolha da plataforma, clique em "Web", digite ${dominio} e dê o nome "Site". Vai aparecer o "ID da métrica", que começa com G-.`,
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
