import "server-only";

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { configuracao } from "@/lib/configuracao";
import {
  SUFIXO_DNS_CLOUDFLARE,
  IDS_PASSO,
  PROGRESSO_VAZIO,
  normalizarSite,
  type Contexto,
  type EstadoPasso,
  type IdPasso,
  type Progresso,
} from "@/lib/implantacao";
import { supabase, supabaseConfigurado } from "@/lib/supabase";

/**
 * Progresso dos primeiros passos e as conferências de cada um.
 *
 * Com banco: tabela `implantacao` (migração 0004). Sem Supabase e fora de
 * produção: `.local/implantacao.json`. No endereço provisório (produção sem
 * banco) nada é gravado aqui: o progresso fica no navegador.
 */

const ARQUIVO_LOCAL = path.join(process.cwd(), ".local", "implantacao.json");

/** Identifica este site para a conferência remota (`/api/preparar`). */
export const ASSINATURA_SITE = "investcartas";

interface Linha {
  estado: EstadoPasso;
  valor: string;
  detalhe: string;
  segredo: string | null;
  liberado: boolean;
}

type Linhas = Partial<Record<IdPasso, Linha>>;

const LINHA_VAZIA: Linha = { estado: "pendente", valor: "", detalhe: "", segredo: null, liberado: false };

function modoLocal(): boolean {
  return !supabaseConfigurado() && process.env.NODE_ENV !== "production";
}

/** `true` quando há onde gravar o progresso. */
export function implantacaoGravavel(): boolean {
  return supabaseConfigurado() || modoLocal();
}

/** O que os textos dos passos precisam saber, além do progresso. */
export async function contextoFixo(): Promise<Pick<Contexto, "seabraEmail" | "seabraGithub" | "repositorioModelo">> {
  const ajustes = await configuracao();
  return {
    seabraEmail: ajustes.seabra_email,
    seabraGithub: ajustes.seabra_github || "SeabraSistemas",
    repositorioModelo: process.env.SITE_MODELO_REPO ?? "https://github.com/SeabraSistemas/investcartas-site",
  };
}

async function lerLinhas(): Promise<Linhas> {
  if (modoLocal()) {
    try {
      return JSON.parse(await readFile(ARQUIVO_LOCAL, "utf8")) as Linhas;
    } catch {
      return {};
    }
  }
  if (!supabaseConfigurado()) return {};

  const { data, error } = await supabase().from("implantacao").select("passo,estado,valor,detalhe,segredo,liberado");
  if (error) throw new Error(`Não consegui ler os passos: ${error.message}`);

  const linhas: Linhas = {};
  for (const linha of data ?? []) {
    linhas[linha.passo as IdPasso] = {
      estado: linha.estado,
      valor: linha.valor,
      detalhe: linha.detalhe,
      segredo: linha.segredo,
      liberado: linha.liberado,
    };
  }
  return linhas;
}

async function gravarLinha(passo: IdPasso, mudanca: Partial<Linha>, autor: string): Promise<void> {
  const linhas = await lerLinhas();
  const nova: Linha = { ...LINHA_VAZIA, ...linhas[passo], ...mudanca };

  if (modoLocal()) {
    linhas[passo] = nova;
    await mkdir(path.dirname(ARQUIVO_LOCAL), { recursive: true });
    await writeFile(ARQUIVO_LOCAL, JSON.stringify(linhas, null, 2));
    return;
  }

  const { error } = await supabase()
    .from("implantacao")
    .upsert({ passo, ...nova, atualizado_por: autor, atualizado_em: new Date().toISOString() });
  if (error) throw new Error(`Não consegui gravar: ${error.message}`);
}

/** O progresso de todos os passos, sem os segredos. */
export async function lerProgresso(): Promise<Record<IdPasso, Progresso>> {
  const linhas = await lerLinhas();
  const progresso = {} as Record<IdPasso, Progresso>;
  for (const id of IDS_PASSO) {
    const linha = linhas[id];
    progresso[id] = linha
      ? {
          estado: linha.estado,
          valor: linha.valor,
          detalhe: linha.detalhe,
          liberado: linha.liberado,
          temSegredo: Boolean(linha.segredo),
        }
      : PROGRESSO_VAZIO;
  }
  return progresso;
}

