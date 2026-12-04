"use client";

import { ArrowRight, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useActionState, useState } from "react";
import { arquivarAction, comentarAction, moverEstadoAction, type Resultado } from "./acoes";
import { Botao } from "@/components/ui/botao";
import {
  CLASSE_ESTADO,
  CLASSE_PRIORIDADE,
  formatarData,
  ROTULO_ESTADO,
  ROTULO_PRIORIDADE,
  ROTULO_TIPO,
  transicoesPara,
  type Chamado,
  type Comentario,
  type Papel,
} from "@/lib/chamados";
import { cn } from "@/lib/utils";

const INICIAL: Resultado = {};

export function DetalheChamado({
  chamado,
  comentarios,
  papel,
  aoFechar,
}: {
  chamado: Chamado;
  comentarios: Comentario[];
  papel: Papel;
  aoFechar: () => void;
}) {
  const [estadoComentario, acaoComentar, aComentar] = useActionState(comentarAction, INICIAL);
  const [estadoMover, acaoMover, aMover] = useActionState(moverEstadoAction, INICIAL);
  const [, acaoArquivar] = useActionState(arquivarAction, INICIAL);

  // A transição escolhida só pede motivo em alguns casos — daí guardar-se qual
  // está selecionada em vez de mostrar uma caixa de motivo sempre visível.
  const [aPedirMotivo, setAPedirMotivo] = useState<string | null>(null);

  const disponiveis = transicoesPara(chamado.status, papel);

  return (
    <Dialog.Root open onOpenChange={(v) => !v && aoFechar()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px]" />
        <Dialog.Content className="fixed inset-x-0 bottom-0 z-50 max-h-[92svh] overflow-y-auto rounded-t-xl bg-fundo p-7 shadow-2xl sm:inset-0 sm:m-auto sm:h-fit sm:max-w-2xl sm:rounded-lg sm:border sm:border-borda md:p-10">
          <div className="mb-6 flex items-start justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={cn("eyebrow px-2.5 py-1.5", CLASSE_ESTADO[chamado.status])}>
                  {ROTULO_ESTADO[chamado.status]}
                </span>
                <span className="eyebrow border border-borda px-2.5 py-1.5 text-texto-suave">
                  {ROTULO_TIPO[chamado.tipo]}
                </span>
                <span className={cn("eyebrow px-2.5 py-1.5", CLASSE_PRIORIDADE[chamado.prioridade])}>
                  Prioridade {ROTULO_PRIORIDADE[chamado.prioridade]}
                </span>
              </div>
              <Dialog.Title className="mt-4 text-2xl">{chamado.titulo}</Dialog.Title>
              <Dialog.Description className="mt-2 text-xs text-texto-suave">
                Aberto por {chamado.criado_por} em {formatarData(chamado.criado_em)}
                {chamado.pagina && ` · ${chamado.pagina}`}
              </Dialog.Description>
            </div>
            <Dialog.Close aria-label="Fechar" className="cursor-pointer p-1">
              <X className="size-5" strokeWidth={1.4} />
            </Dialog.Close>
          </div>

          <p className="text-sm leading-relaxed whitespace-pre-wrap text-texto-suave">
            {chamado.descricao}
          </p>

          {chamado.imagens.length > 0 && (
            <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {chamado.imagens.map((url, i) => (
                <li key={url}>
                  <a href={url} target="_blank" rel="noreferrer noopener" className="block">
                    {/* eslint-disable-next-line @next/next/no-img-element -- anexo enviado pelo utilizador, em domínio Supabase variável; otimizar exigiria configurar remotePatterns por projeto. */}
                    <img
                      src={url}
                      alt={`Anexo ${i + 1} de ${chamado.titulo}`}
                      loading="lazy"
                      className="aspect-4/3 w-full border border-borda object-cover transition-opacity hover:opacity-85"
                    />
                  </a>
                </li>
              ))}
            </ul>
          )}

          {/* Mudar de estado */}
          {disponiveis.length > 0 && (
            <div className="mt-8 border-t border-borda pt-6">
              <p className="eyebrow text-texto-suave">O que fazer a seguir</p>

              <div className="mt-4 flex flex-wrap gap-3">
                {disponiveis.map((transicao) => (
                  <form key={transicao.para} action={acaoMover}>
                    <input type="hidden" name="idChamado" value={chamado.id} />
                    <input type="hidden" name="destino" value={transicao.para} />

                    {transicao.pedeMotivo && aPedirMotivo === transicao.para ? (
                      <div className="flex w-full max-w-md flex-col gap-3">
                        <label htmlFor={`motivo-${transicao.para}`} className="text-xs text-texto-suave">
                          Explique por quê — fica no histórico.
                        </label>
                        <textarea
                          id={`motivo-${transicao.para}`}
                          name="motivo"
                          required
                          rows={3}
                          className="w-full resize-y border border-borda bg-transparent p-3 text-sm outline-none focus:border-ouro"
                        />
                        <div className="flex gap-2">
                          <Botao type="submit" tamanho="pequeno" disabled={aMover}>
                            {transicao.rotulo}
                          </Botao>
                          <Botao
                            type="button"
                            variante="fantasma"
                            tamanho="pequeno"
                            onClick={() => setAPedirMotivo(null)}
                          >
                            Cancelar
                          </Botao>
                        </div>
                      </div>
                    ) : (
                      <Botao
                        type={transicao.pedeMotivo ? "button" : "submit"}
                        variante={transicao.para === "Validado" ? "primario" : "secundario"}
                        tamanho="pequeno"
                        disabled={aMover}
                        onClick={
                          transicao.pedeMotivo ? () => setAPedirMotivo(transicao.para) : undefined
                        }
                      >
                        {transicao.rotulo}
                      </Botao>
                    )}
                  </form>
                ))}

                {papel === "admin" && (
                  <form action={acaoArquivar}>
                    <input type="hidden" name="idChamado" value={chamado.id} />
                    <Botao type="submit" variante="fantasma" tamanho="pequeno">
                      Arquivar
                    </Botao>
                  </form>
                )}
              </div>

              {estadoMover.erro && (
                <p role="alert" className="mt-3 text-xs text-erro">
                  {estadoMover.erro}
                </p>
              )}
            </div>
          )}

          {/* Conversa */}
          <div className="mt-8 border-t border-borda pt-6">
            <p className="eyebrow text-texto-suave">Conversa</p>

            {comentarios.length === 0 ? (
              <p className="mt-4 text-sm text-texto-suave">Ainda sem comentários.</p>
            ) : (
              <ul className="mt-5 flex flex-col gap-4">
                {comentarios.map((comentario) =>
                  comentario.kind === "transicao" ? (
                    <li key={comentario.id} className="flex flex-wrap items-center gap-2 text-xs text-texto-suave">
                      <span>{comentario.autor}</span>
                      <span className="flex items-center gap-1.5">
                        {comentario.status_de && ROTULO_ESTADO[comentario.status_de]}
                        <ArrowRight className="size-3" />
                        {comentario.status_para && ROTULO_ESTADO[comentario.status_para]}
                      </span>
                      <span>· {formatarData(comentario.criado_em)}</span>
                      {comentario.corpo && (
                        <span className="w-full pt-1 text-texto italic">“{comentario.corpo}”</span>
                      )}
                    </li>
                  ) : (
                    <li key={comentario.id} className="border-l-2 border-borda pl-4">
                      <p className="text-xs text-texto-suave">
                        {comentario.autor} · {formatarData(comentario.criado_em)}
                      </p>
                      <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-wrap">
                        {comentario.corpo}
                      </p>
                    </li>
                  ),
                )}
              </ul>
            )}

            <form action={acaoComentar} className="mt-6 flex flex-col gap-3">
              <input type="hidden" name="idChamado" value={chamado.id} />
              <label htmlFor={`comentario-${chamado.id}`} className="sr-only">
                Escrever comentário
              </label>
              <textarea
                id={`comentario-${chamado.id}`}
                name="corpo"
                required
                rows={3}
                placeholder="Acrescentar alguma coisa…"
                className="w-full resize-y border border-borda bg-transparent p-3 text-sm outline-none placeholder:text-texto-suave/60 focus:border-ouro"
              />
              {estadoComentario.erro && (
                <p role="alert" className="text-xs text-erro">
                  {estadoComentario.erro}
                </p>
              )}
              <Botao type="submit" tamanho="pequeno" disabled={aComentar} className="self-start">
                {aComentar ? "Enviando…" : "Comentar"}
              </Botao>
            </form>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
