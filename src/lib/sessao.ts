import "server-only";

import { createHash, createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { Papel } from "./chamados";

/**
 * Acesso à área restrita.
 *
 * Duas contas, com papéis diferentes, porque o fluxo de um chamado tem dois
 * lados: quem pede e quem faz.
 *
 * - **cliente** (a Invest Cartas) abre chamados, comenta e valida o que foi entregue
 * - **admin** (a Seabra) move para desenvolvimento e devolve para validação
 *
 * O cookie é **assinado com HMAC**. Sem assinatura bastaria abrir as ferramentas
 * de programador e escrever `sessao=admin` para entrar — o cookie diria a quem é
 * que o servidor devia acreditar, sem qualquer prova.
 *
 * As senhas vêm de variáveis de ambiente, com valores por omissão para
 * o protótipo. Mudar a senha em produção é definir a variável na Vercel;
 * não implica tocar no código nem publicar de novo.
 */

const COOKIE = "investcartas-sessao";
const DURACAO_SEGUNDOS = 60 * 60 * 24 * 30; // 30 dias

export interface Sessao {
  utilizador: string;
  nome: string;
  papel: Papel;
}

interface Conta extends Sessao {
  /** Senha em texto (variável de ambiente) ou `scrypt:sal:hash`. */
  senha: string;
}

/**
 * Senha de admin embutida, guardada só como hash: o site do cliente sai do
 * botão "Publicar" sem nenhuma variável, e mesmo assim a Seabra entra.
 * Trocar por INVEST_ADMIN_SENHA quando quiser.
 */
const ADMIN_SENHA_HASH = "scrypt:b438d63298ba2829c273b2b73202a146:3ca8ca84310023c6efcc97fe6789d5373d8cf20326aa0feb1f16a638e36559e4";

function contas(): Conta[] {
  return [
    {
      utilizador: process.env.INVEST_CLIENTE_USUARIO ?? "invest.cartas@gmail.com",
      senha: process.env.INVEST_CLIENTE_SENHA ?? "123456",
      nome: process.env.INVEST_CLIENTE_NOME ?? "Invest Cartas",
      papel: "cliente",
    },
    {
      utilizador: process.env.INVEST_ADMIN_USUARIO ?? "seabra",
      senha: process.env.INVEST_ADMIN_SENHA ?? ADMIN_SENHA_HASH,
      nome: process.env.INVEST_ADMIN_NOME ?? "Seabra",
      papel: "admin",
    },
  ];
}

function segredo(): string {
  if (process.env.INVEST_SESSAO_SEGREDO) return process.env.INVEST_SESSAO_SEGREDO;
  // No site publicado pelo botão não há variável própria: deriva da chave do banco, que só o servidor tem.
  const chaveBanco = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;
  if (chaveBanco) return createHash("sha256").update(`sessao:${chaveBanco}`).digest("hex");
  return "investcartas-prototipo-segredo-por-definir";
}

function senhaConfere(digitada: string, guardada: string): boolean {
  if (!guardada.startsWith("scrypt:")) return iguais(digitada, guardada);
  const [, sal, hash] = guardada.split(":");
  return iguais(scryptSync(digitada, sal, 32).toString("hex"), hash);
}

function assinar(valor: string): string {
  return createHmac("sha256", segredo()).update(valor).digest("hex");
}

/**
 * Assinatura para usos que não são a sessão — por exemplo a ligação de
 * acompanhamento nos emails. O `escopo` entra na assinatura para que um valor
 * assinado para um fim nunca sirva para outro (um token de acompanhamento não
 * pode ser passado por cookie de sessão).
 */
export function assinarParaEscopo(escopo: string, valor: string): string {
  return assinar(`${escopo}:${valor}`);
}

/** Compara em tempo constante, para não deixar o tempo de resposta revelar nada. */
export function iguais(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/** Devolve a sessão se as credenciais baterem certo; `null` caso contrário. */
export function validarCredenciais(utilizador: string, senha: string): Sessao | null {
  const alvo = utilizador.trim().toLowerCase();

  for (const conta of contas()) {
    if (
      iguais(alvo, conta.utilizador.toLowerCase()) &&
      senhaConfere(senha, conta.senha)
    ) {
      return { utilizador: conta.utilizador, nome: conta.nome, papel: conta.papel };
    }
  }

  return null;
}

export async function iniciarSessao(sessao: Sessao): Promise<void> {
  const corpo = Buffer.from(JSON.stringify(sessao)).toString("base64url");
  const valor = `${corpo}.${assinar(corpo)}`;

  const armazem = await cookies();
  armazem.set(COOKIE, valor, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DURACAO_SEGUNDOS,
  });
}

export async function terminarSessao(): Promise<void> {
  const armazem = await cookies();
  armazem.delete(COOKIE);
}

/** Sessão atual, ou `null` se não houver ou a assinatura não conferir. */
export async function sessaoAtual(): Promise<Sessao | null> {
  const armazem = await cookies();
  const bruto = armazem.get(COOKIE)?.value;
  if (!bruto) return null;

  const [corpo, assinatura] = bruto.split(".");
  if (!corpo || !assinatura || !iguais(assinatura, assinar(corpo))) return null;

  try {
    return JSON.parse(Buffer.from(corpo, "base64url").toString()) as Sessao;
  } catch {
    return null;
  }
}

/**
 * Sessão obrigatória para uma server action — lança se não houver.
 *
 * Qualquer papel serve: esconder um botão na UI não é autorização, é quem
 * chama isto que decide se a ação pode continuar. Partilhado por todas as
 * áreas de `/restrito` (chamados e backoffice do catálogo).
 */
export async function exigirSessao(): Promise<Sessao> {
  const sessao = await sessaoAtual();
  if (!sessao) throw new Error("Sessão terminada. Volte a entrar.");
  return sessao;
}
