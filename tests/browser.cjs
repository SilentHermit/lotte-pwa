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
   if(name==='index.html'||name==='jsQR.js')return r.fulfill({path:name});
   if(['lotto.json','pension.json'].includes(name))return r.fulfill({path:'data/'+name,headers:{'access-control-allow-origin':'*'}});
   return r.abort();
 });
 const go=v=>p.evaluate(v=>setView(v),v);
 await p.goto('https://app.test/index.html');
 await p.waitForSelector('#drawHero .rankBall');
 assert.equal(await p.locator('#drawHero .rankBall').count(),7);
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
 assert.deepEqual(errors,[]);
 console.log('Passed');
 } finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
