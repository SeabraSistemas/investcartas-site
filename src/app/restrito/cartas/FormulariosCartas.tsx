"use client";

import { useActionState } from "react";
import { Botao } from "@/components/ui/botao";
import { ROTULO_TIPO_CARTA, TIPOS_CARTA } from "@/lib/cartas";
import { importarCartasAction, salvarCartaAction, type ResultadoCartas } from "./acoes";

const INICIAL: ResultadoCartas = {};

function Retorno({ estado }: { estado: ResultadoCartas }) {
  if (estado.erro) {
    return (
      <p role="alert" className="text-xs text-erro">
        {estado.erro}
      </p>
    );
  }
  if (estado.aviso) {
    return (
      <p role="status" className="text-xs text-sucesso">
        {estado.aviso}
      </p>
    );
  }
  return null;
}

export function NovaCarta() {
  const [estado, acao, pendente] = useActionState(salvarCartaAction, INICIAL);

  return (
    <form action={acao} className="cartao grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-4">
      <h2 className="text-2xl sm:col-span-2 lg:col-span-4">Nova carta</h2>

      <Campo nome="codigo" rotulo="Código" obrigatorio />
      <label>
        <span className="eyebrow text-texto-suave">Tipo</span>
        <select name="tipo" className="campo mt-2">
          {TIPOS_CARTA.map((tipo) => (
            <option key={tipo} value={tipo}>
              {ROTULO_TIPO_CARTA[tipo]}
            </option>
          ))}
        </select>
      </label>
      <Campo nome="administradora" rotulo="Administradora" obrigatorio />
      <Campo nome="credito" rotulo="Crédito (R$)" obrigatorio />
      <Campo nome="entrada" rotulo="Entrada (R$)" obrigatorio />
      <Campo nome="parcelas" rotulo="Parcelas" exemplo="97x R$ 9.863" />
      <Campo nome="saldo_devedor" rotulo="Saldo devedor (R$)" />
      <label className="flex items-end gap-2.5 pb-3 text-sm">
        <input type="checkbox" name="destaque" className="size-4 accent-[var(--color-ouro)]" />
        Destaque na página inicial
      </label>

      <div className="flex items-center gap-5 sm:col-span-2 lg:col-span-4">
        <Botao type="submit" disabled={pendente}>
          {pendente ? "Gravando…" : "Gravar carta"}
        </Botao>
        <Retorno estado={estado} />
      </div>
    </form>
  );
}

export function ImportarCartas() {
  const [estado, acao, pendente] = useActionState(importarCartasAction, INICIAL);

  return (
    <form action={acao} className="cartao flex flex-col gap-4 p-6">
      <h2 className="text-2xl">Importar da planilha</h2>
      <label>
        <span className="eyebrow text-texto-suave">
          Código; tipo; administradora; crédito; entrada; parcelas; saldo devedor
        </span>
        <textarea
          name="planilha"
          rows={5}
          required
          placeholder={"IMO1119237; Imóvel; Embracon; 698.400; 209.520; 97x R$ 9.863; 956.711"}
          className="campo mt-2 resize-y font-mono text-xs"
        />
      </label>
      <div className="flex items-center gap-5">
        <Botao type="submit" variante="secundario" disabled={pendente}>
          {pendente ? "Importando…" : "Importar"}
        </Botao>
        <Retorno estado={estado} />
      </div>
    </form>
  );
}

function Campo({
  nome,
  rotulo,
  obrigatorio,
  exemplo,
}: {
  nome: string;
  rotulo: string;
  obrigatorio?: boolean;
  exemplo?: string;
}) {
  return (
    <label>
      <span className="eyebrow text-texto-suave">{rotulo}</span>
      <input name={nome} required={obrigatorio} placeholder={exemplo} className="campo mt-2" />
    </label>
  );
}
