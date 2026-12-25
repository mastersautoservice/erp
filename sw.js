/* م234 + م293: ملف تشغيل تطبيق «Masters Auto Service» على الموبايل والتابلت.
   م234: لو النت فاصل وإنت بتفتح التطبيق، تطلع رسالة واضحة بدل صفحة خطأ المتصفح.
   م293 (الفتح السريع):
   • السيستم نفسه: النت الأول دايماً (التحديثات بتوصل فوراً زي الأول). لو جيت هاب ماردّش في 3 ثواني
     ⇐ آخر نسخة اتحفظت على الجهاز تفتح، والجديدة بتتحفظ في الخلفية للفتحة الجاية.
   • مكتبة القاعدة (نسخة مثبّتة) والخط: بيتحفظوا على الجهاز مرة واحدة.
   • طلبات القاعدة نفسها (Supabase) مابتتلمسش خالص. */
const SHELL_CACHE = 'masters-shell-v1';
const NAV_TIMEOUT_MS = 3000;
const STATIC_HOSTS = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];
const OFFLINE_HTML = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Masters Auto Service</title>
<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#000;color:#f4f4f2;font-family:Tahoma,Arial,sans-serif;text-align:center;padding:24px;box-sizing:border-box}
.c{max-width:340px}h1{font-size:20px;margin:14px 0 8px}p{color:#9a9a93;line-height:1.9;font-size:14px}
button{margin-top:14px;background:#F2D410;color:#111;border:0;border-radius:12px;padding:12px 26px;font-size:15px;font-weight:700}</style></head>
<body><div class="c"><div style="font-size:52px">📡</div><h1>مفيش اتصال بالإنترنت</h1>
<p>السيستم محتاج نت عشان يجيب آخر البيانات. اتأكد من الواي فاي أو الداتا وجرب تاني.</p>
<button onclick="location.reload()">🔄 جرب تاني</button></div></body></html>`;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter((k) => k !== SHELL_CACHE).map((k) => caches.delete(k)));
  await self.clients.claim();
})()));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') { e.respondWith(openShell(e)); return; }
  let host = '';
  try { host = new URL(req.url).hostname; } catch (x) { return; }
  if (STATIC_HOSTS.includes(host)) e.respondWith(cacheFirst(req));
  // باقي الطلبات (القاعدة والصور) بتمشي عادي من غير ما نلمسها
});

/* النت الأول — ولو اتأخر أكتر من 3 ثواني أو فاصل: آخر نسخة محفوظة */
/* كل صفحة بعنوانها (من غير ?…) — صفحة تانية أو تحويلة عمرها ما تتحفظ مكان السيستم */
function pageKey(req) {
  try { const u = new URL(req.url); u.search = ''; u.hash = ''; return u.href; } catch (x) { return req.url; }
}
function openShell(e) {
  const key = pageKey(e.request);
  const net = fetch(e.request);
  // النسخة الجديدة بتتحفظ للفتحة الجاية (النسخة بتتاخد قبل ما الصفحة تقرا الرد)
  try {
    e.waitUntil(net.then((res) => {
      if (!(res && res.ok && res.type === 'basic' && !res.redirected)) return null;
      const copy = res.clone();
      return caches.open(SHELL_CACHE).then((c) => c.put(key, copy));
    }).catch(() => {}));
  } catch (x) {}
  return (async () => {
    const saved = () => caches.open(SHELL_CACHE).then((c) => c.match(key)).catch(() => null);
    try {
      const first = await Promise.race([net, new Promise((r) => setTimeout(() => r(null), NAV_TIMEOUT_MS))]);
      if (first && (first.ok || first.type === 'opaqueredirect')) return first;   // التحويلة (/repo ⇐ /repo/) بتعدّي زي ما هي
      if (first) return (await saved()) || first;   // جيت هاب رد بخطأ (أثناء الرفع مثلاً) ⇐ آخر نسخة سليمة
    } catch (x) { /* النت فاصل */ }
    const s = await saved();
    if (s) return s;
    try { return await net; }
    catch (x) { return new Response(OFFLINE_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }); }
  })();
}

/* ملفات ثابتة (المكتبة بنسخة مثبّتة + الخط) ⇐ من الجهاز لو موجودة */
async function cacheFirst(req) {
  const cache = await caches.open(SHELL_CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
  return res;
}
