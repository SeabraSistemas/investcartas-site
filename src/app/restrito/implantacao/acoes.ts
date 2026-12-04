"use server";

import { revalidatePath } from "next/cache";
import { avisarPasso } from "../avisos";
import { gravarConfiguracao } from "@/lib/configuracao";
import { emSegundoPlano } from "@/lib/email";
import { IDS_PASSO, PASSOS_PROVISORIO, ehPasso, montarPassos, passoAberto } from "@/lib/implantacao";
import {
  NaoConferiu,
  concluirPasso,
  conferir,
  implantacaoGravavel,
  lerProgresso,
  mudarPasso,
  type Informado,
} from "@/lib/implantacao-dados";
import { exigirSessao } from "@/lib/sessao";

export interface ResultadoPasso {
  erro?: string;
  /** Muda a cada conferência certa, para a tela avançar. */
  conferido?: number;
  /** Sem banco: o que a tela guarda no navegador. */
  valor?: string;
  detalhe?: string;
}

const CAMINHO = "/restrito/implantacao";

const TITULOS: Record<string, string> = {
  convite: "Acesso liberado",
  dominio: "Endereço próprio",
  apontar: "Endereço ligado ao site",
  resend: "Avisos por e-mail",
  analytics: "Google Analytics",
  ads: "Google Ads",
};

/** Confere o passo e, se bater, grava como feito. */
export async function conferirPassoAction(_anterior: ResultadoPasso, dados: FormData): Promise<ResultadoPasso> {
  try {
    const sessao = await exigirSessao();

    const passo = String(dados.get("passo") ?? "");
    if (!ehPasso(passo)) return { erro: "Passo inválido." };
    const valor = String(dados.get("valor") ?? "");

    // Endereço provisório: sem banco, a ordem é garantida pela tela e nada é gravado aqui.
    if (!implantacaoGravavel()) {
      if (!PASSOS_PROVISORIO.includes(passo)) return { erro: "Este passo é feito no painel do seu site novo." };
      const informado: Informado = {
        email: String(dados.get("email") ?? ""),
        dominio: String(dados.get("dominio") ?? ""),
        github: String(dados.get("github") ?? ""),
        banco: String(dados.get("banco") ?? ""),
      };
      const resultado = await conferir(passo, valor, informado);
      return { conferido: Date.now(), valor: resultado.valor, detalhe: resultado.detalhe };
    }

    const progresso = await lerProgresso();
    if (!passoAberto(passo, progresso, IDS_PASSO)) return { erro: "Termine antes os passos anteriores." };

    const informado: Informado = {
      email: progresso.email.valor,
      dominio: progresso.dominio.valor,
      github: progresso.github.valor,
      banco: progresso.banco.valor,
    };
    const resultado = await conferir(passo, valor, informado);

    // O que o passo liga no site.
    if (passo === "resend" && resultado.segredo) await gravarConfiguracao({ resend_chave: resultado.segredo });
    if (passo === "analytics") await gravarConfiguracao({ ga_id: resultado.valor });

    await concluirPasso(passo, { ...resultado, segredo: undefined }, sessao.nome);

    if (sessao.papel === "cliente") {
      await emSegundoPlano(() =>
        avisarPasso({ titulo: TITULOS[passo] ?? passo, valor: resultado.valor, detalhe: resultado.detalhe }),
      );
    }

    revalidatePath("/", "layout");
    return { conferido: Date.now() };
  } catch (erro) {
    if (erro instanceof NaoConferiu) return { erro: erro.message };
    console.error("[implantacao] conferência falhou:", erro);
    return { erro: "Algo deu errado na conferência. Tente de novo em um minuto." };
  }
}

/** O cliente pula um passo opcional (endereço próprio). */
export async function pularPassoAction(dados: FormData): Promise<void> {
  const sessao = await exigirSessao();
  const passo = String(dados.get("passo") ?? "");
  if (!ehPasso(passo) || !implantacaoGravavel()) return;

  const opcional = montarPassos({
    seabraEmail: "",
    seabraGithub: "",
    repositorioModelo: "",
    empresa: "",
    github: "",
    banco: "",
    site: "",
    dominio: "",
  }).find((item) => item.id === passo)?.opcional;
  if (!opcional) return;

  const progresso = await lerProgresso();
  if (!passoAberto(passo, progresso, IDS_PASSO)) return;
  await mudarPasso(passo, { estado: "dispensado" }, sessao.nome);
  // Sem endereço próprio, não há o que ligar.
  if (passo === "dominio") await mudarPasso("apontar", { estado: "dispensado" }, sessao.nome);
  revalidatePath(CAMINHO);
}

async function exigirAdmin() {
  const sessao = await exigirSessao();
  if (sessao.papel !== "admin") throw new Error("Só o admin pode fazer isto.");
  return sessao;
}

/** Ações do admin sobre um passo: dispensar e reabrir. */
export async function adminPassoAction(dados: FormData): Promise<void> {
  const sessao = await exigirAdmin();

  const passo = String(dados.get("passo") ?? "");
  if (!ehPasso(passo)) return;

  switch (String(dados.get("acao") ?? "")) {
    case "dispensar":
      await mudarPasso(passo, { estado: "dispensado" }, sessao.nome);
      break;
    case "reabrir":
      await mudarPasso(passo, { estado: "pendente" }, sessao.nome);
      break;
    default:
      return;
  }
  revalidatePath(CAMINHO);
}

/** Conversão do Google Ads: preenchida pela Seabra depois de montar a campanha. */
export interface ResultadoAds {
  aviso?: string;
  erro?: string;
}

export async function salvarAdsAction(_anterior: ResultadoAds, dados: FormData): Promise<ResultadoAds> {
  try {
    await exigirAdmin();
    const id = String(dados.get("ads_id") ?? "").trim();
    const conversao = String(dados.get("ads_conversao") ?? "").trim();
    if (id && !/^AW-\d+$/.test(id)) return { erro: 'O ID começa com "AW-".' };
    if (conversao && !/^AW-\d+\/[\w-]+$/.test(conversao)) return { erro: 'A conversão tem a forma "AW-123/abc".' };
    await gravarConfiguracao({ ads_id: id, ads_conversao: conversao });
    revalidatePath("/", "layout");
    return { aviso: "Gravado." };
  } catch (erro) {
    return { erro: erro instanceof Error ? erro.message : "Algo deu errado." };
  }
}
