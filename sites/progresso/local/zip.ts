// Junta os arquivos do widget num .zip sem compressão, que o app Scripting importa por link.
import { readdirSync, readFileSync } from "node:fs";
import { crc32 } from "node:zlib";

export function zipDoWidget(): Buffer {
  const pasta = new URL("../widget/", import.meta.url);
  const partes: Buffer[] = [];
  const indice: Buffer[] = [];
  let pos = 0;
  const nomes = readdirSync(pasta).sort();
  for (const n of nomes) {
    const dados = readFileSync(new URL(n, pasta));
    const nome = Buffer.from(n);
    const c = Buffer.alloc(26); // campos comuns aos dois cabeçalhos
    c.writeUInt16LE(20, 0);
    c.writeUInt16LE(0x5c21, 8); // data fixa, para o arquivo não mudar a cada build
    c.writeUInt32LE(crc32(dados), 10);
    c.writeUInt32LE(dados.length, 14);
    c.writeUInt32LE(dados.length, 18);
    c.writeUInt16LE(nome.length, 22);
    const fim = Buffer.alloc(14);
    fim.writeUInt32LE(pos, 10);
    const local = Buffer.concat([Buffer.from("PK\x03\x04"), c, nome, dados]);
    partes.push(local);
    indice.push(Buffer.concat([Buffer.from("PK\x01\x02"), Buffer.from([20, 0]), c, fim, nome]));
    pos += local.length;
  }
  const dir = Buffer.concat(indice);
  const f = Buffer.alloc(18);
  f.writeUInt16LE(nomes.length, 4);
  f.writeUInt16LE(nomes.length, 6);
  f.writeUInt32LE(dir.length, 8);
  f.writeUInt32LE(pos, 12);
  return Buffer.concat([...partes, dir, Buffer.from("PK\x05\x06"), f]);
}
