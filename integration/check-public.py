from playwright.sync_api import sync_playwright
import os,json,pathlib,datetime,sys
url='https://madinati-city-learning-lab.wael2yasser3.chatgpt.site'
out=pathlib.Path(sys.argv[1])/'results'
out.mkdir(parents=True,exist_ok=True)
report={'site':url,'utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'tasks':[],'pages':[]}
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('BROWSER_EXECUTABLE'))
 p=b.new_page(viewport={'width':390,'height':844});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(15000)
 res=p.goto(url+'/');print(res.status,p.title())
 assert p.locator('.art img').evaluate('(e)=>e.naturalWidth')>900
 p.evaluate('document.fonts.ready')
 assert p.locator('.tile').count()==8
 assert p.locator('.front').is_visible()
 assert p.locator('.guideLink').count()==4
 assert p.locator('.frontMap .pin').count()==4
 assert p.locator('.tab[aria-current]').inner_text()=='الرئيسية'
 report['home_sections']=[a.get_attribute('href') for a in p.locator('.guideLink').all()]
 report['entry']=p.locator('script[src*="district"]').get_attribute('src')
 def shot(name):p.screenshot(path=str(out.parent/(name+'.png')),animations='disabled')
 shot('home')
 def click(s):p.locator('[data-do="'+s+'"]:visible').first.click()
 for k,v in [('energy','1'),('water','1.5'),('transportation','10'),('agriculture','27'),('waste','14'),('healthcare','2'),('emergency','2'),('market','27')]:
  click('pick:'+k);click('start');click('answer:0');click('next')
  p.locator('#dial').fill(v);click('check');click('answer:1');click('finish')
  p.wait_for_selector('.finish');assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  if k=='energy':shot('public-result')
  report['tasks'].append(k);click('home')
 click('teacher');click('calculator');p.select_option('#metric','water')
 assert '٢٥٪' in p.inner_text('#comparison');shot('water')
 click('home');p.locator('header .tools .round').click()
 assert p.locator('dialog .menuLink').count()==4
 report['menu']=p.locator('dialog .menuLink').all_inner_texts()
 p.keyboard.press('Escape')
 for path,sel in [('/review.html#live','#teamRun input'),('/council.html','h1'),('/sectors.html#institutions','#institutionChoice'),('/education-v8.html?lang=ar','#activity form'),('/sectors.html?lang=ar','h1'),('/index.html#lessons','#lessons h1'),('/review.html#student','#profiles'),('/index.html#city','#city-space h1'),('/water-field.html','form'),('/energy-task.html','form'),('/district.html#teacher','#hostButton')]:
  p.goto('about:blank');r=p.goto(url+path);print(path,r.status,p.title(),flush=True);assert r.ok
  p.locator(sel).first.wait_for(state='attached')
  if not path.startswith('/district.html'):
   p.locator('city-mast .brand').wait_for()
   assert 'مَيْدان' in p.locator('city-mast .brand').inner_text()
   assert p.locator('city-mast nav .tab').count()==4
   p.evaluate('document.fonts.ready')
   p.evaluate("Promise.allSettled(document.getAnimations().filter(a=>a.effect.getTiming().iterations===1 && a.effect.getTiming().duration<1200).map(a=>a.finished))")
   assert p.evaluate('document.fonts.check("16px Alex") && getComputedStyle(document.body).fontFamily.startsWith("Alex") && document.documentElement.scrollWidth<=innerWidth')
   if path.startswith('/sectors'):
    assert p.locator('.sector-token').count()==7
    p.locator('city-mast .tools .round').click()
    assert p.locator('city-mast dialog a').count()==4
    p.keyboard.press('Escape')
  if path=='/review.html#live':
   assert not p.locator('#proof').evaluate('e=>e.open')
   p.locator('#proof > summary').click()
   assert 'R15' in p.locator('#archiveName').inner_text()
   p.select_option('#channel','1')
   assert p.locator('#archiveName').inner_text()==p.locator('#channel option:checked').inner_text()
   report['shared_activity_and_history']=True
  if path=='/district.html#teacher':
   assert p.locator('.classTools a').count()>=5
  report['pages'].append(path)
 for old,new in [('/index.html#home','district.html'),('/index.html#teaching','district.html#teacher'),('/index.html#institutionRoutes','sectors.html#institutions')]:
  p.goto('about:blank');p.goto(url+old);p.wait_for_url('**/'+new)
  report.setdefault('legacy_routes',{})[old]=new
 p.goto(url+'/index.html#lessons');p.locator('city-mast .brand').click()
 p.locator('.front').wait_for()
 assert p.locator('.front [data-do="journal"]').is_visible()
 p.locator('.tab[data-do="home"]').click()
 assert p.locator('.tab[data-do="home"]').get_attribute('aria-current')=='location'
 p.locator('.tile').first.click()
 p.go_back();p.locator('.guide').wait_for()
 report['logo_progress_and_back']=True
 p.locator('.tab[data-do=landing]').click()
 p.locator('.siteLanguage').select_option('en')
 assert ' '.join(p.locator('.front h1').inner_text().split())=='Your city. Your classroom. Your future.'
 assert p.locator('header .brand').inner_text()=='MAYDAN'
 click('pick:energy');click('start');click('answer:0');click('next')
 p.locator('#dial').fill('1')
 for lang in ('ar','en','uk'):
  p.select_option('.siteLanguage',lang)
  assert p.locator('#dial').input_value()=='1'
  assert p.locator('html').get_attribute('dir')==('rtl' if lang=='ar' else 'ltr')
 p.goto(url+'/index.html#lessons')
 p.locator('html[lang=uk]').wait_for(state='attached')
 langs=p.locator('city-mast .language-picker select').locator('option').evaluate_all('xs=>xs.map(x=>x.value)')
 assert langs==['ar','en','uk']
 p.locator('city-mast .language-picker select').select_option('en')
 p.locator('html[lang=en]').wait_for(state='attached')
 p.locator('city-mast .language-picker select').select_option('ar')
 p.locator('html[lang=ar]').wait_for(state='attached')
 report['lesson_languages']=langs;report['mission_languages']=['ar','en','uk'];report['retained_input']=True
 report['shared_header_and_font']=True
 print('errors',errors[:3]);assert not errors
 report['browser']=b.version;report['width']=390;report['calculator']='passed';report['anonymous_only']=True;report['page_errors']=errors
 (out/'public.json').write_text(json.dumps(report,indent=2))
 b.close()
