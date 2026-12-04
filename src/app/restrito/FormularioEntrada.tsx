"use client";

import { Lock } from "lucide-react";
import { useActionState } from "react";
import { entrarAction, type Resultado } from "./acoes";
import { Botao } from "@/components/ui/botao";

const INICIAL: Resultado = {};

export function FormularioEntrada() {
  const [estado, acao, pendente] = useActionState(entrarAction, INICIAL);

  return (
    <div className="container-site flex min-h-[70svh] items-center justify-center py-16">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="mb-5 grid size-12 place-items-center rounded-full border border-borda">
            <Lock className="size-5" strokeWidth={1.4} />
          </span>
          <h1 className="text-3xl">Área restrita</h1>
          <p className="mt-3 text-sm leading-relaxed text-texto-suave">
            
          </p>
        </div>

        <form action={acao} className="flex flex-col gap-5">
          <div>
            <label htmlFor="utilizador" className="eyebrow text-texto-suave">
              E-mail
            </label>
            <input
              id="utilizador"
              name="utilizador"
              autoComplete="username"
              required
              className="mt-2.5 h-11 w-full border-b border-borda bg-transparent px-1 text-sm outline-none focus:border-ouro"
            />
          </div>

          <div>
            <label htmlFor="senha" className="eyebrow text-texto-suave">
              Senha
            </label>
            <input
              id="senha"
              name="senha"
              type="password"
              autoComplete="current-password"
              required
              className="mt-2.5 h-11 w-full border-b border-borda bg-transparent px-1 text-sm outline-none focus:border-ouro"
            />
          </div>

          {estado.erro && (
            <p role="alert" className="text-xs text-erro">
              {estado.erro}
            </p>
          )}

          <Botao type="submit" tamanho="bloco" disabled={pendente} className="mt-2">
            {pendente ? "Entrando…" : "Entrar"}
          </Botao>
        </form>
      </div>
    </div>
  );
}