export async function lerSegredo(passo: IdPasso): Promise<string | null> {
  return (await lerLinhas())[passo]?.segredo ?? null;
}

export async function concluirPasso(passo: IdPasso, resultado: Conferido, autor: string): Promise<void> {
  await gravarLinha(
    passo,
    { estado: "feito", valor: resultado.valor, detalhe: resultado.detalhe, segredo: resultado.segredo ?? null },
    autor,
  );
}

export async function mudarPasso(
  passo: IdPasso,
  mudanca: Partial<Pick<Linha, "estado" | "liberado" | "segredo" | "detalhe">>,
  autor: string,
): Promise<void> {
  await gravarLinha(passo, mudanca, autor);
}

/* ==========================================================================
   Conferências
   ========================================================================== */

export interface Conferido {
  /** O que aparece na tela como conferido. Nunca um segredo inteiro. */
  valor: string;
  detalhe: string;
  segredo?: string;
}

/** O que o cliente já informou nos passos anteriores. */
export interface Informado {
  email: string;
  dominio: string;
  github: string;
  banco: string;
}

/** Erro com texto pronto para mostrar ao cliente. */
export class NaoConferiu extends Error {}

const PRAZO_MS = 12_000;

async function pedir(url: string, init?: RequestInit, prazo = PRAZO_MS): Promise<Response> {
  try {
    return await fetch(url, { ...init, cache: "no-store", redirect: "follow", signal: AbortSignal.timeout(prazo) });
  } catch {
    throw new NaoConferiu("Não consegui falar com o serviço agora. Espere um minuto e confira de novo.");
  }
}

function mascarar(chave: string): string {
  return chave.length <= 10 ? "••••" : `${chave.slice(0, 4)}••••${chave.slice(-4)}`;
}

function limparDominio(bruto: string): string {
  return bruto
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/[/?#].*$/, "");
}

async function conferirEmail(bruto: string): Promise<Conferido> {
  const email = bruto.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(email)) throw new NaoConferiu("Esse e-mail não parece completo.");
  return { valor: email, detalhe: "" };
}

async function conferirDominio(bruto: string): Promise<Conferido> {
  const dominio = limparDominio(bruto);
  if (!/^[a-z\d-]+(\.[a-z\d-]+)+$/.test(dominio)) {
    throw new NaoConferiu('Digite só o domínio, como "investcartas.com.br".');
  }

  // O cadastro público dos registros responde na hora, antes de o DNS valer.
  const base = dominio.endsWith(".br") ? "https://rdap.registro.br/domain/" : "https://rdap.org/domain/";
  const resposta = await pedir(`${base}${dominio}`, { headers: { accept: "application/rdap+json" } });
  if (resposta.status === 404) {
    throw new NaoConferiu(
      `O domínio ${dominio} ainda não aparece como registrado. Se acabou de pagar, espere a confirmação do Registro.br e confira de novo.`,
    );
  }
  if (!resposta.ok) throw new NaoConferiu("O registro de domínios não respondeu agora. Espere um minuto e confira de novo.");

  return { valor: dominio, detalhe: "Registrado" };
}

