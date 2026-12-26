// 密码门。真正的程序在 app.bin 里，是密文；密码只在这台设备上用来算出密钥，不会发送出去。
if(self!==top){document.documentElement.remove();throw Error('不允许嵌入其他网页')}
const app=document.getElementById('app'),DB='desk-gate '+new URL('.',location.href).pathname
const hex=b=>[...b].map(x=>x.toString(16).padStart(2,'0')).join('')
function kv(mode,fn){return new Promise((ok,no)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onerror=()=>no(r.error);r.onsuccess=()=>{const t=r.result.transaction('k',mode),q=fn(t.objectStore('k'));t.oncomplete=()=>{r.result.close();ok(q.result)};t.onerror=t.onabort=()=>no(t.error)}})}
// 文件格式：盐 16 字节、迭代次数 4 字节、随机数 12 字节、密文
async function load(){
  const r=await fetch('./app.bin',{cache:'no-cache'});if(!r.ok)throw Error('文件没有加载完整')
  const b=new Uint8Array(await r.arrayBuffer())
  return {salt:b.slice(0,16),n:new DataView(b.buffer).getUint32(16),iv:b.slice(20,32),ct:b.slice(32)}
}
async function derive(pass,f){
  const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass.normalize('NFKC')),'PBKDF2',false,['deriveKey'])
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:f.salt,iterations:f.n},k,{name:'AES-GCM',length:256},false,['decrypt'])
}
async function open(key,f){
  const z=await crypto.subtle.decrypt({name:'AES-GCM',iv:f.iv},key,f.ct)
  return JSON.parse(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).text())
}
async function run(x,pass){
  globalThis.__desk={code:x.code,pass}
  const u=URL.createObjectURL(new Blob([x.js],{type:'text/javascript'}))
  try{await import(u)}finally{URL.revokeObjectURL(u)}
}
function form(f){
  app.innerHTML='<section class="gate"><h1>请输入密码</h1><form><label class="field"><span>访问密码</span><input type="password" autocomplete="current-password" required></label><p class="err" role="alert"></p><button class="primary">进入</button></form></section>'
  const i=app.querySelector('input'),e=app.querySelector('.err'),b=app.querySelector('button')
  app.querySelector('form').onsubmit=async ev=>{
    ev.preventDefault();b.disabled=true;b.textContent='正在验证…';e.textContent=''
    let key,x
    try{key=await derive(i.value,f);x=await open(key,f)}catch{e.textContent='密码不对';b.disabled=false;b.textContent='进入';return}
    // 只保存不能导出的密钥，不保存密码
    try{await kv('readwrite',s=>s.put({salt:hex(f.salt),key},'key'))}catch{}
    const p=i.value;i.value='';await run(x,p)
  }
}
try{
  if(!globalThis.crypto?.subtle)throw Error('这个浏览器不支持解密，请更新系统，用 Safari 或 Chrome 打开')
  const f=await load();let s,x
  try{s=await kv('readonly',o=>o.get('key'))}catch{}
  if(s?.salt===hex(f.salt))try{x=await open(s.key,f)}catch{}
  if(x)await run(x);else form(f)
}catch(e){app.innerHTML='<section class="gate"><h1>打不开</h1><p class="err"></p></section>';app.querySelector('.err').textContent=e.message}
