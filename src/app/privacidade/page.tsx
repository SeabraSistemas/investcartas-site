import type { Metadata } from "next";
import type { Conteudo } from "@/content/site";
import { conteudoDoSite } from "@/lib/conteudo-dados";

export const metadata: Metadata = { title: "Política de Privacidade" };

/**
 * Rascunho de trabalho, baseado na LGPD. Precisa da razão social e do CNPJ
 * (em Empresa e contatos) e de revisão antes de o site ir ao ar com anúncios.
 */
const secoesDe = (EMPRESA: Conteudo["empresa"]) => [
  {
    titulo: "Quem trata os seus dados",
    texto: `${[EMPRESA.razaoSocial || EMPRESA.nome, EMPRESA.cnpj && `CNPJ ${EMPRESA.cnpj}`].filter(Boolean).join(", ")}, com atendimento em ${EMPRESA.cidade}. Contato para qualquer assunto sobre os seus dados: ${EMPRESA.email}.`,
  },
  {
    titulo: "Que dados coletamos",
    texto:
      "Nome, número de WhatsApp, o tipo de bem que você procura e a mensagem que escrever no formulário de contato. Quando a visita vem de um anúncio, guardamos também a origem da campanha. Não pedimos documentos, dados bancários nem senhas pelo site.",
  },
  {
    titulo: "Para que usamos",
    texto:
      "Para responder ao seu pedido, apresentar cartas de crédito compatíveis com o seu objetivo e dar andamento à negociação, quando você quiser seguir. A base legal é o seu consentimento e os procedimentos preliminares a um contrato, feitos a seu pedido.",
  },
  {
    titulo: "Com quem compartilhamos",
    texto:
      "Com as administradoras de consórcio envolvidas na carta escolhida, apenas quando a negociação avança, e com os serviços que mantêm o site no ar (hospedagem, banco de dados e e-mail). Não vendemos dados.",
  },
  {
    titulo: "Medição de visitas e anúncios",
    texto:
      "O site pode usar o Google Analytics e o Google Ads para contar visitas e saber quais anúncios geraram contatos. Essas ferramentas usam cookies, que você pode bloquear nas configurações do navegador.",
  },
  {
    titulo: "Por quanto tempo guardamos",
    texto:
      "Enquanto durar o atendimento e pelo prazo necessário para cumprir obrigações legais. Contatos que não avançam são apagados em até 12 meses.",
  },
  {
    titulo: "Os seus direitos",
    texto: `Você pode pedir acesso, correção ou exclusão dos seus dados, e retirar o consentimento, a qualquer momento, pelo e-mail ${EMPRESA.email}.`,
  },
];

export default async function PaginaPrivacidade() {
  const { empresa: EMPRESA } = await conteudoDoSite();

  return (
    <article className="container-site max-w-3xl py-14 md:py-20">
      <span className="eyebrow text-ouro">{EMPRESA.nome}</span>
      <h1 className="mt-4 text-4xl md:text-5xl">Política de Privacidade</h1>

      {secoesDe(EMPRESA).map((secao) => (
        <section key={secao.titulo} className="mt-10">
          <h2 className="text-2xl">{secao.titulo}</h2>
          <p className="texto-corrido mt-3 text-sm text-texto-suave">{secao.texto}</p>
        </section>
      ))}
    </article>
  );
}
