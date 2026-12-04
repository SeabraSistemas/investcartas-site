/**
 * Tipos e regras das cartas. Arquivo puro (sem acesso a dados), importado
 * tanto pelo servidor como pela interface.
 *
 * Dinheiro sempre em centavos inteiros; formatar só na apresentação.
 */

export const TIPOS_CARTA = ["imovel", "auto", "moto", "pesado"] as const;
export type TipoCarta = (typeof TIPOS_CARTA)[number];

export const ROTULO_TIPO_CARTA: Record<TipoCarta, string> = {
  imovel: "Imóvel",
  auto: "Auto",
  moto: "Moto",
  pesado: "Pesados",
};

export const STATUS_CARTA = ["disponivel", "reservada", "vendida"] as const;
export type StatusCarta = (typeof STATUS_CARTA)[number];

export const ROTULO_STATUS_CARTA: Record<StatusCarta, string> = {
  disponivel: "Disponível",
  reservada: "Reservada",
  vendida: "Vendida",
};

export interface Carta {
  codigo: string;
  tipo: TipoCarta;
  administradora: string;
  /** Centavos. */
  credito: number;
  entrada: number;
  /** Como a administradora descreve: "97x R$ 9.863" ou "1-7: R$ 21.210 +1". */
  parcelas: string;
  /** Valor da parcela em centavos, para o filtro "parcela até". */
  parcela_valor: number | null;
  saldo_devedor: number | null;
  status: StatusCarta;
  destaque: boolean;
}

export function ehTipoCarta(valor: string): valor is TipoCarta {
  return (TIPOS_CARTA as readonly string[]).includes(valor);
}

export function ehStatusCarta(valor: string): valor is StatusCarta {
  return (STATUS_CARTA as readonly string[]).includes(valor);
}

/** 140500000 → "R$ 1.405.000"; 18634020 → "R$ 186.340,20". */
export function formatarReais(centavos: number): string {
  const casas = centavos % 100 === 0 ? 0 : 2;
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  }).format(centavos / 100);
}

/** "1.405.000", "186.340,20" ou "R$ 9.863" → centavos. Vazio ou inválido → null. */
export function lerReais(texto: string): number | null {
  const limpo = texto.replace(/[^\d,.-]/g, "");
  if (!limpo) return null;
  // No Brasil o ponto separa milhares e a vírgula, os centavos.
  const numero = Number(limpo.replace(/\./g, "").replace(",", "."));
  if (!Number.isFinite(numero) || numero < 0) return null;
  return Math.round(numero * 100);
}

export function percentualEntrada(carta: Pick<Carta, "credito" | "entrada">): number {
  if (!carta.credito) return 0;
  return Math.round((carta.entrada / carta.credito) * 100);
}

export function resumoCarta(carta: Carta): string {
  return `${ROTULO_TIPO_CARTA[carta.tipo]} ${carta.administradora}, crédito ${formatarReais(carta.credito)}`;
}

// -- Filtros (vivem na URL: compartilháveis e filtrados no servidor) ----------

export const ORDENS = ["maior-credito", "menor-credito", "menor-entrada", "menor-parcela"] as const;
export type Ordem = (typeof ORDENS)[number];

export const ROTULO_ORDEM: Record<Ordem, string> = {
  "maior-credito": "Maior crédito",
  "menor-credito": "Menor crédito",
  "menor-entrada": "Menor entrada",
  "menor-parcela": "Menor parcela",
};

export interface Filtros {
  q: string;
  tipo: TipoCarta | "";
  adm: string;
  creditoMin: number | null;
  creditoMax: number | null;
  entradaMax: number | null;
  parcelaMax: number | null;
  ordem: Ordem;
}

type Parametros = Record<string, string | string[] | undefined>;

function um(valor: string | string[] | undefined): string {
  return (Array.isArray(valor) ? valor[0] : valor)?.trim() ?? "";
}

export function lerFiltros(parametros: Parametros): Filtros {
  const tipo = um(parametros.tipo);
  const ordem = um(parametros.ordem);
  return {
    q: um(parametros.q).slice(0, 60),
    tipo: ehTipoCarta(tipo) ? tipo : "",
    adm: um(parametros.adm).slice(0, 60),
    creditoMin: lerReais(um(parametros.credito_min)),
    creditoMax: lerReais(um(parametros.credito_max)),
    entradaMax: lerReais(um(parametros.entrada_max)),
    parcelaMax: lerReais(um(parametros.parcela_max)),
    ordem: (ORDENS as readonly string[]).includes(ordem) ? (ordem as Ordem) : "maior-credito",
  };
}

