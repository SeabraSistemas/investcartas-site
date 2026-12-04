import { NextResponse } from "next/server";
import { gravarConfiguracao } from "@/lib/configuracao";
import { ehPasso, type IdPasso } from "@/lib/implantacao";
import { ASSINATURA_SITE, concluirPasso, lerProgresso } from "@/lib/implantacao-dados";
import { ligacaoDireta, prepararBanco } from "@/lib/preparar-banco";
import { supabaseConfigurado } from "@/lib/supabase";

/**
 * Chamado pela conferência do passo "Publicar", a partir do endereço
 * provisório: prepara o banco deste site e anota os passos já feitos lá.
 *
 * GET só diz que este é o site da Invest Cartas (usado também na conferência
 * do domínio). POST cria as tabelas (seguro repetir) e, na primeira vez,
 * guarda o que o cliente informou. Não devolve nenhum dado do banco.
 */

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function bancoLigado(): boolean {
  return supabaseConfigurado() && Boolean(ligacaoDireta());
}

export async function GET() {
  return NextResponse.json({ site: ASSINATURA_SITE, banco: bancoLigado() });
}

const texto = (valor: unknown, max = 200) => (typeof valor === "string" ? valor.trim().slice(0, max) : "");

export async function POST(pedido: Request) {
  if (!bancoLigado()) return NextResponse.json({ site: ASSINATURA_SITE, erro: "sem-banco" }, { status: 503 });

  try {
    await prepararBanco();
  } catch (erro) {
    console.error("[preparar] migração falhou:", erro);
    const detalhe = erro instanceof Error ? erro.message.slice(0, 160) : "";
    return NextResponse.json({ site: ASSINATURA_SITE, erro: "migracao", detalhe }, { status: 500 });
  }

  // Só na primeira vez: depois disso, quem manda no progresso é o painel deste site.
  const progresso = await lerProgresso();
  if (progresso.publicar.estado === "pendente") {
    const corpo = (await pedido.json().catch(() => ({}))) as Record<string, unknown>;
    const informado: [IdPasso, string, string][] = [
      ["email", texto(corpo.email), ""],
      ["dominio", texto(corpo.dominio), "Registrado"],
      ["github", texto(corpo.github), `github.com/${texto(corpo.github)}`],
      ["publicar", texto(corpo.site), "Site no ar e banco pronto"],
    ];
    for (const [passo, valor, detalhe] of informado) {
      if (ehPasso(passo) && valor) await concluirPasso(passo, { valor, detalhe }, "Primeiros passos");
    }
    await gravarConfiguracao({
      seabra_email: texto(corpo.seabraEmail),
      seabra_github: texto(corpo.seabraGithub, 40),
    });
  }

  return NextResponse.json({ site: ASSINATURA_SITE, ok: true });
}
