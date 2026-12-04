import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FormularioEntrada } from "./FormularioEntrada";
import { QuadroChamados } from "./QuadroChamados";
import { lerChamados, lerComentarios } from "./dados";
import { sessaoAtual } from "@/lib/sessao";
import { supabaseConfigurado } from "@/lib/supabase";

export const metadata: Metadata = {
  title: "Área restrita",
  robots: { index: false, follow: false },
};

// A área restrita mostra dados que mudam a cada pedido — nunca pode ser servida
// de cache estática.
export const dynamic = "force-dynamic";

export default async function PaginaRestrita() {
  const sessao = await sessaoAtual();
  if (!sessao) return <FormularioEntrada />;

  // Verificado antes de tocar na base: sem isto, a página rebentava com um erro
  // de servidor em vez de dizer o que falta configurar.
  // Sem banco (endereço provisório), só os primeiros passos funcionam.
  if (!supabaseConfigurado()) redirect("/restrito/implantacao");

  const [chamados, comentarios] = await Promise.all([lerChamados(), lerComentarios()]);

  return (
    <QuadroChamados
      chamados={chamados}
      comentarios={comentarios}
      nome={sessao.nome}
      papel={sessao.papel}
    />
  );
}
