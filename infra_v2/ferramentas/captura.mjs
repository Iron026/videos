// Captura de quadros do motor (um processo de navegador por BLOCO — chamado pelo render_quadros.py).
// Uso:
//   node captura.mjs quadros <consulta> <pasta_saida> <q0> <q1> [png|jpeg|tela]   (ou <q0> = lista "10,200,450" e <q1> = -)   → q%05d.png (ou .jpg); 1 linha JSON por quadro
//   node captura.mjs geometria <consulta> <pasta_saida> <t1,t2,...>               → cena.json + m###.bin por instante
//   node captura.mjs info <consulta>
// <consulta>: query string do motor, ex.: "projeto=/poc_pendulo/&perfil=previa"
// Cada arquivo é gravado em <nome>.tmp e renomeado (gravação atômica). Não decide reaproveitamento: isso é do orquestrador.
import { createRequire } from 'module';
import http from 'http'; import fs from 'fs'; import path from 'path';
const require = createRequire(import.meta.url);
const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { chromium } = require(path.join(RAIZ, 'motor', 'node_modules', 'playwright'));

const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  const f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(RAIZ)) { r.writeHead(403); r.end(); return; }
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': tipos[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
}).listen(0, '127.0.0.1');

const [modo, consulta, saida, a, b, fmt = 'png'] = process.argv.slice(2);
const navegador = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await navegador.newPage({ viewport: { width: 1080, height: 1920 } });
const erros = []; pg.on('pageerror', e => erros.push(String(e.stack || e.message).slice(0, 800)));
pg.on('console', m => { if (m.type() === 'error') erros.push(m.text().slice(0, 400)); });
const t0 = Date.now();
await pg.goto(`http://127.0.0.1:${srv.address().port}/motor/index.html?${consulta}`);
try { await pg.waitForFunction(() => window.pronto !== undefined, null, { timeout: 120000 }); await pg.evaluate(() => window.pronto); }
catch (e) { console.log(JSON.stringify({ erro: 'motor não ficou pronto', detalhes: erros })); process.exit(2); }
const info = await pg.evaluate(() => ({ ...window.INFO, quadros: window.QUADROS, duracao: window.DURACAO }));
const gravar = (f, buf) => { fs.writeFileSync(f + '.tmp', buf); fs.renameSync(f + '.tmp', f); };

if (modo === 'info') { console.log(JSON.stringify({ info, carga_ms: Date.now() - t0, erros })); }
else if (modo === 'quadros') {
  fs.mkdirSync(saida, { recursive: true });
  console.log(JSON.stringify({ inicio: true, info, carga_ms: Date.now() - t0 }));
  const lista = String(a).includes(',') ? a.split(',').map(Number) : Array.from({ length: +b - +a + 1 }, (_, k) => +a + k);
  for (const n of lista) {
    const s = Date.now();
    const r = await pg.evaluate((n) => { const r = window.quadro(n); return { plano: r.plano, caixas: r.caixas }; }, n);
    const tr = Date.now() - s; let buf, ext;
    if (fmt === 'png') { const d = await pg.evaluate(() => window.capturarPNG()); buf = Buffer.from(d.split(',')[1], 'base64'); ext = 'png'; }
    else { const el = await pg.$('#saida'); buf = await el.screenshot({ type: fmt === 'jpeg' ? 'jpeg' : 'png', ...(fmt === 'jpeg' ? { quality: 95 } : {}) }); ext = fmt === 'jpeg' ? 'jpg' : 'png'; }
    const f = path.join(saida, `q${String(n).padStart(5, '0')}.${ext}`); gravar(f, buf);
    console.log(JSON.stringify({ q: n, plano: r.plano, render_ms: tr, total_ms: Date.now() - s, bytes: buf.length, caixas: r.caixas }));
    if (erros.length) { console.log(JSON.stringify({ erro: 'erro na página', detalhes: erros })); process.exit(3); }
  }
} else if (modo === 'geometria') {
  for (const t of a.split(',').map(Number)) {
    const d = path.join(saida, `t${t.toFixed(2)}`); fs.mkdirSync(d, { recursive: true });
    const ms = await pg.evaluate((t) => window.exportarGeometria(t), t);
    const mats = ms.map((m, k) => { const arq = `m${String(k).padStart(3, '0')}.bin`; fs.writeFileSync(path.join(d, arq), Buffer.from(m.b64, 'base64')); return { nome: m.nome, arquivo: arq, plano: m.plano }; });
    const camera = await pg.evaluate(() => window.cameraExportada || null);
    fs.writeFileSync(path.join(d, 'cena.json'), JSON.stringify({ materiais: mats, instante: t, camera }));
    console.log(JSON.stringify({ t, malhas: mats.length, pasta: d }));
  }
}
if (erros.length) console.log(JSON.stringify({ avisos_pagina: erros }));
await navegador.close(); srv.close();
