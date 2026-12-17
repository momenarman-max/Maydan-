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
      return new Response(`<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8">
        <meta name="viewport" content="width=device-width,initial-scale=1"><title>دخول المعلّم | مَيْدان</title>
        <h1>تسجيل دخول المعلّم غير مفعّل على هذا الموقع</h1>
        <p>يحتاج فتح حصّة مباشرة إلى ربط بوابة تسجيل الدخول. يمكنك تجربة الصفّ أو استيراد بطاقات الطلاب على جهازك.</p>
        <a href="/?view=class">الصفّ التجريبي</a> · <a href="/district.html#teacher">مساحة المعلّم</a></html>`,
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
