import { valorDaParcela, type Carta, type TipoCarta } from "../lib/cartas";

/**
 * Cartas de exemplo, só para a vitrine ter o que mostrar enquanto o Supabase
 * não está ligado. Copiadas da página de parceiro em 04/12/2026: não são o
 * estoque real. Depois de ligar a base, a vitrine lê só a tabela `cartas`.
 *
 * Colunas: código, tipo, administradora, crédito, entrada, parcelas, saldo devedor (reais).
 */
const LINHAS: [string, TipoCarta, string, number, number, string, number][] = [
  ["IMO1202728", "imovel", "Embracon", 1405000, 421500, "1-7: R$ 21.210 +1", 1511190],
  ["IMO1118431", "imovel", "Embracon", 1060000, 318000, "1-12: R$ 30.000 +1", 1307115],
  ["AUT1130118", "auto", "Caixa", 975000, 292500, "1-9: R$ 31.700 +2", 1226030],
  ["AUT1130116", "auto", "Caixa", 840000, 252000, "1-3: R$ 24.710 +1", 835800],
  ["AUT1202379", "auto", "Caixa", 840000, 252000, "1-9: R$ 24.700 +2", 1058100],
  ["AUT1130115", "auto", "Caixa", 760000, 228000, "1-3: R$ 21.920 +1", 740940],
  ["AUT1202378", "auto", "Caixa", 760000, 228000, "1-9: R$ 23.400 +2", 951540],
  ["AUT1130216", "auto", "Caixa", 750000, 225000, "1-25: R$ 31.207 +2", 907707],
  ["IMO1113674", "imovel", "Embracon", 705000, 211500, "1-12: R$ 16.500 +2", 902600],
  ["IMO1119237", "imovel", "Embracon", 698400, 209520, "97x R$ 9.863", 956711],
  ["IMO1127879", "imovel", "Santander", 686520, 205956, "73x R$ 10.821", 789933],
  ["AUT1130113", "auto", "Caixa", 670000, 201000, "1-9: R$ 20.700 +2", 841220],
  ["IMO1127779", "imovel", "Santander", 637620, 191286, "73x R$ 10.714", 782122],
  ["IMO1202737", "imovel", "Remaza", 621134, 186340.2, "28x R$ 25.108,99", 703051.72],
  ["AUT1124692", "auto", "Caixa", 617000, 185100, "34x R$ 23.215", 789310],
  ["IMO1130246", "imovel", "Itaú", 611263.09, 183378.92, "54x R$ 12.972,66", 700523.64],
  ["AUT1130112", "auto", "Caixa", 582000, 174600, "1-3: R$ 16.860 +1", 568900],
  ["AUT1202377", "auto", "Caixa", 582000, 174600, "1-9: R$ 15.500 +2", 708400],
  ["AUT1125088", "auto", "Caixa", 514000, 154200, "34x R$ 19.392", 659328],
  ["AUT1130316", "auto", "Caixa", 503000, 150900, "29x R$ 20.863", 605027],
];

export const CARTAS_EXEMPLO: Carta[] = LINHAS.map(
  ([codigo, tipo, administradora, credito, entrada, parcelas, saldo], indice) => ({
    codigo,
    tipo,
    administradora,
    credito: Math.round(credito * 100),
    entrada: Math.round(entrada * 100),
    parcelas,
    parcela_valor: valorDaParcela(parcelas),
    saldo_devedor: Math.round(saldo * 100),
    status: "disponivel",
    destaque: indice % 4 === 1,
  }),
);
