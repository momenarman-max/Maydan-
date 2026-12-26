import worker from '../dist/server/index.js';
import {postgresBucket} from '../server/postgres-bucket.mjs';

// A filesystem or an in-memory database would lose classroom data on cold starts.
const storageError = new Error('STORAGE_NOT_CONFIGURED');
const unavailable = () => { throw storageError; };
const readOnly = {
  async get() { return null; },
  async list() { return {objects: [], truncated: false}; },
  put: unavailable, delete: unavailable
};
const database = process.env.POSTGRES_URL || process.env.DATABASE_URL;
const env = {BUCKET: database ? postgresBucket(database) : readOnly};
for (const key of ['TEACHER_OWNER_EMAIL', 'TEACHER_GATEWAY_SECRET', 'HUB_URL', 'HUB_API_KEY',
  'ENERGY_RECEIPT_KEY', 'EDUCATION_MAX_AGE_SECONDS', 'EDUCATION_GIS_REGISTRY', 'OPENAI_API_KEY', 'WATER_HINT_MODEL']) {
  if (process.env[key]) env[key] = process.env[key];
}

export default {
  async fetch(request) {
    // On Sites the identity gateway handles this path before the app sees it.
    if (new URL(request.url).pathname === '/signin-with-chatgpt') {
      // Keep both the origin and the allowed destinations fixed. No query data or session crosses hosts.
      const target=new URL(request.url).searchParams.get('return_to');
      const page=['/district.html#teacher','/?view=class&tab=rooms','/?view=class&tab=lessons'].includes(target)?target:'/?view=class';
      const signIn='https://madinati-city-learning-lab.wael2yasser3.chatgpt.site/signin-with-chatgpt?return_to='+encodeURIComponent(page);
      return new Response(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
        <meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer">
        <title>دخول المعلّم | مَيْدان</title>
        <style>
         body{margin:0;padding:clamp(20px,6vw,80px);background:#faf9f3;color:#193d36;font:1.1rem/1.85 system-ui,sans-serif}
         main{max-width:35rem;margin:auto;border-top:5px solid #006554;padding-top:1.25rem}
         strong,a{color:#006554}h1{line-height:1.35;font-size:clamp(1.6rem,5vw,2.4rem);margin:.5em 0}
         .enter{display:inline-block;background:#006554;color:white;border-radius:10px;padding:.65rem 1rem;text-decoration:none;font-weight:700}
         hr{border:0;border-top:1px solid #bbcfc8;margin:1.75rem 0}
        </style></head><body><main><strong>مَيْدان · مساحة المعلّم</strong>
        <h1>افتح حصّة مباشرة</h1>
        <p>تسجيل الدخول غير مفعّل على نسخة Vercel. انتقل إلى نسخة ميدان على ChatGPT Sites وسجّل الدخول بحساب المعلّم المخوّل.</p>
        <a class="enter" rel="noreferrer" href="${signIn}">متابعة إلى تسجيل الدخول</a>
        <p>شارك رابط الحصّة من النسخة التي فتحتها فيها. تبقى الرموز والنتائج منفصلة بين الموقعين.</p>
        <hr><strong>للتدريب على هذا الجهاز</strong><p>
        <a href="/?view=class">الصفّ التجريبي</a> · <a href="/district.html#teacher">استيراد بطاقات النتائج</a></p></main></body></html>`,
        {status: 401, headers: {'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store'}});
    }
    const headers = new Headers(request.headers);
    // Preserve the Worker's gateway verification. Only Vercel supplies the quota IP.
    headers.set('cf-connecting-ip', headers.get('x-vercel-forwarded-for') || 'shared-ingress');
    try {
      return await worker.fetch(new Request(request, {headers}), env);
    } catch (error) {
      if (error !== storageError) throw error;
      return Response.json({error: storageError.message}, {status: 503, headers: {'Cache-Control': 'no-store'}});
    }
  }
};
