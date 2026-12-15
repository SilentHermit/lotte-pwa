// Run in mobile/ after npm install. Generated project is disposable.
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {buildSync} from 'esbuild';
import assert from 'node:assert/strict';

const read=p=>fs.readFileSync(p,'utf8');
const write=(p,s)=>fs.writeFileSync(p,s);
const appId='io.github.silenthermit.ticketledger';
const appName='내 복권 가계부';
const config={appId,appName,webDir:'www',android:{allowMixedContent:false},server:{androidScheme:'https'}};
write('capacitor.config.json',JSON.stringify(config,null,2));
fs.mkdirSync('www/data',{recursive:true});
for(const file of ['index.html','jsQR.js','data/lotto.json','data/pension.json']){
  fs.copyFileSync('../'+file,'www/'+file);
}
const html=read('www/index.html');
assert(!/<a\s+[^>]*href|serviceWorker\.register|구매 도우미|직접 입력하고 결제/.test(html));
assert(html.includes('개인정보 처리방침')&&html.includes('native.js'));
let credits=read('../jsQR-LICENSE.txt');
for(const mod of ['app','core','android','filesystem','share']){
  const dir='node_modules/@capacitor/'+mod+'/';
  const license=fs.readdirSync(dir).find(f=>/^license(\.\w+)?$/i.test(f));
  credits+='\n\n@capacitor/'+mod+'\n'+(license?read(dir+license):'Ionic · MIT · github.com/ionic-team/capacitor');
}
buildSync({entryPoints:['native.js'],bundle:true,format:'iife',outfile:'www/native.js',define:{__CREDITS__:JSON.stringify(credits)}});
const cap=(...args)=>execFileSync('node_modules/.bin/cap',args,{stdio:'inherit'});
if(!fs.existsSync('android'))cap('add','android');
const base='android/app/src/main/';
const file=base+'AndroidManifest.xml';
let xml=read(file).replace('android:allowBackup="true"','android:allowBackup="false"');
if(!xml.includes('android.permission.CAMERA'))xml=xml.replace('</manifest>','<uses-permission android:name="android.permission.CAMERA" /><uses-feature android:name="android.hardware.camera" android:required="false" /></manifest>');
if(!xml.includes('android:usesCleartextTraffic'))xml=xml.replace('<application','<application android:usesCleartextTraffic="false"');
assert(xml.includes('android:allowBackup="false"'));
xml=xml.replaceAll('@mipmap/ic_launcher_round','@drawable/ledger_mark').replaceAll('@mipmap/ic_launcher','@drawable/ledger_mark');
write(file,xml);
write(base+'res/drawable/ledger_mark.xml','<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108"><path android:fillColor="#112545" android:pathData="M0,0h108v108h-108z"/><path android:fillColor="#78DBCA" android:pathData="M23,32h62v16a6,6 0,0 0,0 12v16h-62v-16a6,6 0,0 0,0 -12z"/><path android:strokeColor="#112545" android:strokeWidth="5" android:fillColor="@android:color/transparent" android:pathData="M37,52l10,10l22,-20"/></vector>');
const gradle='android/app/build.gradle';
const code=Number(process.env.BUILD_NUMBER||1);
assert(Number.isSafeInteger(code)&&code>0&&code<2100000000);
write(gradle,read(gradle).replace(/versionCode\s+\d+/,'versionCode '+code).replace(/versionName\s+"[^"]+"/,'versionName "1.0.0"'));
cap('sync','android');
