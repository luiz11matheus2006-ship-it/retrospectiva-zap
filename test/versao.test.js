import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

// Todo import local precisa ter o mesmo ?v=N. Se um ficar sem, o celular pode
// misturar arquivo novo com arquivo velho guardado no cache.
test('todos os arquivos usam a mesma versão', () => {
  const files = ['index.html', 'tools/captura.html', 'tools/captura.js', ...readdirSync('js').map((f) => `js/${f}`)];
  const versions = new Set();
  for (const file of files) {
    const src = readFileSync(file, 'utf8');
    for (const m of src.matchAll(/from '(\.{1,2}\/[^']+)'/g)) {
      assert.match(m[1], /\?v=\d+$/, `${file}: import sem versão: ${m[1]}`);
    }
    for (const m of src.matchAll(/\?v=(\d+)/g)) versions.add(m[1]);
    const declared = src.match(/export const VERSION = '(\d+)'/);
    if (declared) versions.add(declared[1]);
  }
  assert.equal(versions.size, 1, `versões diferentes: ${[...versions].join(', ')}`);
});
