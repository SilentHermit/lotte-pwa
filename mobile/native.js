import {Capacitor} from '@capacitor/core';
import {Filesystem,Directory} from '@capacitor/filesystem';
import {Share} from '@capacitor/share';
import {App} from '@capacitor/app';

if(Capacitor.isNativePlatform()){
  App.addListener('backButton',({canGoBack})=>{
    const modal=document.querySelector('dialog[open]');
    if(modal)modal.close();
    else if(canGoBack)history.back();
    else if(location.hash!=='#home')window.setView('home',{push:false});
    else App.minimizeApp();
  });
  const directory=Directory.Cache;
  async function send(blob,ext){
    if(!['json','png'].includes(ext))throw Error('Unsupported format');
    const path='ledger-'+crypto.randomUUID()+'.'+ext;
    const data=await new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result.split(',')[1]);
      reader.onerror=()=>reject(reader.error);
      reader.readAsDataURL(blob);
    });
    try{
      const {uri}=await Filesystem.writeFile({path,directory,data});
      await Share.share({files:[uri],title:'내 복권 가계부',dialogTitle:'파일을 저장할 앱 선택'});
    }catch(err){
      alert('공유가 취소되었거나 실패했습니다. 저장 위치를 확인하세요.');
    }
  }
  // Android receivers may open files after the chooser returns. Remove old exports on next start.
  Filesystem.readdir({directory,path:''}).then(({files})=>Promise.allSettled(files
    .filter(f=>/^ledger-[a-f0-9-]+\.(png|json)$/.test(f.name)&&Date.now()-f.mtime>3600000)
    .map(f=>Filesystem.deleteFile({directory,path:f.name})))).catch(()=>{});
  window.ledgerNative={send,credits:__CREDITS__};
}
