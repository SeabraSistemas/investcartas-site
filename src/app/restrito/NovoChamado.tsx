"use client";

import { X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useActionState, useEffect, useRef } from "react";
import { criarChamadoAction, type Resultado } from "./acoes";
import { Botao } from "@/components/ui/botao";
import { PRIORIDADES, ROTULO_PRIORIDADE, ROTULO_TIPO, TIPOS } from "@/lib/chamados";

const INICIAL: Resultado = {};

export function NovoChamado({ aberto, aoFechar }: { aberto: boolean; aoFechar: () => void }) {
  const [estado, acao, pendente] = useActionState(criarChamadoAction, INICIAL);
  const formulario = useRef<HTMLFormElement>(null);
  const jaSubmeteu = useRef(false);

  // Fecha e limpa quando a gravação correu bem. O estado devolvido pela action
  // é o único sinal fiável de sucesso — não há como saber pelo `pendente`.
  useEffect(() => {
    if (pendente) {
      jaSubmeteu.current = true;
      return;
    }
    if (jaSubmeteu.current && !estado.erro) {
      jaSubmeteu.current = false;
      formulario.current?.reset();
      aoFechar();
    }
  }, [pendente, estado, aoFechar]);

  return (
    <Dialog.Root open={aberto} onOpenChange={(v) => !v && aoFechar()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px]" />
        <Dialog.Content className="fixed inset-x-0 bottom-0 z-50 max-h-[92svh] overflow-y-auto rounded-t-xl bg-fundo p-7 shadow-2xl sm:inset-0 sm:m-auto sm:h-fit sm:max-w-xl sm:rounded-lg sm:border sm:border-borda md:p-10">
          <div className="mb-7 flex items-start justify-between gap-6">
            <div>
              <Dialog.Title className="text-2xl">Novo pedido</Dialog.Title>
              <Dialog.Description className="mt-2 text-sm text-texto-suave">
                Descreva o que quer mudar no site.
              </Dialog.Description>
            </div>
            <Dialog.Close aria-label="Fechar" className="cursor-pointer p-1">
              <X className="size-5" strokeWidth={1.4} />
            </Dialog.Close>
          </div>

          <form ref={formulario} action={acao} className="flex flex-col gap-6">
            <Campo id="titulo" nome="titulo" rotulo="Em poucas palavras" obrigatorio />

            <div>
              <label htmlFor="descricao" className="eyebrow text-texto-suave">
                O que quer mudar
              </label>
              <textarea
                id="descricao"
                name="descricao"
                required
                rows={5}
                placeholder="Ex.: no celular, o valor do crédito fica colado na entrada."
                className="mt-2.5 w-full resize-y border border-borda bg-transparent p-3 text-sm outline-none placeholder:text-texto-suave/60 focus:border-ouro"
              />
            </div>

            <Campo
              id="pagina"
              nome="pagina"
              rotulo="Onde (opcional)"
              ajuda="O endereço da página, ou onde fica: “na lista de cartas”, “no menu do celular”."
            />

            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <label htmlFor="tipo" className="eyebrow text-texto-suave">
                  Tipo
                </label>
                <select
                  id="tipo"
                  name="tipo"
                  defaultValue="estetica"
                  className="mt-2.5 h-11 w-full cursor-pointer border-b border-borda bg-transparent text-sm outline-none focus:border-ouro"
                >
                  {TIPOS.map((tipo) => (
                    <option key={tipo} value={tipo}>
                      {ROTULO_TIPO[tipo]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="prioridade" className="eyebrow text-texto-suave">
                  Prioridade
                </label>
                <select
                  id="prioridade"
                  name="prioridade"
                  defaultValue="media"
                  className="mt-2.5 h-11 w-full cursor-pointer border-b border-borda bg-transparent text-sm outline-none focus:border-ouro"
                >
                  {PRIORIDADES.map((p) => (
                    <option key={p} value={p}>
                      {ROTULO_PRIORIDADE[p]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="imagens" className="eyebrow text-texto-suave">
                Imagens (até 5)
              </label>
              <input
                id="imagens"
                name="imagens"
                type="file"
                accept="image/*"
                multiple
                className="mt-2.5 w-full cursor-pointer text-sm file:mr-4 file:cursor-pointer file:border file:border-borda file:bg-transparent file:px-4 file:py-2 file:text-xs file:uppercase file:tracking-[0.14em]"
              />
              <p className="mt-2 text-xs text-texto-suave">
                Até 5 imagens, 5 MB cada.
              </p>
            </div>

            {estado.erro && (
              <p role="alert" className="text-xs text-erro">
                {estado.erro}
              </p>
            )}

            <Botao type="submit" tamanho="bloco" disabled={pendente}>
              {pendente ? "Enviando…" : "Enviar pedido"}
            </Botao>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Campo({
  id,
  nome,
  rotulo,
  ajuda,
  obrigatorio = false,
}: {
  id: string;
  nome: string;
  rotulo: string;
  ajuda?: string;
  obrigatorio?: boolean;
}) {
  return (
    <div>
      <label htmlFor={id} className="eyebrow text-texto-suave">
        {rotulo}
      </label>
      <input
        id={id}
        name={nome}
        required={obrigatorio}
        aria-describedby={ajuda ? `${id}-ajuda` : undefined}
        className="mt-2.5 h-11 w-full border-b border-borda bg-transparent px-1 text-sm outline-none focus:border-ouro"
      />
      {ajuda && (
        <p id={`${id}-ajuda`} className="mt-2 text-xs text-texto-suave">
          {ajuda}
        </p>
      )}
    </div>
  );
}
