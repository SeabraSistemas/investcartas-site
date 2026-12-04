/**
 * Todo o texto do site público.
 *
 * `CONTEUDO_PADRAO` é o texto de origem. O que a Invest Cartas mudar em
 * /restrito/conteudo fica gravado por cima (ver `src/lib/conteudo-dados.ts`),
 * e os componentes recebem sempre o resultado de `conteudoDoSite()`, nunca
 * esta constante diretamente.
 *
 * A forma deste objeto é o que desenha o editor: campo novo aqui aparece lá.
 */

export const CONTEUDO_PADRAO = {
  empresa: {
    nome: "Invest Cartas",
    razaoSocial: "",
    assinatura: "Soluções em Crédito",
    pessoas: "Rafael Valadão | Blanca Felete",
    cargo: "Planejador Financeiro",
    telefone: "5548988492169",
    telefoneLegivel: "(48) 98849-2169",
    email: "invest.cartas@gmail.com",
    cidade: "Florianópolis",
    atendimento: "24 horas",
    cnpj: "",
    instagram: "",
  },
  hero: {
    eyebrow: "Bem-vindo ao seu parceiro de negócios",
    tituloA: "Soluções inteligentes em",
    tituloB: "Cartas de Crédito",
    texto:
      "Existe uma jornada de aquisição de bens mais leve e estratégica a seguir. Planos que aproximam você das suas conquistas.",
    botaoCartas: "Ver cartas disponíveis",
    botaoWhatsApp: "WhatsApp",
    selos: ["100% seguro", "Cotas verificadas", "Atendimento direto"],
    foto: "/marca/rafael-blanca.jpg",
  },
  numeros: {
    itens: [
      { valor: "500+", rotulo: "Cartas vendidas" },
      { valor: "40+", rotulo: "Administradoras" },
      { valor: "12", rotulo: "Anos de mercado" },
      { valor: "R$ 30M+", rotulo: "Em negócios" },
    ],
  },
  objetivos: {
    eyebrow: "O que você quer conquistar?",
    titulo: "Cartas contempladas para cada objetivo",
    itens: [
      { tipo: "imovel", titulo: "Imóveis", texto: "Casa, apartamento, terreno, construção ou reforma." },
      { tipo: "auto", titulo: "Carros", texto: "Novo ou seminovo, com parcelas que cabem no bolso." },
      { tipo: "moto", titulo: "Motos", texto: "Da urbana à alta cilindrada, contemplada e pronta." },
      { tipo: "pesado", titulo: "Pesados", texto: "Caminhões e máquinas para fazer o negócio crescer." },
    ],
    botao: "Ver cartas",
  },
  vantagens: {
    eyebrow: "Por que comprar aqui?",
    titulo: "Vantagens de quem trabalha só com contempladas",
    itens: [
      {
        titulo: "Assessoria integral",
        texto: "Da melhor escolha de cota ao faturamento, até as chaves na mão.",
      },
      {
        titulo: "Segurança garantida",
        texto: "Todo o processo validado e contratual com todos os integrantes.",
      },
      {
        titulo: "Melhores condições",
        texto: "Taxas abaixo do mercado, prazos estratégicos, entrada fixa e sem juros compostos.",
      },
      {
        titulo: "Consultoria e mentoria",
        texto:
          "Todo o know-how de mercado imobiliário, produto financeiro e setor automotivo agregado em soluções 360°.",
      },
    ],
  },
  vitrine: {
    eyebrow: "Cartas disponíveis",
    titulo: "Cartas prontas para você",
    verTodas: "Ver todas as cartas",
    vazio: "Nenhuma carta com esses filtros.",
    limpar: "Limpar busca",
    interesse: "Tenho interesse",
    exemplo: "Cartas de exemplo",
  },
  administradoras: {
    eyebrow: "Administradoras parceiras",
    titulo: "Mais de 40 administradoras reguladas",
    texto: "As maiores e mais confiáveis do Brasil, todas fiscalizadas pelo Banco Central.",
    nomes: [
      "Embracon", "Caixa", "Santander", "Itaú", "Bradesco", "Banco do Brasil", "Porto Seguro", "Rodobens",
      "Ademicon", "Servopa", "Sicredi", "Sicoob", "Canopus", "Magalu", "Yamaha", "Volkswagen", "Toyota", "Remaza",
    ],
  },
  quemSomos: {
    eyebrow: "Quem somos",
    titulo: "Especialistas em resultados",
    texto:
      "Consultoria especializada em aquisição de bens de forma estratégica e eficiente. Consórcio estruturado e cartas contempladas de forma flexível: imóveis, veículos, aporte e investimento.",
    pontos: ["Atendimento premiado", "Clientes que indicam", "Cotas verificadas", "Documentação em dia"],
    botao: "Falar com Rafael",
  },
  depoimentos: {
    eyebrow: "Depoimentos",
    titulo: "Quem comprou, recomenda",
    itens: [{ texto: "Excelente atendimento! Consegui minha carta com ótimas condições.", autor: "André Costa" }],
  },
  contato: {
    eyebrow: "Contato",
    titulo: "Fale agora e garanta a carta certa",
    nome: "Nome",
    telefone: "WhatsApp",
    objetivo: "O que você procura",
    objetivos: ["Imóvel", "Carro", "Moto", "Pesados", "Investimento"],
    mensagem: "Mensagem (opcional)",
    enviar: "Receber proposta",
    enviando: "Enviando…",
    enviado: "Recebido. Entraremos em contato em instantes.",
    consentimento: "Ao enviar, você concorda com a Política de Privacidade.",
    whatsapp: "Falar no WhatsApp",
    ligar: "Ligar agora",
  },
  rodape: {
    navegacao: "Navegação",
    contato: "Contato",
    privacidade: "Política de Privacidade",
    direitos: "Todos os direitos reservados.",
    aviso:
      "As cartas anunciadas estão sujeitas a disponibilidade e à aprovação cadastral da administradora. Valores podem ser atualizados sem aviso prévio.",
  },
};

export type Conteudo = typeof CONTEUDO_PADRAO;
export type Secao = keyof Conteudo;

export const MENU = [
  { href: "/cartas", rotulo: "Cartas" },
  { href: "/#vantagens", rotulo: "Vantagens" },
  { href: "/#quem-somos", rotulo: "Quem somos" },
  { href: "/#contato", rotulo: "Contato" },
] as const;

export const WHATSAPP = {
  geral: (empresa: string) => `Olá! Vim pelo site da ${empresa} e quero saber mais sobre as cartas contempladas.`,
  carta: (empresa: string, codigo: string, resumo: string) =>
    `Olá! Tenho interesse na carta ${codigo} (${resumo}) que vi no site da ${empresa}.`,
} as const;

export function linkWhatsApp(telefone: string, mensagem: string): string {
  return `https://wa.me/${telefone.replace(/\D/g, "")}?text=${encodeURIComponent(mensagem)}`;
}
