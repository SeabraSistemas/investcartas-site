"use server";

import { revalidatePath } from "next/cache";
import {
  ehEstado,
  PRIORIDADES,
  TIPOS,
  TRANSICOES,
  type Estado,
  type Prioridade,
  type Tipo,
} from "@/lib/chamados";
import {
  exigirSessao,
  iniciarSessao,
  terminarSessao,
  validarCredenciais,
} from "@/lib/sessao";
import { carregarImagens } from "@/lib/armazenamento";
import {
  ipDoPedido,
  limparFalhas,
  minutosDeEspera,
  REGRA_LOGIN_IP,
  REGRA_LOGIN_UTILIZADOR,
  registarFalha,
} from "@/lib/limite-tentativas";
import { BUCKET_ANEXOS, supabase } from "@/lib/supabase";
import { avisarChamado } from "./avisos";

/**
 * Server actions da central de chamados.
 *
 * Toda a autorização acontece aqui, nunca na interface. A UI esconde botões
 * que o papel não pode usar, mas isso é conforto visual — se alguém chamar a
 * action à mão, é `exigirSessao` e a verificação de transição que travam.
 */

export interface Resultado {
  erro?: string;
}

// -- Entrada e saída ---------------------------------------------------------

export async function entrarAction(_anterior: Resultado, dados: FormData): Promise<Resultado> {
  const utilizador = String(dados.get("utilizador") ?? "");
  const senha = String(dados.get("senha") ?? "");

  // Trava quem anda a adivinhar: por IP e por utilizador. O travão é verificado
  // antes das credenciais, para quem está bloqueado não saber se acertou.
  const chaveIp = `restrito:ip:${await ipDoPedido()}`;
  const chaveUsuário = `restrito:utilizador:${utilizador.trim().toLowerCase().slice(0, 40)}`;
  const espera = await minutosDeEspera(chaveIp, chaveUsuário);
  if (espera) {
    return { erro: `Muitas tentativas. Tente de novo em ${espera} ${espera === 1 ? "minuto" : "minutos"}.` };
  }

  const sessao = validarCredenciais(utilizador, senha);
  if (!sessao) {
    await Promise.all([registarFalha(chaveIp, REGRA_LOGIN_IP), registarFalha(chaveUsuário, REGRA_LOGIN_UTILIZADOR)]);
    // Mensagem deliberadamente vaga: dizer "utilizador não existe" confirmaria
    // a quem tenta às cegas quais os nomes válidos.
    return { erro: "Usuário ou senha incorretos." };
  }

  await limparFalhas(chaveIp, chaveUsuário);
  await iniciarSessao(sessao);
  revalidatePath("/restrito");
  return {};
}

export async function sairAction(): Promise<void> {
  await terminarSessao();
  revalidatePath("/restrito");
}

// -- Escrita -----------------------------------------------------------------

export async function criarChamadoAction(
  _anterior: Resultado,
  dados: FormData,
): Promise<Resultado> {
  try {
    const sessao = await exigirSessao();

    const titulo = String(dados.get("titulo") ?? "").trim();
    const descricao = String(dados.get("descricao") ?? "").trim();
    if (!titulo || !descricao) return { erro: "O título e a descrição são obrigatórios." };

    const tipo = String(dados.get("tipo") ?? "estetica");
    const prioridade = String(dados.get("prioridade") ?? "media");

    // Validar contra as listas canónicas em vez de confiar no que veio do
    // formulário — o `check` da base recusaria, mas com um erro ilegível.
    if (!(TIPOS as readonly string[]).includes(tipo)) return { erro: "Tipo inválido." };
    if (!(PRIORIDADES as readonly string[]).includes(prioridade)) {
      return { erro: "Prioridade inválida." };
    }

    const imagens = await carregarImagens(BUCKET_ANEXOS, dados.getAll("imagens") as File[]);

    const { error } = await supabase().from("chamados").insert({
      tipo: tipo as Tipo,
      titulo,
      descricao,
      pagina: String(dados.get("pagina") ?? "").trim() || null,
      prioridade: prioridade as Prioridade,
      imagens,
      criado_por: sessao.nome,
    });

    if (error) return { erro: `Não consegui gravar: ${error.message}` };

    await avisarChamado({ autor: sessao, evento: "Novo chamado", titulo, corpo: descricao });

    revalidatePath("/restrito");
    return {};
  } catch (erro) {
    return { erro: erro instanceof Error ? erro.message : "Algo deu errado." };
  }
}

