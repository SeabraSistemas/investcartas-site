"use client";

import Link from "next/link";
import { useActionState, useEffect } from "react";
import { enviarContatoAction, type ResultadoContato } from "@/app/acoes";
import { registrarContato } from "@/components/layout/link-whatsapp";
import { useConteudo } from "@/components/conteudo-contexto";

const INICIAL: ResultadoContato = {};

function origemDaVisita(): string {
  if (typeof window === "undefined") return "";
  const p = new URLSearchParams(window.location.search);
  return [p.get("utm_source"), p.get("utm_campaign")].filter(Boolean).join(" / ");
}

export function FormularioContato() {
  const CONTATO = useConteudo().contato;
  const [estado, acao, pendente] = useActionState(enviarContatoAction, INICIAL);

  useEffect(() => {
    if (estado.ok) registrarContato("formulario");
  }, [estado.ok]);

  if (estado.ok) {
    return (
      <p role="status" className="cartao border-ouro/50 p-8 text-center text-sm text-ouro-claro">
        {CONTATO.enviado}
      </p>
    );
  }

  return (
    <form
      action={(dados) => {
        dados.set("origem", origemDaVisita());
        acao(dados);
      }}
      className="cartao grid gap-4 p-6 sm:grid-cols-2 md:p-8"
    >
      <label>
        <span className="eyebrow text-texto-suave">{CONTATO.nome}</span>
        <input name="nome" required autoComplete="name" className="campo mt-2" />
      </label>
      <label>
        <span className="eyebrow text-texto-suave">{CONTATO.telefone}</span>
        <input name="telefone" required type="tel" autoComplete="tel" placeholder="(48) 90000-0000" className="campo mt-2" />
      </label>
      <label className="sm:col-span-2">
        <span className="eyebrow text-texto-suave">{CONTATO.objetivo}</span>
        <select name="objetivo" className="campo mt-2">
          {CONTATO.objetivos.map((objetivo) => (
            <option key={objetivo}>{objetivo}</option>
          ))}
        </select>
      </label>
      <label className="sm:col-span-2">
        <span className="eyebrow text-texto-suave">{CONTATO.mensagem}</span>
        <textarea name="mensagem" rows={3} className="campo mt-2 resize-y" />
      </label>

      <input name="site" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

      {estado.erro && (
        <p role="alert" className="text-xs text-erro sm:col-span-2">
          {estado.erro}
        </p>
      )}

      <button
        type="submit"
        disabled={pendente}
        className="h-12 cursor-pointer rounded-[var(--radius-suave)] bg-ouro text-xs font-semibold uppercase tracking-[0.16em] text-fundo transition-colors hover:bg-ouro-claro disabled:opacity-50 sm:col-span-2"
      >
        {pendente ? CONTATO.enviando : CONTATO.enviar}
      </button>

      <p className="text-center text-[0.6875rem] text-texto-suave sm:col-span-2">
        <Link href="/privacidade" className="underline-offset-4 hover:underline">
          {CONTATO.consentimento}
        </Link>
      </p>
    </form>
  );
}
