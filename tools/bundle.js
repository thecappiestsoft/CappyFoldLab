#!/usr/bin/env node
/* CappyFoldLab w jednym pliku: dist/CappyFoldLab.html, działa bez internetu z dysku. Użycie: node tools/bundle.js */
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), NAME = 'CappyFoldLab';
require(path.join(ROOT, 'tools', 'ikona.js'));
let html = read('index.html');
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, f) => '<style>\n' + read(f) + '\n</style>');
html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, f) => '<script>\n' + read(f).replace(/<\/script/gi, '<\\/script') + '\n</script>');
html = html.replace('href="icon.svg"', () => 'href="data:image/svg+xml;base64,' + Buffer.from(read('icon.svg')).toString('base64') + '"');
html = html.replace('<head>', () => '<head>\n<!--\nCappyFoldLab. Bez zewnętrznych bibliotek.\n\n' + read('LICENSE') + '-->');
fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'dist', NAME + '.html'), html);
const kb = Buffer.byteLength(html) / 1024; console.log(`dist/${NAME}.html ${kb.toFixed(0)} KB`); if (kb > 1200) { console.error('Za duży plik: limit 1,2 MB'); process.exit(1); }
