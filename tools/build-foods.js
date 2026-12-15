// Writes tools/foods.js into the FD array in index.html
const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '..', 'index.html');
const foods = require('./foods.js');
const html = fs.readFileSync(file, 'utf8');
const re = /const FD = \[[\s\S]*?\n\];/;
if (!re.test(html)) throw new Error('FD block not found');
const out = html.replace(re, () => 'const FD = [\n' + foods.map(o => '  ' + JSON.stringify(o)).join(',\n') + '\n];');
fs.writeFileSync(file, out);
console.log('wrote', foods.length, 'foods into index.html');