export async function comentarAction(_anterior: Resultado, dados: FormData): Promise<Resultado> {
  try {
    const sessao = await exigirSessao();

    const idChamado = String(dados.get("idChamado") ?? "");
    const corpo = String(dados.get("corpo") ?? "").trim();
    if (!idChamado || !corpo) return { erro: "Escreva alguma coisa antes de enviar." };

    const { error } = await supabase().from("chamado_comentarios").insert({
      id_chamado: idChamado,
      kind: "comentario",
      autor: sessao.nome,
      corpo,
    });

    if (error) return { erro: `Não consegui gravar o comentário: ${error.message}` };

    const { data: chamado } = await supabase().from("chamados").select("titulo").eq("id", idChamado).single();
    await avisarChamado({ autor: sessao, evento: "Novo comentário", titulo: chamado?.titulo ?? idChamado, corpo });

    revalidatePath("/restrito");
    return {};
  } catch (erro) {
    return { erro: erro instanceof Error ? erro.message : "Algo deu errado." };
  }
}

export async function moverEstadoAction(
  _anterior: Resultado,
  dados: FormData,
): Promise<Resultado> {
  try {
    const sessao = await exigirSessao();

    const idChamado = String(dados.get("idChamado") ?? "");
    const destino = String(dados.get("destino") ?? "");
    const motivo = String(dados.get("motivo") ?? "").trim();

    if (!ehEstado(destino)) return { erro: "Estado inválido." };

    const { data: atual, error: erroLeitura } = await supabase()
      .from("chamados")
      .select("status")
      .eq("id", idChamado)
      .single();

    if (erroLeitura || !atual) return { erro: "Chamado não encontrado." };

    const origem = atual.status as Estado;

    // A transição tem de existir e o papel tem de a poder fazer. Esconder o
    // botão na UI não chega: esta é a verificação que conta.
    const transicao = TRANSICOES[origem].find(
      (t) => t.para === destino && (t.papel === "ambos" || t.papel === sessao.papel),
    );
    if (!transicao) {
      return { erro: `Não pode mover de "${origem}" para "${destino}".` };
    }
    if (transicao.pedeMotivo && !motivo) {
      return { erro: "Explique por quê — fica no histórico do chamado." };
    }

    const atualizacao: Record<string, unknown> = { status: destino };
    if (destino === "Validado") {
      atualizacao.validado_por = sessao.nome;
      atualizacao.validado_em = new Date().toISOString();
    }
    if (origem === "Validado" || origem === "Recusado") {
      atualizacao.validado_por = null;
      atualizacao.validado_em = null;
    }

    const { error } = await supabase().from("chamados").update(atualizacao).eq("id", idChamado);
    if (error) return { erro: `Não consegui mover: ${error.message}` };

    await supabase().from("chamado_comentarios").insert({
      id_chamado: idChamado,
      kind: "transicao",
      autor: sessao.nome,
      corpo: motivo || null,
      status_de: origem,
      status_para: destino,
    });

    const { data: chamado } = await supabase().from("chamados").select("titulo").eq("id", idChamado).single();
    await avisarChamado({
      autor: sessao,
      evento: `${origem} → ${destino}`,
      titulo: chamado?.titulo ?? idChamado,
      corpo: motivo || null,
      para: destino,
    });

    revalidatePath("/restrito");
    return {};
  } catch (erro) {
    return { erro: erro instanceof Error ? erro.message : "Algo deu errado." };
  }
}

export async function arquivarAction(_anterior: Resultado, dados: FormData): Promise<Resultado> {
  try {
    const sessao = await exigirSessao();
    if (sessao.papel !== "admin") return { erro: "Só a equipe pode arquivar." };

    const idChamado = String(dados.get("idChamado") ?? "");

    // Soft-delete: o chamado sai da lista mas o histórico fica.
    const { error } = await supabase()
      .from("chamados")
      .update({ ativo: false })
      .eq("id", idChamado);

    if (error) return { erro: `Não consegui arquivar: ${error.message}` };

    revalidatePath("/restrito");
    return {};
  } catch (erro) {
    return { erro: erro instanceof Error ? erro.message : "Algo deu errado." };
  }
}
