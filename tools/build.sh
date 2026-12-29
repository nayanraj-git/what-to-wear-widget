#!/bin/sh
# Joins the source and the packed photos into widget.js. Needs Node (terser is fetched by npx).
cd "$(dirname "$0")/.."
node -e 'const f=require("fs"),r=n=>f.readFileSync("src/"+n,"utf8");f.writeFileSync("full.js",r("widget.js").replace("//@@PHOTOS\n",()=>r("photos.js")+r("pack.js")).replace("//@@CUTS\n",()=>r("icons.js")))'
npx --yes terser full.js -c passes=2,toplevel=false,unused=false -m -o widget.js && rm full.js
