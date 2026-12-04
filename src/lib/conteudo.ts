/**
 * Regras do conteúdo editável. Arquivo puro: usado pelo servidor (validar o
 * que chega do editor) e pelo editor (desenhar os campos).
 *
 * O editor não tem lista de campos escrita à mão: percorre a forma de
 * `CONTEUDO_PADRAO`. Texto vira campo, lista de textos vira uma linha por
 * item, lista de blocos vira cartões que se acrescentam e apagam.
 */

import { CONTEUDO_PADRAO, type Conteudo, type Secao } from "../content/site";

export type Valor = string | Valor[] | { [chave: string]: Valor };

export const SECOES = Object.keys(CONTEUDO_PADRAO) as Secao[];

export function ehSecao(valor: string): valor is Secao {
  return (SECOES as string[]).includes(valor);
}

export const ROTULO_SECAO: Record<Secao, string> = {
  empresa: "Empresa e contatos",
  hero: "Abertura",
  numeros: "Números",
  objetivos: "Objetivos",
  vantagens: "Vantagens",
  vitrine: "Vitrine de cartas",
  administradoras: "Administradoras",
  quemSomos: "Quem somos",
  depoimentos: "Depoimentos",
  contato: "Contato",
  rodape: "Rodapé",
};

/** Nome que cada campo tem na tela. O que faltar aqui aparece com a própria chave. */
export const ROTULO_CAMPO: Record<string, string> = {
  nome: "Nome",
  razaoSocial: "Razão social",
  assinatura: "Assinatura",
  pessoas: "Pessoas",
  cargo: "Cargo",
  telefone: "WhatsApp (só números, com 55 e DDD)",
  telefoneLegivel: "Telefone como aparece",
  email: "E-mail",
  cidade: "Cidade",
  atendimento: "Horário de atendimento",
  cnpj: "CNPJ",
  instagram: "Instagram (link)",
  eyebrow: "Chamada",
  titulo: "Título",
  tituloA: "Título, primeira parte",
  tituloB: "Título, parte em dourado",
  texto: "Texto",
  botao: "Botão",
  botaoCartas: "Botão das cartas",
  botaoWhatsApp: "Botão do WhatsApp",
  selos: "Selos",
  foto: "Foto principal",
  itens: "Itens",
  valor: "Número",
  rotulo: "Legenda",
  verTodas: "Botão ver todas",
  vazio: "Sem resultado",
  limpar: "Botão limpar",
  interesse: "Botão da carta",
  exemplo: "Chamada das cartas de exemplo",
  nomes: "Nomes",
  pontos: "Pontos",
  autor: "Autor",
  objetivo: "Campo objetivo",
  objetivos: "Opções de objetivo",
  mensagem: "Campo mensagem",
  enviar: "Botão enviar",
  enviando: "Botão enquanto envia",
  enviado: "Mensagem de recebido",
  consentimento: "Aviso de privacidade",
  whatsapp: "Botão do WhatsApp",
  ligar: "Botão ligar",
  navegacao: "Título da navegação",
  contato: "Título do contato",
  privacidade: "Link da privacidade",
  direitos: "Direitos",
  aviso: "Aviso legal",
};

/** Campos que são imagem (caminho `secao.campo`). */
export const CAMPOS_IMAGEM = new Set(["hero.foto"]);

/** Campos que o editor não mostra: ligam o texto ao código (ícone, filtro). */
export const CAMPOS_OCULTOS = new Set(["objetivos.itens.tipo", "empresa.nome"]);

/** Listas que não ganham nem perdem itens: cada item tem ícone e filtro próprios. */
export const LISTAS_FIXAS = new Set(["objetivos.itens"]);

const MAX_TEXTO = 2000;
const MAX_ITENS = 60;

/**
 * Encaixa o que foi salvo na forma do texto de origem.
 *
 * É a única porta por onde entra conteúdo gravado: o que não bate com a forma
 * é descartado e vale o original. Assim um campo novo no código aparece com o
 * texto de origem, e nada que venha do editor consegue mudar a estrutura.
 */
export function combinar<T extends Valor>(padrao: T, salvo: unknown): T {
  if (typeof padrao === "string") {
    return (typeof salvo === "string" ? salvo.slice(0, MAX_TEXTO) : padrao) as T;
  }

  if (Array.isArray(padrao)) {
    if (!Array.isArray(salvo)) return padrao;
    const modelo = padrao[0];
    if (modelo === undefined) return padrao;
    return salvo.slice(0, MAX_ITENS).map((item) => combinar(emBranco(modelo), item)) as T;
  }

  const origem = salvo && typeof salvo === "object" && !Array.isArray(salvo) ? (salvo as Record<string, unknown>) : {};
  const saida: Record<string, Valor> = {};
  for (const [chave, valor] of Object.entries(padrao)) {
    saida[chave] = combinar(valor, origem[chave]);
  }
  return saida as T;
}

/** Cópia vazia de um valor, com a mesma forma: o item novo de uma lista. */
export function emBranco<T extends Valor>(modelo: T): T {
  if (typeof modelo === "string") return "" as T;
  if (Array.isArray(modelo)) return [] as unknown as T;
  const saida: Record<string, Valor> = {};
  for (const [chave, valor] of Object.entries(modelo)) saida[chave] = emBranco(valor);
  return saida as T;
}

/** Monta o conteúdo do site: o original, com o que foi salvo por cima, seção a seção. */
export function montarConteudo(salvos: Partial<Record<Secao, unknown>>): Conteudo {
  const saida = {} as Record<Secao, Valor>;
  for (const secao of SECOES) {
    saida[secao] = secao in salvos ? combinar(CONTEUDO_PADRAO[secao] as Valor, salvos[secao]) : CONTEUDO_PADRAO[secao];
  }
  return saida as unknown as Conteudo;
}
