(()=>{
  'use strict';
  const SESSION_KEY='nhw-radar-unlocked-v1';
  const PASSWORD_SHA256='fef4f0b3fb40f6349bc7c42b4e9d2b22ccb086866010f834f263823c08f3ec80';
  async function sha256(value){
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
    return Array.from(new Uint8Array(bytes),byte=>byte.toString(16).padStart(2,'0')).join('');
  }
  function unlock(){
    document.body.classList.replace('radar-locked','radar-unlocked');
    document.documentElement.lang='zh-CN';
    document.title='Research OS | 聂何望';
    try{sessionStorage.setItem(SESSION_KEY,'1')}catch(_){}
    const script=document.createElement('script');
    script.src='https://accounts.google.com/gsi/client';
    script.async=true;
    document.head.append(script);
    document.querySelector('.brand').focus({preventScroll:true});
  }
  function lock(){try{sessionStorage.removeItem(SESSION_KEY)}catch(_){};location.reload()}
  function init(){
    try{if(sessionStorage.getItem(SESSION_KEY)==='1'){unlock();return}}catch(_){}
    const byId=id=>document.getElementById(id);
    const form=byId('gateForm'),input=byId('gatePassword'),error=byId('gateError'),language=byId('gateLanguage');
    let english=false;
    try{english=localStorage.getItem('hewang-homepage-lang-v3')==='en'}catch(_){}
    function renderLanguage(){
      document.documentElement.lang=english?'en':'zh-CN';
      document.title=english?'Research OS | Hewang Nie':'Research OS | 聂何望';
      byId('gateTitle').textContent=english?'Personal research workspace':'个人科研工作区';
      byId('gateDescription').textContent=english?
        'This Chinese-language workspace is for the site owner. The password unlocks this page. Access to Google Drive requires separate authorization from the account holder.':
        '此工作区供站主使用。密码用于解锁本页，访问 Google Drive 中的材料还需由账户持有人单独授权。';
      byId('gateSubmit').textContent=english?'Enter workspace':'进入工作区';
      byId('gateBack').textContent=english?'← Back to homepage':'← 返回个人主页';
      byId('gateBack').href=english?'index.html#hero-en':'index.html#hero-zh';
      input.placeholder=english?'Password':'访问密码';
      input.setAttribute('aria-label',input.placeholder);
      language.textContent=english?'中文':'English';
      language.lang=english?'zh-CN':'en';
      input.removeAttribute('aria-invalid');
      error.textContent='';
    }
    renderLanguage();
    language.hidden=form.hidden=false;
    language.onclick=()=>{english=!english;renderLanguage()};
    input.oninput=()=>{error.textContent='';input.removeAttribute('aria-invalid')};
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      try{
        if(await sha256(input.value)===PASSWORD_SHA256){input.value='';unlock();return}
        error.textContent=english?'Incorrect password.':'密码不正确';
        input.setAttribute('aria-invalid','true');
        input.select();
        input.focus();
      }catch(_){
        error.textContent=english?'Open this page over HTTPS to unlock the workspace.':'请通过 HTTPS 打开此页再解锁工作区。';
      }
    });
  }
  window.NHW_LOCK_RADAR=lock;
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
