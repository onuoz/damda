// Writes tools/foods.js and tools/product-photos.js into index.html
const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '..', 'index.html');
const load = f => { const p = require.resolve(f); delete require.cache[p]; return require(p); };
const foods = load('./foods.js');
const pp = load('./product-photos.js');
let html = fs.readFileSync(file, 'utf8');
const swap = (re, text) => { if (!re.test(html)) throw new Error('block not found: ' + re); html = html.replace(re, () => text); };
swap(/const FD = \[[\s\S]*?\n\];/, 'const FD = [\n' + foods.map(o => '  ' + JSON.stringify(o)).join(',\n') + '\n];');
swap(/const PP = \{[\s\S]*?\n\};/, 'const PP = {\n' + Object.entries(pp).map(([k, v]) => '  ' + k + ': ' + JSON.stringify(v)).join(',\n') + '\n};');
fs.writeFileSync(file, html);
console.log('wrote', foods.length, 'foods and', Object.keys(pp).length, 'product photos into index.html');