async function conferirGitHub(bruto: string): Promise<Conferido> {
  const usuario = bruto.trim().replace(/^https?:\/\/github\.com\//, "").replace(/^@/, "").replace(/\/.*$/, "");
  if (!/^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(usuario)) {
    throw new NaoConferiu("O usuário do GitHub só tem letras, números e hífen, sem espaços.");
  }

  const resposta = await pedir(`https://api.github.com/users/${usuario}`, {
    headers: { accept: "application/vnd.github+json", "user-agent": "primeiros-passos" },
  });
  if (resposta.status === 404) throw new NaoConferiu(`Não achei a conta "${usuario}" no GitHub. Confira como ficou escrito.`);
  if (!resposta.ok) throw new NaoConferiu("O GitHub não respondeu agora. Espere um minuto e confira de novo.");

  const conta = (await resposta.json()) as { login: string };
  return { valor: conta.login, detalhe: `github.com/${conta.login}` };
}

/** Endereço do projeto no Supabase: confere se o projeto existe e responde. */
async function conferirBanco(bruto: string): Promise<Conferido> {
  const url = normalizarSite(bruto);
  if (!/^https:\/\/[a-z\d]{20}\.supabase\.co$/.test(url)) {
    throw new NaoConferiu('Copie o "Project URL" inteiro, como https://abcdefghijklmnopqrst.supabase.co.');
  }
  // Sem chave, o Supabase responde 401: basta saber que o projeto existe.
  const resposta = await pedir(`${url}/rest/v1/`);
  if (resposta.status >= 500 || resposta.status === 404) {
    throw new NaoConferiu("O projeto ainda não respondeu. Se acabou de criar, espere dois minutos e confira de novo.");
  }
  return { valor: url, detalhe: "Projeto no ar" };
}

/**
 * Pede ao site novo que prepare o banco e guarde o que já foi feito aqui.
 * Só confere se quem responde é mesmo este site (assinatura).
 */
async function conferirPublicacao(bruto: string, informado: Informado): Promise<Conferido> {
  const site = normalizarSite(bruto);
  if (!/^https:\/\/[a-z\d.-]+\.[a-z]{2,}$/.test(site)) {
    throw new NaoConferiu('Cole o endereço que termina em .workers.dev, como "investcartas.investcartas.workers.dev".');
  }

  const { seabraEmail, seabraGithub } = await contextoFixo();
  let resposta: Response;
  try {
    resposta = await fetch(`${site}/api/preparar`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...informado, site, seabraEmail, seabraGithub }),
      cache: "no-store",
      signal: AbortSignal.timeout(60_000),
    });
  } catch {
    throw new NaoConferiu("Não achei esse endereço. Confira se copiou inteiro e se a publicação na Cloudflare já terminou.");
  }

  const corpo = (await resposta.json().catch(() => ({}))) as { site?: string; erro?: string; detalhe?: string };
  if (corpo.site !== ASSINATURA_SITE) {
    throw new NaoConferiu("Esse endereço não é o do seu site. Copie o que termina em .workers.dev, na tela do investcartas na Cloudflare.");
  }
  if (corpo.erro === "sem-banco") {
    throw new NaoConferiu(
      'O site está no ar, mas sem os dados do banco. Na Cloudflare, abra "investcartas" → "Configurações" → "Variáveis e segredos" e confira SUPABASE_URL, SUPABASE_SECRET_KEY e POSTGRES_URL. Depois confira de novo.',
    );
  }
  if (!resposta.ok) {
    throw new NaoConferiu(
      `O site respondeu, mas não consegui preparar o banco${corpo.detalhe ? `: ${corpo.detalhe}` : ""}. Confira se trocou [YOUR-PASSWORD] pela senha no POSTGRES_URL.`,
    );
  }
  return { valor: site, detalhe: "Site no ar e banco pronto" };
}

