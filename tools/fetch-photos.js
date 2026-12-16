// Downloads every remote food photo listed in tools/foods.js into img/<id>.jpg,
// points the entry at the local copy (keeping the original address in "src"),
// then rebuilds index.html. Run by .github/workflows/fetch-photos.yml.
const fs = require('fs');
const path = require('path');
const https = require('https');
const root = path.join(__dirname, '..');
const foodsFile = path.join(__dirname, 'foods.js');
const foods = require(foodsFile);
const UA = 'damda-photo-sync/1.0 (https://onuoz.github.io/damda; https://github.com/onuoz/damda)';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const get = (url, hops = 0) => new Promise((resolve, reject) => {
  https.get(url, { headers: { 'User-Agent': UA } }, res => {
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && hops < 5) {
      res.resume();
      resolve(get(new URL(res.headers.location, url).toString(), hops + 1));
      return;
    }
    if (res.statusCode !== 200) { res.resume(); reject(new Error('HTTP ' + res.statusCode)); return; }
    const chunks = [];
    res.on('data', c => chunks.push(c));
    res.on('end', () => resolve(Buffer.concat(chunks)));
  }).on('error', reject);
});

(async () => {
  fs.mkdirSync(path.join(root, 'img'), { recursive: true });
  let saved = 0;
  const failed = [];
  for (const f of foods) {
    if (!f.photo || !/^https:\/\//.test(f.photo)) continue;
    const rel = 'img/' + f.id + (/\.png$/i.test(f.photo) ? '.png' : '.jpg');
    let buf = null;
    for (let tries = 0; tries < 3 && !buf; tries++) {
      try { buf = await get(f.photo); } catch (e) { if (tries === 2) failed.push(f.id + ' ' + e.message); else await sleep(5000 * (tries + 1)); }
    }
    if (buf) {
      fs.writeFileSync(path.join(root, rel), buf);
      f.src = f.photo;
      f.photo = rel;
      saved++;
    }
    await sleep(1500);
  }
  // product photos
  const ppFile = path.join(__dirname, 'product-photos.js');
  const pp = require(ppFile);
  for (const [id, o] of Object.entries(pp)) {
    if (!o.photo || !/^https:\/\//.test(o.photo)) continue;
    const rel = 'img/p-' + id + (/\.png$/i.test(o.photo) ? '.png' : '.jpg');
    let buf = null;
    for (let tries = 0; tries < 3 && !buf; tries++) {
      try { buf = await get(o.photo); } catch (e) { if (tries === 2) failed.push(id + ' ' + e.message); else await sleep(5000 * (tries + 1)); }
    }
    if (buf) { fs.writeFileSync(path.join(root, rel), buf); o.src = o.photo; o.photo = rel; saved++; }
    await sleep(1500);
  }
  const ppSrc = fs.readFileSync(ppFile, 'utf8');
  fs.writeFileSync(ppFile, ppSrc.slice(0, ppSrc.indexOf('module.exports')) + 'module.exports = ' + JSON.stringify(pp, null, 2) + ';\n');
  const src = fs.readFileSync(foodsFile, 'utf8');
  const head = src.slice(0, src.indexOf('module.exports'));
  fs.writeFileSync(foodsFile, head + 'module.exports = [\n' + foods.map(o => '  ' + JSON.stringify(o)).join(',\n') + '\n];\n');
  delete require.cache[require.resolve(foodsFile)];
  require('./build-foods.js');
  console.log('saved', saved, 'photos');
  if (failed.length) console.log('failed:', failed.join(', '));
})();