export function temFiltro(f: Filtros): boolean {
  return Boolean(f.q || f.tipo || f.adm || f.creditoMin || f.creditoMax || f.entradaMax || f.parcelaMax);
}

export function filtrarCartas(cartas: Carta[], f: Filtros): Carta[] {
  const q = f.q.toLowerCase();

  const filtradas = cartas.filter((c) => {
    if (f.tipo && c.tipo !== f.tipo) return false;
    if (f.adm && c.administradora !== f.adm) return false;
    if (f.creditoMin !== null && c.credito < f.creditoMin) return false;
    if (f.creditoMax !== null && c.credito > f.creditoMax) return false;
    if (f.entradaMax !== null && c.entrada > f.entradaMax) return false;
    if (f.parcelaMax !== null && (c.parcela_valor === null || c.parcela_valor > f.parcelaMax)) return false;
    if (q && !c.codigo.toLowerCase().includes(q) && !c.administradora.toLowerCase().includes(q)) return false;
    return true;
  });

  const infinito = Number.MAX_SAFE_INTEGER;
  const comparar: Record<Ordem, (a: Carta, b: Carta) => number> = {
    "maior-credito": (a, b) => b.credito - a.credito,
    "menor-credito": (a, b) => a.credito - b.credito,
    "menor-entrada": (a, b) => a.entrada - b.entrada,
    "menor-parcela": (a, b) => (a.parcela_valor ?? infinito) - (b.parcela_valor ?? infinito),
  };

  return filtradas.sort(comparar[f.ordem]);
}

export function administradorasDe(cartas: Carta[]): string[] {
  return [...new Set(cartas.map((c) => c.administradora))].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

/**
 * Importação em bloco: uma carta por linha, colunas separadas por `;` ou tab,
 * na ordem código; tipo; administradora; crédito; entrada; parcelas; saldo devedor.
 * Devolve as cartas lidas e as linhas recusadas, com o motivo.
 */
export function lerPlanilha(texto: string): { cartas: Carta[]; erros: string[] } {
  const cartas: Carta[] = [];
  const erros: string[] = [];

  texto.split(/\r?\n/).forEach((linha, indice) => {
    if (!linha.trim()) return;
    const colunas = linha.split(/;|\t/).map((c) => c.trim());
    const [codigo, tipoBruto, administradora, credito, entrada, parcelas = "", saldo = ""] = colunas;

    // Cabeçalho da planilha.
    if (indice === 0 && /c[oó]digo/i.test(codigo ?? "")) return;

    const tipo = normalizarTipo(tipoBruto ?? "");
    const creditoCentavos = lerReais(credito ?? "");
    const entradaCentavos = lerReais(entrada ?? "");

    if (!codigo || !tipo || !administradora || creditoCentavos === null || entradaCentavos === null) {
      erros.push(`Linha ${indice + 1}: faltam código, tipo, administradora, crédito ou entrada.`);
      return;
    }

    cartas.push({
      codigo: codigo.toUpperCase(),
      tipo,
      administradora,
      credito: creditoCentavos,
      entrada: entradaCentavos,
      parcelas,
      parcela_valor: valorDaParcela(parcelas),
      saldo_devedor: lerReais(saldo),
      status: "disponivel",
      destaque: false,
    });
  });

  return { cartas, erros };
}

function normalizarTipo(texto: string): TipoCarta | null {
  const t = texto.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  if (t.startsWith("imo")) return "imovel";
  if (t.startsWith("aut") || t.startsWith("car") || t.startsWith("vei")) return "auto";
  if (t.startsWith("mot")) return "moto";
  if (t.startsWith("pes") || t.startsWith("cam")) return "pesado";
  return null;
}

/** Tira o valor em reais de "97x R$ 9.863" ou "1-7: R$ 21.210 +1". */
export function valorDaParcela(parcelas: string): number | null {
  const achado = parcelas.match(/R\$\s*([\d.]+(?:,\d{1,2})?)/);
  return achado ? lerReais(achado[1]) : null;
}
