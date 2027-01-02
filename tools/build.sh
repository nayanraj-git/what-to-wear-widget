#!/bin/sh
# Joins the source and the packed photos into widget.js. Needs Node (terser is fetched by npx).
cd "$(dirname "$0")/.."
node -e 'const f=require("fs"),r=n=>f.readFileSync("src/"+n,"utf8");f.writeFileSync("full.js",r("widget.js").replace("//@@PHOTOS\n",()=>r("photos.js")+r("pack.js")).replace("//@@CUTS\n",()=>r("icons.js")))'
npx --yes terser full.js -c passes=4,toplevel=true,unsafe_arrows=true,unsafe_methods=true,pure_getters=true,keep_fargs=false -m 'toplevel,reserved=[widget]' --ecma 2020 --mangle-props 'regex=/^(feel|big|side|mine|did|road|falling|pic|eve|canClear|two|fresh|worn|lead|alert|shapes|sky|amt|untilH|temp|range|shown|alone|unfolded|blank|atHour|turns|points|rails|wet|part|snowy)$/,keep_quoted=true' -o widget.js && rm full.js
