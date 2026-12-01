#!/bin/sh
# Gera as imagens de todas as telas da conversa de exemplo e a imagem do README.
# Precisa do servidor rodando (npm start), do Google Chrome e do FFmpeg.
cd "$(dirname "$0")/.."
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
OUT=tools/capturas
PROFILE=$(mktemp -d)
mkdir -p "$OUT" docs
rm -f "$OUT"/tela-*.png
N=$(node --input-type=module -e "
const { sampleChat } = await import('./js/sample.js');
const { parseChat } = await import('./js/parser.js');
const { computeStats } = await import('./js/stats.js');
const { buildSlides } = await import('./js/slides.js');
console.log(buildSlides(computeStats(parseChat(sampleChat().text))).length);
")
for i in $(seq 1 "$N"); do
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --user-data-dir="$PROFILE" \
    --window-size=1080,1920 --virtual-time-budget=4000 \
    --screenshot="$OUT/tela-$(printf %02d "$i").png" \
    "http://localhost:8765/tools/captura.html?tela=$i" >/dev/null 2>&1 || true
done
rm -rf "$PROFILE"

# Faixa com 5 telas pro topo do README.
ffmpeg -hide_banner -loglevel error -y \
  -i "$OUT/tela-01.png" -i "$OUT/tela-04.png" -i "$OUT/tela-07.png" -i "$OUT/tela-13.png" -i "$OUT/tela-17.png" \
  -filter_complex "[0]scale=432:768[a];[1]scale=432:768[b];[2]scale=432:768[c];[3]scale=432:768[d];[4]scale=432:768[e];[a][b][c][d][e]hstack=5" \
  -q:v 3 docs/preview.jpg
# Imagem que aparece quando alguém compartilha o link (1200×630).
ffmpeg -hide_banner -loglevel error -y \
  -i "$OUT/tela-01.png" -i "$OUT/tela-07.png" -i "$OUT/tela-10.png" -i "$OUT/tela-17.png" \
  -filter_complex "[0]scale=270:480[a];[1]scale=270:480[b];[2]scale=270:480[c];[3]scale=270:480[d];[a][b][c][d]hstack=4,pad=1200:630:60:75:color=0xF4EFE6" \
  -frames:v 1 -q:v 3 docs/og.jpg
# Todas as telas, em tamanho menor.
ffmpeg -hide_banner -loglevel error -y -i "$OUT/tela-%02d.png" \
  -vf "scale=360:640,tile=6x$(( (N + 5) / 6 )):padding=12:color=0xF4EFE6" -frames:v 1 -q:v 3 docs/todas-as-telas.jpg
ls -la docs
