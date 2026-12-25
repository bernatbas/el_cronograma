#!/bin/sh
# Genera les icones de la PWA (img/icon-192.png, icon-512.png, icon-maskable.png) amb Chrome sense finestra.
set -e
cd "$(dirname "$0")"
C="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
for spec in "512 0 icon-512" "512 1 icon-maskable" "512 b badge-512"; do
  set -- $spec
  "$C" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --default-background-color=00000000 \
    --window-size=$1,$1 --virtual-time-budget=2000 --screenshot="../../img/$3.png" "file://$PWD/icona.html?m=$2" 2>/dev/null
  echo "img/$3.png"
done
# Chrome sense finestra no fa finestres tan petites (retallava la de 192): es redueix la de 512.
sips -z 192 192 ../../img/icon-512.png --out ../../img/icon-192.png >/dev/null && echo "img/icon-192.png"
sips -z 96 96 ../../img/badge-512.png --out ../../img/badge-96.png >/dev/null && rm ../../img/badge-512.png && echo "img/badge-96.png"