/** Servidores DNS do domínio, por DNS sobre HTTPS (funciona em qualquer hospedagem). */
async function servidoresDns(dominio: string): Promise<string[]> {
  const resposta = await pedir(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(dominio)}&type=NS`, {
    headers: { accept: "application/dns-json" },
  });
  const corpo = (await resposta.json()) as { Answer?: { type: number; data: string }[] };
  return (corpo.Answer ?? [])
    .filter((registro) => registro.type === 2)
    .map((registro) => registro.data.toLowerCase().replace(/\.$/, ""));
}

async function conferirApontamento(dominio: string): Promise<Conferido> {
  if (!dominio) throw new NaoConferiu("Falta o domínio do passo anterior.");

  let servidores: string[];
  try {
    servidores = await servidoresDns(dominio);
    if (!servidores.length) throw new Error("sem NS");
  } catch {
    throw new NaoConferiu("O domínio ainda não responde. A troca pode levar até duas horas; confira de novo mais tarde.");
  }

  if (!servidores.some((servidor) => servidor.endsWith(SUFIXO_DNS_CLOUDFLARE))) {
    throw new NaoConferiu(
      `O domínio ainda aponta para ${servidores.slice(0, 2).join(" e ")}. Se você já salvou a troca no Registro.br, espere até duas horas e confira de novo.`,
    );
  }

  let corpo: { site?: string } = {};
  try {
    const resposta = await fetch(`https://${dominio}/api/preparar`, { cache: "no-store", signal: AbortSignal.timeout(PRAZO_MS) });
    corpo = (await resposta.json().catch(() => ({}))) as { site?: string };
  } catch {
    // Cai na mensagem abaixo.
  }
  if (corpo.site !== ASSINATURA_SITE) {
    throw new NaoConferiu(
      `Os servidores do Registro.br já estão certos. Falta o site abrir em ${dominio}: confira se o domínio foi adicionado em "Domínios e rotas", no investcartas da Cloudflare. O certificado de segurança leva alguns minutos; confira de novo em seguida.`,
    );
  }
  return { valor: dominio, detalhe: "Site abrindo no domínio" };
}

async function conferirResend(bruto: string): Promise<Conferido> {
  const chave = bruto.trim();
  if (!/^re_\S{10,}$/.test(chave)) throw new NaoConferiu('A chave do Resend começa com "re_". Copie de novo, inteira.');

  const resposta = await pedir("https://api.resend.com/domains", { headers: { authorization: `Bearer ${chave}` } });
  if (!resposta.ok) {
    const corpo = (await resposta.json().catch(() => ({}))) as { name?: string };
    if (corpo.name === "restricted_api_key") {
      throw new NaoConferiu('Essa chave foi criada com permissão "Sending access". Crie outra com "Full access".');
    }
    if (resposta.status >= 500) throw new NaoConferiu("O Resend não respondeu agora. Espere um minuto e confira de novo.");
    throw new NaoConferiu("O Resend não aceitou essa chave. Crie outra e cole inteira.");
  }
  return { valor: mascarar(chave), detalhe: "Chave válida", segredo: chave };
}

async function conferirAnalytics(bruto: string): Promise<Conferido> {
  const id = bruto.trim().toUpperCase();
  if (!/^G-[A-Z\d]{6,14}$/.test(id)) throw new NaoConferiu('O ID da métrica começa com "G-", como G-AB12CD34EF.');
  return { valor: id, detalhe: "Medindo as visitas" };
}

async function conferirAds(bruto: string): Promise<Conferido> {
  const digitos = bruto.replace(/\D/g, "");
  if (digitos.length !== 10) throw new NaoConferiu("O número da conta tem dez dígitos, como 123-456-7890.");
  return { valor: `${digitos.slice(0, 3)}-${digitos.slice(3, 6)}-${digitos.slice(6)}`, detalhe: "" };
}

/** Roda a conferência do passo. Lança `NaoConferiu` com o motivo. */
export async function conferir(passo: IdPasso, valor: string, informado: Informado): Promise<Conferido> {
  switch (passo) {
    case "email":
      return conferirEmail(valor);
    case "dominio":
      return conferirDominio(valor);
    case "github":
      return conferirGitHub(valor);
    case "banco":
      return conferirBanco(valor);
    case "publicar":
      return conferirPublicacao(valor, informado);
    case "convite":
      return { valor: "", detalhe: "Convite enviado" };
    case "apontar":
      return conferirApontamento(informado.dominio);
    case "resend":
      return conferirResend(valor);
    case "analytics":
      return conferirAnalytics(valor);
    case "ads":
      return conferirAds(valor);
  }
}
