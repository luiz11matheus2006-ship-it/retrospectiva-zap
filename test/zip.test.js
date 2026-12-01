import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import { makeZip, chatTextFromZip, isZip } from '../js/zip.js';

const enc = new TextEncoder();

test('lê o .txt de um zip criado aqui (sem compressão)', async () => {
  const blob = makeZip([
    { name: 'foto.jpg', data: new Uint8Array([1, 2, 3]) },
    { name: '_chat.txt', data: enc.encode('[01/02/2025, 10:00:00] Ana: olá 😄') },
  ]);
  const buffer = await blob.arrayBuffer();
  assert.ok(isZip(new Uint8Array(buffer)));
  assert.equal(await chatTextFromZip(buffer), '[01/02/2025, 10:00:00] Ana: olá 😄');
});

test('lê o .txt comprimido (deflate), como o do iPhone', async () => {
  const text = '[01/02/2025, 10:00:00] Ana: ' + 'kkkk '.repeat(500);
  const raw = enc.encode(text);
  const compressed = deflateRawSync(raw);
  // Monta um zip à mão com método 8 a partir do zip "store" e troca o conteúdo.
  const name = enc.encode('_chat.txt');
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(8, 8);
  local.writeUInt32LE(compressed.length, 18); local.writeUInt32LE(raw.length, 22); local.writeUInt16LE(name.length, 26);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(8, 10);
  central.writeUInt32LE(compressed.length, 20); central.writeUInt32LE(raw.length, 24); central.writeUInt16LE(name.length, 28);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10);
  end.writeUInt32LE(46 + name.length, 12); end.writeUInt32LE(30 + name.length + compressed.length, 16);
  const zip = Buffer.concat([local, name, compressed, central, name, end]);
  const buffer = zip.buffer.slice(zip.byteOffset, zip.byteOffset + zip.length);
  assert.equal(await chatTextFromZip(buffer), text);
});
