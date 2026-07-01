#!/bin/bash
# Rebuilds app.js from source. Only needed if you edit app.ts.
# Requires the TypeScript compiler: npm install -g typescript
set -e
cd "$(dirname "$0")"

tsc -p tsconfig.json
mv app.js app.core.js

cat lib/gif.src.js worker.embed.js app.core.js > app.js
rm app.core.js

echo "Built app.js ($(wc -c < app.js) bytes)"
