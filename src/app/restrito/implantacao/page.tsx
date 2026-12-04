import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { sairAction } from "../acoes";
import { NavRestrito } from "../NavRestrito";
import { Passos } from "./Passos";
import { Botao } from "@/components/ui/botao";
import { configuracao } from "@/lib/configuracao";
import { IDS_PASSO, PASSOS_PROVISORIO, PROGRESSO_VAZIO, type IdPasso, type Progresso } from "@/lib/implantacao";
import { contextoFixo, implantacaoGravavel, lerProgresso } from "@/lib/implantacao-dados";
import { sessaoAtual } from "@/lib/sessao";

export const metadata: Metadata = { title: "Primeiros passos", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function PaginaImplantacao() {
  const sessao = await sessaoAtual();
  if (!sessao) redirect("/restrito");

  // Endereço provisório (sem banco): só os passos até publicar, guardados no navegador.
  const noNavegador = !implantacaoGravavel();
  const progresso = noNavegador
    ? (Object.fromEntries(IDS_PASSO.map((id) => [id, PROGRESSO_VAZIO])) as Record<IdPasso, Progresso>)
    : await lerProgresso();
  const fixo = await contextoFixo();
  const ajustes = noNavegador ? null : await configuracao();

  return (
    <div className="container-site py-12 md:py-16">
      <div className="flex items-center justify-between gap-4">
        <NavRestrito ativo="/restrito/implantacao" soPassos={noNavegador} />
        {noNavegador && (
          <form action={sairAction}>
            <Botao type="submit" variante="secundario" tamanho="pequeno">
              Sair
            </Botao>
          </form>
        )}
      </div>
      <h1 className="mt-8 text-4xl md:text-5xl">Primeiros passos</h1>

      {!fixo.seabraEmail && sessao.papel === "admin" && (
        <p className="mt-6 rounded-[var(--radius-suave)] border border-aviso/40 bg-aviso-vela px-4 py-3 text-sm text-aviso">
          Falta definir SEABRA_EMAIL_CONVITES.
        </p>
      )}

      <Passos
        fixo={fixo}
        progressoInicial={progresso}
        papel={sessao.papel}
        ids={noNavegador ? PASSOS_PROVISORIO : IDS_PASSO}
        noNavegador={noNavegador}
        ads={ajustes ? { id: ajustes.ads_id, conversao: ajustes.ads_conversao } : undefined}
      />
    </div>
  );
}
