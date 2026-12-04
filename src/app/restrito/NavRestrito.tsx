import Link from "next/link";

const LIGACOES = [
  { href: "/restrito", rotulo: "Chamados" },
  { href: "/restrito/cartas", rotulo: "Cartas" },
  { href: "/restrito/leads", rotulo: "Contatos" },
  { href: "/restrito/conteudo", rotulo: "Textos do site" },
  { href: "/restrito/implantacao", rotulo: "Primeiros passos" },
] as const;

type Href = (typeof LIGACOES)[number]["href"];

/** Navegação compartilhada pelas áreas de `/restrito`. */
export function NavRestrito({ ativo, soPassos = false }: { ativo: Href; soPassos?: boolean }) {
  const ligacoes = soPassos ? LIGACOES.filter((ligacao) => ligacao.href === "/restrito/implantacao") : LIGACOES;
  return (
    <nav aria-label="Painel">
      <ul className="flex flex-wrap gap-x-7 gap-y-2 text-xs uppercase tracking-[0.16em] text-texto-suave">
        {ligacoes.map((ligacao) => (
          <li key={ligacao.href}>
            {ligacao.href === ativo ? (
              <span aria-current="page" className="border-b border-ouro pb-1 text-ouro-claro">
                {ligacao.rotulo}
              </span>
            ) : (
              <Link href={ligacao.href} className="hover:text-texto">
                {ligacao.rotulo}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
