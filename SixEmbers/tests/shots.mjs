import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright'); import { serve } from './server.mjs';
const out = process.argv[2]; const s = await serve(); const b = await chromium.launch(); const errs = [];
const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
await p.goto(s.url); await p.waitForTimeout(900); await p.screenshot({ path: out + '/1-title.png' });
await p.click('[data-act="go:1"]'); await p.waitForTimeout(1500); await p.screenshot({ path: out + '/2-scene.png' });
await p.keyboard.press('Escape'); await p.mouse.move(900, 300); await p.mouse.down(); await p.waitForTimeout(4200); await p.screenshot({ path: out + '/3-play.png' });
await p.evaluate(() => { GAME.god = true; launch(1, 2); }); await p.waitForTimeout(8500); await p.screenshot({ path: out + '/4-boss.png' });
console.log('errors', errs); await b.close(); s.close();
