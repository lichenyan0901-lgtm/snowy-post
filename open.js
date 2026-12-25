(async function(){
 const status=document.getElementById('status'),retry=document.getElementById('retry'),line=document.getElementById('line')
 function warn(msg,again=true){
  status.textContent=msg;line.parentNode.hidden=true;retry.hidden=!again;retry.onclick=()=>location.reload()
 }
 addEventListener('hashchange',()=>location.reload())
 const part=location.hash.match(/^#([a-f0-9]{64})(?![a-f0-9])/i)
 if(!part)return warn('这封信需要完整链接才能打开。请复制整条链接，保留 # 和后面的所有字符，再用浏览器打开。',false)
 if(!window.crypto||!crypto.subtle)return warn('请复制完整链接，用 Safari 或 Chrome 打开这封信。',false)
 let keyOK=false
 try{
  const key=await crypto.subtle.importKey('raw',new Uint8Array(part[1].match(/../g).map(x=>parseInt(x,16))),'AES-GCM',false,['decrypt'])
  const unlock=async file=>{
   for(let i=0;i<3;i++){
    const ctrl=new AbortController(),tm=setTimeout(()=>ctrl.abort(),30000)
    try{
     const r=await fetch('./'+file,{credentials:'omit',referrerPolicy:'no-referrer',signal:ctrl.signal,cache:i?'reload':'default'})
     if(!r.ok)throw Error('http')
     const raw=await r.arrayBuffer()
     return await crypto.subtle.decrypt({name:'AES-GCM',iv:raw.slice(0,12)},key,raw.slice(12))
    }catch(e){if(i===2||e.name==='OperationError')throw e;await new Promise(r=>setTimeout(r,600*(i+1)))}
    finally{clearTimeout(tm)}
   }
  }
  const {tpl,entries}=JSON.parse(new TextDecoder().decode(await unlock('post.bin')))
  keyOK=true
  const assets={},total=entries.reduce((sum,e)=>sum+e.size,0)
  let done=0
  async function load(){
   while(entries.length){
    const {name,fn,mime,size}=entries.shift()
    const url=URL.createObjectURL(new Blob([await unlock(fn)],{type:mime}))
    assets[name]=url
    if(name==='mimi'||name==='desk'){
     const image=new Image();image.src=url;await image.decode()
    }
    done+=size;line.style.width=Math.round(100*done/total)+'%'
   }
  }
  await Promise.all([load(),load(),load(),load(),load(),load()])
  const musicURL=assets.music;delete assets.music
  const html=tpl.replace('@@music',musicURL).replace('@@photos',JSON.stringify(assets))
  const doc=new DOMParser().parseFromString(html,'text/html'),src=doc.querySelector('script')
  const script=document.createElement('script');script.textContent=src.textContent;src.remove()
  document.head.append(doc.querySelector('style'))
  document.body.append(...Array.from(doc.body.childNodes))
  document.body.append(script)
  if(!document.getElementById('start').onclick)throw Error('init')
  document.title=doc.title
  document.getElementById('waiting').remove()
  document.getElementById('gate').remove()
 }catch(e){
  warn(!keyOK&&e.name==='OperationError'?'这条链接似乎不对。请从原消息复制完整链接，包括 # 后的内容。':'来信还没能打开，请检查网络后重试。也可以复制完整链接，用 Safari 或 Chrome 打开。')
 }
})()
