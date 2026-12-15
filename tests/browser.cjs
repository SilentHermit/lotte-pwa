// Run at repository root with Node.js and Playwright (Chromium).
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try {
 const p=await browser.newPage({serviceWorkers:'block',viewport:{width:375,height:812}});
 p.setDefaultTimeout(8000);
 const errors=[],messages=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 p.on('dialog',async d=>{messages.push(d.message());await d.accept()});
 await p.route('**/*',r=>{
   const name=new URL(r.request().url()).pathname.split('/').pop();
   if(name==='native.js')return fs.existsSync('mobile/www/native.js')?r.fulfill({path:'mobile/www/native.js'}):r.fulfill({body:'',contentType:'application/javascript'});
   if(name==='index.html'||name==='jsQR.js')return r.fulfill({path:name});
   if(['lotto.json','pension.json'].includes(name))return r.fulfill({path:'data/'+name,headers:{'access-control-allow-origin':'*'}});
   return r.abort();
 });
 const go=v=>p.evaluate(v=>setView(v),v);
 await p.goto('https://app.test/index.html');
 await p.waitForSelector('#drawHero .rankBall');
 assert.equal(await p.locator('#drawHero .rankBall').count(),7);
 assert.equal(await p.locator('a[href]').count(),0);
 assert.equal(await p.locator('#viewSettings summary').filter({hasText:'개인정보 처리방침'}).count(),1);
 await go('lotto');
 await p.selectOption('#lottoMode','uniform');
 await p.fill('#lottoCount','5');
 await p.click('[onclick="generateLotto()"]');
 assert.equal(await p.locator('#resultsLotto strong').count(),5);
 await p.click('#resultsLotto .analysis button');
 await p.click('#guideCheck');await p.click('#guideSave');await p.click('#guide .iconBtn');
 await go('pension');await p.click('[onclick="pensionSet()"]');
 assert.equal(new Set(await p.locator('#resultsPension strong').allTextContents()).size,1);
 assert.equal(await p.locator('#resultsPension strong').count(),5);
 await go('home');await p.click('#viewHome [onclick^="editPurchase"]');
 await p.selectOption('#mType','pension');
 await p.fill('#mText','1조 012345\n2조 012345\n1조 012345');
 await p.fill('#mRound','1');
 await p.click('#purchase .primary');
 assert.equal(await p.inputValue('#scopeFilter'),'paid');
 assert.equal(await p.locator('#historyList .itemTitle').count(),2);
 await p.locator('[onclick^="flagTicket"]').first().click();
 assert.equal(await p.evaluate(()=>loadArr(KEY.pension).filter(e=>e.reviewed).length),1);
 await go('home');await p.click('#viewHome [onclick^="editPurchase"]');
 await p.click('#pickBox summary');
 for(let i=0;i<6;i++)await p.locator('#pick button').nth(i).click();
 assert.equal(await p.inputValue('#mText'),'1 2 3 4 5 6');
 await p.fill('#mRound','100');
 await p.click('#purchase .primary');
 await p.evaluate(()=>readTicket('https://m.dhlottery.co.kr/?v=100q010203040506'));
 assert(messages.at(-1).includes('이미'));
 assert.equal(await p.evaluate(()=>loadArr(KEY.lotto).filter(e=>e.bought).length),2);
 assert.equal(await p.locator('#historyList details.item').count(),2);
 await p.selectOption('#scopeFilter','sim');
 assert.equal(await p.locator('#historyList .itemTitle').count(),4);
 await p.check('#slipMode');await p.locator('.receipt button').first().click();
 assert(await p.isVisible('#guide'));
 await p.evaluate(()=>byId('guide').close());
 await go('settings');
 assert(await p.locator('#copies option').count()>0);
 await p.click('[onclick="askSecret()"]');
 const pw='temporary-passcode';
 await p.fill('#pass1',pw);await p.fill('#pass2',pw);
 const download=p.waitForEvent('download');
 await p.click('#secretOK');
 const file=await (await download).path();
 const encrypted=JSON.parse(fs.readFileSync(file,'utf8'));
 assert.equal(encrypted.format,'lotto-aesgcm-v1');assert(!encrypted.lotto);
 await p.setInputFiles('#importFile',{name:'backup.json',mimeType:'application/json',buffer:fs.readFileSync(file)});
 await p.fill('#pass1',pw);await p.click('#secretOK');
 await p.waitForSelector('#secret',{state:'hidden'});
 assert(messages.at(-1).includes('가져오기 완료'));
 await p.fill('#limitInput','1000');
 await p.click('[onclick="saveLimit()"]');
 await go('home');assert((await p.innerText('#notifications')).includes('100%'));
 assert.equal(await p.locator('#bestBalls .rankBall').count(),5);
 assert.deepEqual(await p.locator('.dock button').allTextContents(),['홈','번호 생성','내 복권','분석','설정']);
 await go('settings');
 await p.selectOption('#skin','dark');await p.selectOption('#typeSize','20');
 await p.reload();await p.waitForSelector('#skin');
 assert.deepEqual(await p.evaluate(()=>[document.documentElement.dataset.theme,getComputedStyle(document.documentElement).fontSize]),['dark','20px']);
 await p.selectOption('#skin','light');
 assert.equal(await p.getAttribute('html','data-theme'),'light');
 for(const width of [320,390,1024]){
   await p.setViewportSize({width,height:800});
   for(const tab of ['home','lotto','pension','history','stats','settings']){
     await go(tab);
     if(tab==='stats')await p.evaluate(()=>document.querySelectorAll('#viewStats details.lab').forEach(el=>el.open=true));
     const extra=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
     assert(extra<=1,tab+' '+width+' overflow '+extra);
     assert.equal(await p.locator('.dock [aria-current="page"]').count(),1);
   }
 }
 await go('home');await p.click('.quick button:nth-child(2)');assert(await p.isVisible('#viewPension'));
 assert.deepEqual(errors,[]);
 console.log('Passed');
 } finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
