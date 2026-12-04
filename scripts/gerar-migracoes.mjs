// Junta os arquivos de supabase/migrations num módulo TypeScript.
//
// Na Cloudflare o site não lê arquivos do disco: as migrações precisam ir
// dentro do código. Roda sozinho antes do `build` e do `dev` (ver package.json).

import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const raiz = path.resolve(import.meta.dirname, "..");
const pasta = path.join(raiz, "supabase", "migrations");
const destino = path.join(raiz, "src", "lib", "migracoes.gerado.ts");

const nomes = (await readdir(pasta)).filter((nome) => nome.endsWith(".sql")).sort();
const itens = [];
for (const nome of nomes) {
  const corpo = await readFile(path.join(pasta, nome), "utf8");
  itens.push(`  { nome: ${JSON.stringify(nome)}, corpo: ${JSON.stringify(corpo)} },`);
}

const conteudo = `// Gerado por scripts/gerar-migracoes.mjs a partir de supabase/migrations. Não editar.

export const MIGRACOES: readonly { nome: string; corpo: string }[] = [
${itens.join("\n")}
];
`;

await writeFile(destino, conteudo);
console.log(`migracoes.gerado.ts: ${nomes.length} migrações`);
