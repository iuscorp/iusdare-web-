const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext(); const p = await ctx.newPage();
  let hit = null;
  p.on('request', async (req) => { const u = req.url(); if (hit || !/_api\/v2\.0\/shares\/u!/.test(u)) return; const h = await req.allHeaders(); if (h.authorization) hit = {u, h}; });
  await p.goto(process.argv[2], {waitUntil:'load', timeout:90000});
  for (let i = 0; i < 60 && !hit; i++) await p.waitForTimeout(1000);
  if (!hit) { console.log('no share request'); process.exit(1); }
  const base = hit.u.split('?')[0].replace(/\/(driveitem|root)$/i, '');
  const h = Object.fromEntries(Object.entries(hit.h).filter(([k]) => !k.startsWith(':') && !['host','content-length','accept-encoding'].includes(k)));
  const meta = await ctx.request.get(base + '/driveItem?$select=name,size,@content.downloadUrl', {headers: h});
  const t = await meta.text();
  console.log('meta', meta.status(), (t.match(/"name":"([^"]+)"/)||[])[1], (t.match(/"size":(\d+)/)||[])[1]);
  const m = t.match(/"@content\.downloadUrl":"([^"]+)"/);
  const r = await ctx.request.get(m ? m[1] : base + '/driveItem/content', {headers: m ? {} : h, timeout: 1800000});
  const buf = await r.body(); console.log('dl', r.status(), buf.length);
  if (r.status() === 200) fs.writeFileSync(process.argv[3], buf);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
