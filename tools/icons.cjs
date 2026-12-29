// Erzeugt die PNG-Icons aus app/icons/icon.svg (Ergebnis wird eingecheckt)
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');

const dir = path.join(__dirname, '../app/icons');
const svg = fs.readFileSync(path.join(dir, 'icon.svg'), 'utf8');
const chrome = process.env.CHROME || 'google-chrome';

for (const [name, size, maskable] of [['icon-192', 192, false], ['icon-512', 512, false], ['icon-maskable-512', 512, true]]) {
  const s = maskable ? svg.replace(/rx="112"/g, 'rx="0"') : svg;
  const html = `<!doctype html><style>html,body{margin:0;padding:0;background:transparent;overflow:hidden}svg{display:block;width:${size}px;height:${size}px}</style>${s}`;
  const tmp = path.join(os.tmpdir(), `fokus-${name}.html`);
  fs.writeFileSync(tmp, html);
  const out = path.join(dir, name + '.png');
  const args = [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    `--window-size=${size},${size}`,
    `--screenshot=${out}`,
    ...(maskable ? [] : ['--default-background-color=00000000']),
    'file://' + tmp
  ];
  execFileSync(chrome, args, { stdio: 'ignore' });
  fs.unlinkSync(tmp);
  console.log('Erzeugt:', out);
}
