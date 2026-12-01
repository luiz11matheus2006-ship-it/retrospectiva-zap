#!/bin/sh
# Sobe o número da versão em todos os arquivos (?v=N nos imports e no index.html).
# Rode antes de publicar uma mudança, pra quem já abriu o site receber os arquivos novos na hora.
cd "$(dirname "$0")/.."
OLD=$(sed -n "s/^export const VERSION = '\([0-9]*\)';/\1/p" js/main.js)
NEW=$((OLD + 1))
for f in index.html js/*.js tools/captura.html tools/captura.js; do
  sed -i '' -e "s/?v=$OLD\([\"']\)/?v=$NEW\1/g" -e "s/^export const VERSION = '$OLD';/export const VERSION = '$NEW';/" "$f"
done
echo "versão $OLD → $NEW"
