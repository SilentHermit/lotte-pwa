// Run from the repository root: node tests/regression.cjs
const fs=require('node:fs'), assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8');
const ids=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],{
  value:'all',style:{},classList:{add(){},remove(){},toggle(){}},
  selectedOptions:[{textContent:'전체'}],querySelectorAll:()=>[],addEventListener(){},
  scrollIntoView(){},showModal(){this.open=true},close(){this.open=false}
}]));
const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
const messages=[],noop=()=>{};
const env={document:{getElementById:k=>ids[k]||null,addEventListener:noop,querySelectorAll:()=>[],querySelector:()=>({content:'4.3.0'})},
 window:{addEventListener:noop,scrollTo:noop},history:{pushState:noop},navigator:{onLine:true},
 localStorage:storage,sessionStorage:storage,crypto:require('node:crypto'),confirm:()=>true,alert:m=>messages.push(m),
 fetch:async url=>({ok:true,json:()=>JSON.parse(fs.readFileSync('data/'+url.split('/').pop(),'utf8'))}),
 assert,messages};
const tests=async()=>{
 await loadDrawStats();
 assert.equal(byId('drawHero').innerHTML.match(/rankBall/g).length,7);
 byId('lottoMode').value='uniform';byId('lottoCount').value='5';
 generateLotto();
 let lotto=loadArr(KEY.lotto);
 assert.equal(lotto.length,5);
 assert(byId('resultsLotto').innerHTML.includes(guideText('lotto',lotto[0])));
 openGuide('lotto',lotto[0].id);checkGuide();saveGuide();
 assert.equal(loadArr(KEY.lotto).filter(e=>e.bought).length,1);
 pensionSet();
 const set=loadArr(KEY.pension);
 assert.deepEqual(set.map(e=>e.group),[1,2,3,4,5]);
 assert.equal(new Set(set.map(e=>e.digits)).size,1);
 assert(byId('resultsPension').innerHTML.includes(set[0].digits));
 assert.throws(()=>parseLines('lotto','01 1 2 3 4 5',1));
 assert.throws(()=>parseLines('lotto','01 2 3 4 5 46',1));
 assert.throws(()=>parseLines('pension','6조 123456',1));
 editPurchase('pension');byId('mRound').value='1';
 byId('mText').value=['1조 012345','2조 012345','1조 012345'].join('\n');submitEntry();
 const paid=loadArr(KEY.pension).filter(e=>e.bought);
 assert.equal(paid.length,2);assert.equal(paid[0].digits,'012345');
 assert.equal(byId('scopeFilter').value,'paid');
 flagTicket('pension',paid[0].id,'reviewed');
 byId('winFilter').value='new';
 assert.equal(filterTickets('pension',loadArr(KEY.pension)).length,1);
 const row=parseLines('lotto','1) 06, 5, 4, 3, 2, 1',100);
 registerGames('lotto',row,nowISO(),'수동');
 readTicket('https://m.dhlottery.co.kr/?v=100q010203040506');
 assert(messages.at(-1).includes('이미'));
 assert.equal(loadArr(KEY.lotto).filter(e=>e.bought).length,2);
 assert.equal(byId('historyList').innerHTML.match(/details class="item"/g).length,2);
 byId('scopeFilter').value='sim';renderHistory();
 assert.equal(filterTickets('lotto',loadArr(KEY.lotto)).length,4);
 byId('slipMode').checked=true;renderHistory();assert(byId('historyList').innerHTML.includes('openGuide'));
 registerGames('lotto',[{round:1,nums:draws.lotto[0].numbers}],nowISO(),'수동');
 const win=loadArr(KEY.lotto)[0];
 assert.equal(result('lotto',win).label,'1등');
 flagTicket('lotto',win.id,'collected');
 assert(loadArr(KEY.lotto)[0].collected);
 assert.throws(()=>parseQR('https://invalid.example/?v=100q010203040506'));
 console.log('Regression checks passed');
};
new Function(...Object.keys(env),html.split('<script>')[1].split('</script>')[0]+';return ('+tests.toString()+')()')(...Object.values(env))
.catch(err=>{console.error(err);process.exitCode=1});
