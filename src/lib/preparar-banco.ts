import "server-only";

import postgres from "postgres";
import { MIGRACOES } from "@/lib/migracoes.gerado";

/**
 * Cria as tabelas do site no banco do cliente, sem ninguém abrir o Supabase.
 *
 * A integração Supabase da Vercel deixa no projeto a ligação direta ao
 * Postgres (POSTGRES_URL_NON_POOLING). Cada arquivo de `supabase/migrations`
 * roda uma vez só, em ordem, e fica anotado em `_migracoes`. Rodar de novo
 * não faz nada: é seguro chamar a cada conferência.
 */

export function ligacaoDireta(): string | undefined {
  return process.env.POSTGRES_URL_NON_POOLING ?? process.env.POSTGRES_URL;
}

export async function prepararBanco(): Promise<string[]> {
  const url = ligacaoDireta();
  if (!url) throw new Error("Sem ligação ao banco.");

  // O Postgres do Supabase usa certificado próprio: cifra sem validar a cadeia.
  // `sslmode=disable` só existe no teste local.
  const semCifra = /[?&]sslmode=disable/.test(url);
  const sql = postgres(url.replace(/[?&]sslmode=[^&]*/g, ""), {
    ssl: semCifra ? false : { rejectUnauthorized: false },
    max: 1,
    prepare: false,
    connect_timeout: 10,
    onnotice: () => {},
  });

  try {
    await sql`create table if not exists public._migracoes (nome text primary key, aplicada_em timestamptz not null default now())`;
    await sql`alter table public._migracoes enable row level security`;
    const feitas = new Set((await sql<{ nome: string }[]>`select nome from public._migracoes`).map((linha) => linha.nome));

    const aplicadas: string[] = [];
    for (const { nome, corpo } of MIGRACOES) {
      if (feitas.has(nome)) continue;
      await sql.begin(async (transacao) => {
        await transacao.unsafe(corpo);
        await transacao`insert into public._migracoes (nome) values (${nome})`;
      });
      aplicadas.push(nome);
    }
    return aplicadas;
  } finally {
    await sql.end({ timeout: 5 });
  }
}
