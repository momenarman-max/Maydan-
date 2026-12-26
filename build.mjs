import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { build, transform } from 'esbuild';

// Public URLs stay at the site root while frontend sources are grouped by type.
const frontendFolders = {html: 'pages', css: 'styles', js: 'scripts'};
function read(filename) {
  const extension = filename.split('.').pop();
  const folder = !filename.includes('/') && frontendFolders[extension];
  return readFileSync(folder ? `frontend/${folder}/${filename}` : filename, 'utf8').replace(/\r\n/g, '\n');
}
const hash = content => createHash('sha256').update(content).digest('hex');
const assets = {};
let html = read('index.html');

async function packEntry(pattern, loader, renderTag) {
  const tags = [...html.matchAll(pattern)];
  if (!tags.length) throw Error('Missing entry assets for ' + loader);
  // Classic scripts share top-level bindings. Preserve their document order and
  // statement boundaries while reducing them to one parser-blocking request.
  const source = tags.map(match => read(match[1].replace(/^\//, ''))).join(loader === 'js' ? '\n;\n' : '\n');
  const { code } = await transform(source, {loader, target: 'es2022', minify: true, charset: 'utf8', legalComments: 'inline'});
  const url = '/assets/classroom.' + hash(code).slice(0, 16) + '.' + loader;
  assets[url] = code;
  let first = true;
  html = html.replace(pattern, () => {
    if (!first) return '';
    first = false;
    return renderTag(url);
  });
}
await packEntry(/<script src="([^"]+)"><\/script>/g, 'js', url => '<script src="' + url + '"></script>');
await packEntry(/<link rel="stylesheet" href="([^"]+)">/g, 'css', url => '<link rel="stylesheet" href="' + url + '">');
assets['/index.html'] = html;
const districtBuild=await build({entryPoints:['district/app.js'],bundle:true,format:'iife',write:false,minify:true,charset:'utf8',target:'es2022'});
const districtCode=districtBuild.outputFiles[0].text;
const districtPath='/assets/district.'+hash(districtCode).slice(0,16)+'.js';
const cityFaces=read('district/faces.css').replace(/url\((alexandria-[\w-]+\.woff2)\)/g,(_,name)=>'url(data:font/woff2;base64,'+readFileSync('district/'+name).toString('base64')+')');
const interaction=read('district/interaction.css');
// The live demonstration also runs in the presentation with all networking off.
const lab=await build({entryPoints:['integration/decision.js'],bundle:true,format:'iife',write:false,minify:true,charset:'utf8',target:'es2022'});
const labStyle=cityFaces+read('decision.css').replaceAll('labs.webp','data:image/webp;base64,'+readFileSync('district/labs.webp').toString('base64'));
const labCode=lab.outputFiles[0].text,labPath='/assets/decision.'+hash(labCode).slice(0,16)+'.js';
const labPage=read('decision.html').replace('/* DECISION_CSS */',()=>labStyle);
assets[labPath]=labCode;
assets['/decision.html']=labPage.replace('<script>/* DECISION_JS */</script>','<script src="'+labPath+'"></script>');
const districtCSS=cityFaces+read('district/style.css')+interaction;
assets[districtPath]=districtCode;
assets['/district/style.css']=districtCSS;
assets['/district.html']=read('district.html').replace('type="module" src="district/app.js"','defer src="'+districtPath+'"');
const districtImage=readFileSync('district/school.jpg').toString('base64');
const offlineDistrict=read('district.html')
 .replace('/favicon.ico?v=maydan','data:image/png;base64,'+readFileSync('madinati-tab-32.png').toString('base64'))
 .replace('<link rel="stylesheet" href="district/style.css">',()=>'<style>'+districtCSS+'</style>')
 .replace('<script type="module" src="district/app.js"></script>',()=>'<script>'+districtCode.replaceAll('district/school.jpg','data:image/jpeg;base64,'+districtImage)+'</script>');
// The council uses the same fixture files as the lessons, even in the standalone copy.
const bundle=await build({entryPoints:['council.js'],bundle:true,format:'iife',write:false,minify:true,charset:'utf8',target:'es2022'});
const css=read('council.css').replace('activity-images/energy.jpg','data:image/jpeg;base64,'+readFileSync('activity-images/energy.jpg').toString('base64'));
const councilJs=bundle.outputFiles[0].text;
const councilPath='/assets/council.'+hash(councilJs).slice(0,16)+'.js';
assets[councilPath]=councilJs;
assets['/council.css']=read('council.css');
assets['/council.html']=read('council.html').replace('src="council.js"','src="'+councilPath+'"');
const reviewBundle=await build({entryPoints:['review.js'],bundle:true,format:'iife',write:false,minify:true,charset:'utf8',target:'es2022'});
const reviewCode=read('progress-rules.js')+'\n;'+reviewBundle.outputFiles[0].text;
const reviewPath='/assets/review.'+hash(reviewCode).slice(0,16)+'.js';
const reviewMarkup=read('review.html').replace('<script src="progress-rules.js"></script>','');
assets[reviewPath]=reviewCode;
assets['/review.css']=read('review.css');
assets['/review.html']=reviewMarkup.replace('src="review.js"','src="'+reviewPath+'"');
const offlineReview=reviewMarkup.replace('<link rel="stylesheet" href="review.css">',()=>'<style>'+read('review.css')+'</style>')
 .replace('<script src="review.js" defer></script>',()=>'<script>'+reviewCode+'</script>');
const offlineCouncil=read('council.html')
  .replace('<link rel="stylesheet" href="council.css">',()=>'<style>'+css+'</style>')
  .replace('<script type="module" src="council.js"></script>',()=>'<script>'+bundle.outputFiles[0].text+'</script>');
const coverPhoto=readFileSync('activity-images/energy-scene.jpg').toString('base64');
// Embed the repository fixtures so the review downloads also work in a saved lesson.
function r24Downloads(html) {
  for (const outcome of ['accepted', 'rejected']) {
    const name = 'integration/review/r24-' + outcome + '.json';
    const data = Buffer.from(read(name)).toString('base64');
    html = html.replace('href="../' + name + '"', 'href="data:application/json;base64,' + data + '"');
  }
  return html;
}
const sectorCases=read('sector-cases.js');
assets['/sectors.html']=read('sectors.html');
for(const name of ['sector-cases.js','sectors.js','sectors.css','navigation.css'])assets['/'+name]=read(name);
// Reuse the published evidence for the downloadable records and the in-app panels.
const evidence = name => read('docs/demo-v105/results/'+name+'.json');
const exchange = JSON.parse(evidence('exchanges')).cases.find(c=>c.key==='energy').positive;
const schedule = exchange.schedule;
const receipt = exchange.receipts.find(r=>r.related_message_id===schedule.message_id &&
  r.correlation_id===schedule.correlation_id && r.status==='completed');
const readings = JSON.parse(read('integration/fixtures/energy.consumption.summary.json'));
if (!receipt || readings.some(r=>!exchange.audit.some(a=>a.message_id===r.message_id && a.status==='accepted')))
  throw Error('Energy evidence does not match the sample readings and schedule');
assets['/integration/evidence/ui-published.json']=evidence('public-agents');
assets['/integration/evidence/energy-roundtrip.json']=JSON.stringify({
  environment:exchange.environment,external_approval:exchange.external_approval,
  trace:{
    relationship_id:exchange.route, readings, education_receipts:exchange.audit.map(a=>a.activity),
    return_message:schedule, return_status:'hub_ack',partner_acknowledgement:exchange.receipts
  }
});
const liveClass=JSON.parse(evidence('students'));
assets['/integration/evidence/classroom-check.json']=JSON.stringify({
  environment:'Published site, simulated participants',started:liveClass.started,
  observed:{participants:liveClass.students.length,first_correct:liveClass.students.filter(s=>s.correctFirst).length}
});
const followUpBundle=await build({entryPoints:['integration/agent-view.js'],bundle:true,globalName:'learningTeam',format:'iife',write:false,minify:true,charset:'utf8',target:'es2022'});
const educationPage=r24Downloads(read('education-v8.html'))
  .replace(/(<script type="application\/json" id="fixtures">)([\s\S]*?)<\/script>/,(_,tag,data)=>{
    const fixtures=JSON.parse(data);
    fixtures['education.facility.context'].events=[JSON.parse(read('integration/fixtures/education.facility.context.json'))];
    return tag+JSON.stringify(fixtures).replaceAll('<','\\u003c')+'</script>';
  })
  .replace('const adaptiveSessions=new Map();',()=>followUpBundle.outputFiles[0].text+'\nconst adaptiveSessions=new Map();')
  .replace('<script src="sector-cases.js"></script>','')
  .replace('<script src="energy-evidence.js"></script>','')
  .replace('<script src="agent-journey.js"></script>','')
  .replace('<link rel="stylesheet" href="navigation.css">',()=>'<style>'+read('navigation.css')+'</style>')
  .replace('src="activity-images/energy-scene.jpg"', 'src="data:image/jpeg;base64,'+coverPhoto+'"')
  .replace(/<script>\r?\n/, () => '<script>\n'+read('nm-site.js')+'\n;\n'+sectorCases+'\n;\n'+read('energy-evidence.js')+'\n;\n'+read('agent-journey.js')+'\n;\n');
assets['/education-offline.html'] = educationPage;
assets['/education-v8.html'] = educationPage.replace(/<script>([\s\S]+?)<\/script>/, (_, script) => {
  const path = '/assets/education.' + hash(script).slice(0, 16) + '.js';
  assets[path] = script;
  return '<script src="' + path + '"></script>';
});

// The offline page and its service worker keep a small, stable set of URLs.
assets['/energy-task.html'] = read('energy-task.html');
const offlineScripts = [...assets['/energy-task.html'].matchAll(/<script src="\/?([^"]+)"><\/script>/g)].map(m => m[1]);
for (const name of new Set([...offlineScripts, 'energy-offline-sw.js', 'paper.css', 'water-field.html', 'water-field.js', 'water-delivery.js'])) assets['/' + name] = read(name);
// The same navigation and typography travel with every screen, including exported lessons.
const shellBundle=await build({entryPoints:['district/shell.js'],bundle:true,write:false,minify:true,charset:'utf8',target:'es2022',format:'iife',loader:{'.css':'text'}});
const shell=shellBundle.outputFiles[0].text;
const skin=cityFaces+read('district/shared.css')+interaction;
assets['/district/shell.js']=shell;
assets['/district/shared.css']=skin;
const descriptions={
 council:'افحص بيانات مدينة الخليل، وجرّب البدائل في مجلس ٢٠٣٠، ثم دوّن قرارك ودليلك.',
 review:'تابع استلام بيانات القطاعات وتعاون وكلاء التعليم الخمسة، وراجع تقدّم الطالب مع المعلّم.',
 sectors:'استكشف كيف تستخدم مدارس الخليل بيانات القطاعات في الأنشطة التعليمية.',
 lab:'قارن قراءات المدينة وتدرّب على تفسيرها في مختبر بيانات التعليم.',
 field:'طبّق مفاهيم الماء والطاقة على بيانات المدينة في نشاط ميداني مع المعلّم.'
};
const applyIdentity=(page,area,saved=false)=>{
  if(descriptions[area]&&!page.includes('name="description"'))page=page.replace('</head>','<meta name="description" content="'+descriptions[area]+'"></head>');
  const bundle=saved?'<style>'+skin+'</style><script>'+shell+'</script>':'<link rel="stylesheet" href="/district/shared.css"><script defer src="/district/shell.js"></script>';
  const icon=saved?'data:image/png;base64,'+readFileSync('madinati-tab-32.png').toString('base64'):'/favicon.ico?v=maydan';
 const branded=page.includes('rel="icon"')?page:page.replace('<head>','<head><link rel="icon" href="'+icon+'">');
 const html=branded.replace(/<html(?=[ >])/i,'<html data-surface="'+area+'"');
  return html.includes('</head>')?html.replace('</head>',()=>bundle+'</head>'):html.replace(/<body(?=[ >])/i,()=>bundle+'<body');
};
for(const [page,area] of Object.entries({'index':'school','review':'review','council':'council','education-v8':'lab','sectors':'sectors','energy-task':'field','water-field':'field'})){
 const path='/'+page+'.html';
 assets[path]=applyIdentity(assets[path],area);
}
assets['/education-offline.html']=applyIdentity(assets['/education-offline.html'],'lab',true);
if (existsSync('locales')) {
  for (const lang of ['en', 'uk']) assets['/locales/' + lang + '.json'] = read('locales/' + lang + '.json');
}

// Worker archives have no static asset binding. Store only metadata here and
// populate R2 on first access using the matching immutable GitHub release source.
const revision = process.env.EDUVERSE_ASSET_REVISION || '9b7e8f4872279e65bce46460e6006d6c1db443e4';
if (!/^[0-9a-f]{40}$/.test(revision)) throw Error('EDUVERSE_ASSET_REVISION must be a full commit SHA.');
const binaryAssets = {};
function binary(filename, source = filename) {
  const bytes = readFileSync(filename);
  binaryAssets['/' + filename] = {hash: hash(bytes), size: bytes.byteLength, source};
}
// This report ships with the Worker so its download matches the evidence in this release.
const reportPath='integration/RESULTS-ar.pdf';
binary(reportPath);
binary('district/school.jpg');
binaryAssets['/district/school.jpg'].inline=districtImage;
binaryAssets['/'+reportPath].inline=readFileSync(reportPath).toString('base64');
for (const name of ['favicon.ico','madinati-tab-32.png','city-lab-icon.png','link-cover-v2.png']) binary(name);
if (existsSync('social-preview.jpg')) binary('social-preview.jpg');
for (const folder of ['activity-images','experiment-report','experiment-report/en','experiment-report/uk']) {
  for (const name of readdirSync(folder).filter(n => /\.(jpg|pdf)$/.test(n))) binary(folder + '/' + name);
}

const server = ['hebron-rules.js','server/energy-follow-server.js','signals.js','reading-rules.js','server/storage-pages.js','server/practice-server.js','server/power-project-server.js','lab-rules.js','server/room-practice-server.js','server/sessions-server.js','server/extension-server.js','server/sector-inbox-server.js','city-service.js','server/recall-server.js','server/asset-server.js','server/server-access.js','server/water-hints-server.js','water-study-rules.js','server/water-study-server.js','integration/education-hub.js','server/server.mjs'];
server.unshift('district/room-server.js','progress-rules.js','server/progress-server.js');
const eduSchemas = JSON.parse(read('integration/contracts.json')).$defs;
const settings = {eduSchemas,
  teacherOwnerEmail: (process.env.TEACHER_OWNER_EMAIL || '').trim().toLowerCase(),
  assets, binaryAssets, assetRevision: revision
};
const definitions = Object.entries(settings).map(([name,value]) => 'const ' + name + '=' + JSON.stringify(value) + ';');
const contractRules=read('integration/contract-rules.js').split('export {')[0];
const {code} = await transform([...definitions,contractRules,...server.map(read)].join('\n'), {format: 'esm', target:'es2022', minify:true, charset:'utf8', legalComments:'inline'});
rmSync('dist',{recursive:true,force:true});
mkdirSync('dist/server',{recursive:true});
mkdirSync('dist/offline',{recursive:true});
writeFileSync('dist/offline/start.html',offlineDistrict);
writeFileSync('dist/offline/decision.html',labPage.replace('/* DECISION_JS */',()=>labCode));
writeFileSync('dist/offline/council.html',applyIdentity(offlineCouncil,'council',true));
writeFileSync('dist/offline/review.html',applyIdentity(offlineReview,'review',true));
// Tiny redirect for bookmarks from older offline packages.
writeFileSync('dist/offline/team.html','<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>الوكلاء</title><a href="review.html#live">الوكلاء وسجلّ التعاون</a><script>location.replace("review.html"+location.search+"#live")</script></html>');
writeFileSync('dist/offline/education-offline.html',assets['/education-offline.html']
 .replace('href="index.html#home" id="home"','href="start.html" id="home"')
 .replace("if(location.protocol!=='file:'&&!savedLesson){","if(!savedLesson){"));
cpSync('.openai','dist/.openai',{recursive:true});
writeFileSync('dist/server/index.js', code);
console.log('Worker:', Buffer.byteLength(code), 'bytes;', Object.keys(binaryAssets).length, 'binary assets served separately.');

// Export only URLs the Worker already serves. Never expose dist/server or dist/.openai.
for (const url of [...Object.keys(assets), ...Object.keys(binaryAssets)]) {
  const target = 'dist/public' + url;
  mkdirSync(dirname(target), {recursive: true});
  if (Object.hasOwn(assets, url)) writeFileSync(target, assets[url]);
  else cpSync(binaryAssets[url].source, target);
}
