/**
 * Tipos e regras da central de chamados.
 *
 * Ficheiro puro de propósito — sem `server-only`, sem acesso a dados — para
 * poder ser importado tanto pelas server actions como pelos componentes de
 * interface. As transições de estado vivem aqui, num sítio só, e são validadas
 * no servidor: um botão escondido na UI não é segurança nenhuma.
 */

export const ESTADOS = [
  "Aberto",
  "Em desenvolvimento",
  "Aguardando validacao",
  "Validado",
  "Recusado",
] as const;

export type Estado = (typeof ESTADOS)[number];

/** O estado sem acento é o que está na base; o rótulo é o que se lê no tela. */
export const ROTULO_ESTADO: Record<Estado, string> = {
  Aberto: "Aberto",
  "Em desenvolvimento": "Em desenvolvimento",
  "Aguardando validacao": "Aguardando validação",
  Validado: "Validado",
  Recusado: "Recusado",
};

/** Cor de cada estado. Classes literais — o Tailwind não vê strings montadas. */
export const CLASSE_ESTADO: Record<Estado, string> = {
  Aberto: "bg-fundo-3 text-texto",
  "Em desenvolvimento": "bg-ouro text-fundo",
  "Aguardando validacao": "bg-aviso-vela text-aviso",
  Validado: "bg-sucesso-vela text-sucesso",
  Recusado: "bg-fundo-2 text-texto-suave",
};

export const TIPOS = ["estetica", "funcionalidade", "correcao"] as const;
export type Tipo = (typeof TIPOS)[number];

export const ROTULO_TIPO: Record<Tipo, string> = {
  estetica: "Estética",
  funcionalidade: "Funcionalidade",
  correcao: "Correção",
};

export const PRIORIDADES = ["baixa", "media", "alta"] as const;
export type Prioridade = (typeof PRIORIDADES)[number];

export const ROTULO_PRIORIDADE: Record<Prioridade, string> = {
  baixa: "Baixa",
  media: "Média",
  alta: "Alta",
};

/** Só a "alta" ganha destaque de cor — é a única que pede reação imediata. */
export const CLASSE_PRIORIDADE: Record<Prioridade, string> = {
  baixa: "text-texto-suave",
  media: "text-texto-suave",
  alta: "text-ouro",
};

export type Papel = "cliente" | "admin";

export interface Chamado {
  id: string;
  tipo: Tipo;
  titulo: string;
  descricao: string;
  pagina: string | null;
  prioridade: Prioridade;
  status: Estado;
  imagens: string[];
  criado_por: string;
  validado_por: string | null;
  validado_em: string | null;
  criado_em: string;
  atualizado_em: string;
}

export interface Comentario {
  id: string;
  id_chamado: string;
  kind: "comentario" | "transicao";
  autor: string;
  corpo: string | null;
  status_de: Estado | null;
  status_para: Estado | null;
  criado_em: string;
}

export interface Transicao {
  para: Estado;
  rotulo: string;
  /** Quem pode fazer esta transição. */
  papel: Papel | "ambos";
  /** Obriga a escrever por quê — o motivo fica no histórico. */
  pedeMotivo?: boolean;
}

/**
 * Quem pode mover o quê.
 *
 * A divisão não é burocracia: quem pede é quem diz se ficou bom. Se a Seabra
 * pudesse validar os próprios chamados, o estado "Validado" deixava de
 * significar "a Invest Cartas viu e aprovou" e passava a significar "alguém marcou
 * como feito" — que é uma informação muito menos útil.
 */
export const TRANSICOES: Record<Estado, Transicao[]> = {
  Aberto: [
    { para: "Em desenvolvimento", rotulo: "Começar", papel: "admin" },
    { para: "Recusado", rotulo: "Recusar", papel: "admin", pedeMotivo: true },
  ],
  "Em desenvolvimento": [
    { para: "Aguardando validacao", rotulo: "Pronto para ver", papel: "admin" },
    { para: "Aberto", rotulo: "Voltar à lista", papel: "admin" },
  ],
  "Aguardando validacao": [
    { para: "Validado", rotulo: "Está como queria", papel: "cliente" },
    { para: "Em desenvolvimento", rotulo: "Ainda não está", papel: "cliente", pedeMotivo: true },
  ],
  Validado: [{ para: "Aberto", rotulo: "Reabrir", papel: "ambos" }],
  Recusado: [{ para: "Aberto", rotulo: "Reabrir", papel: "ambos" }],
};

export function transicoesPara(estado: Estado, papel: Papel): Transicao[] {
  return TRANSICOES[estado].filter((t) => t.papel === "ambos" || t.papel === papel);
}

/** Estados que ainda pedem ação de alguém — alimentam o contador do topo. */
export const ESTADOS_ABERTOS: Estado[] = ["Aberto", "Em desenvolvimento", "Aguardando validacao"];

export function ehEstado(valor: string): valor is Estado {
  return (ESTADOS as readonly string[]).includes(valor);
}

export function formatarData(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}
