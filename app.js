
const tools=['螺絲起子組','折疊鋸','鐵鎚','電鑽','砂輪機','刻模機','修邊機'],qty=[5,5,5,3,2,2,3],desc=['多種起子頭，適合螺絲拆裝與模型組裝。','可收折鋸刃，適合木材與模型材料切割。','適合木作釘合、敲擊及零件組裝。','適合木材、塑膠鑽孔與螺絲鎖附。','適合金屬切割、研磨及表面處理。','適合模型雕刻、局部研磨與細節修整。','適合木材邊緣修整、倒角及溝槽加工。']
const paths=['M3 10l9-7 9 7v11h-6v-7H9v7H3z','M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z','M4 5h16v16H4z M8 3v4m8-4v4M4 10h16m-12 5 3 3 5-5','M12 3 2 21h20z M12 10v4m0 3v.2','M3 6h18M3 12h18M3 18h18','M5 12h14M12 5v14','M5 5l14 14M19 5 5 19','M5 19 19 5M6 5h13v13','M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 7v5l4 2','M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M9 9a3 3 0 1 1 4 3q-1 0-1 2m0 3v.1','M4 6h16M4 18h16M8 3v6m8 6v6','M7 8a5 5 0 1 0 10 0 5 5 0 1 0-10 0M3 22a9 7 0 0 1 18 0','M4 12h16m-6-6 6 6-6 6','M5 12h14']
const icon=i=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[i]}"/></svg>`
const modal=document.getElementById("modal"),$=s=>document.querySelector(s),M=60000,H=60*M,DAY=24*H,pad=x=>String(x).padStart(2,'0'),dt=t=>new Date(t+8*H),day=t=>Math.floor((t+8*H)/DAY)*DAY-8*H,date=t=>`${dt(t).getUTCMonth()+1}/${dt(t).getUTCDate()}`,time=t=>pad(dt(t).getUTCHours())+':'+pad(dt(t).getUTCMinutes()),span=r=>date(r.s)+'　'+time(r.s)+'–'+time(r.e)
let db,user='',page=0,cart=[],filter=0,query='',only=false,tab=0,now,chosen,start,end,mode='',timer,offline=false
const active=r=>!r.done,mine=()=>db.rows.filter(r=>r.u===user),live=()=>mine().filter(active),held=()=>live().filter(r=>r.t),points=()=>mine().filter(r=>r.pen),avail=i=>qty[i]-db.rows.filter(r=>active(r)&&r.i===i&&r.t).length
function rentalStatus(r){return r.done||(r.t?(now>r.e+15*M?'逾時未還':now>=r.e?'歸還緩衝中':r.e-now<=15*M?'即將到期':'借用中'):now<r.s-15*M?'待取用':r.wait?'等待歸還':'可取用')}
function lock(){if(offline)return '尚未連線，暫時無法預約。';return db.locks[user]?'請將手上的工具全部歸還後，再新增預約。':held().some(r=>r.pen)?'請先歸還逾時工具。':live().length>=4?'已達 4 筆上限，請先取消或完成一筆租借。':''}
function issue(s,e){
if(lock())return lock()
if(!cart.length||cart.length>2||live().length+cart.length>4)return '超過可預約件數'
if(s<now||s<day(now)||s>=day(now)+7*DAY)return '此時段已過期'
if(e<=s||e-s>4*H)return '請選擇 1–4 小時'
for(let t=s;t<e;t+=H){
let overlap=r=>active(r)&&r.s<t+H&&r.e>t
if(mine().filter(overlap).length+cart.length>2)return '同時段最多借 2 件'
for(let i of cart)if(db.rows.filter(r=>r.i===i&&overlap(r)).length+cart.filter(x=>x===i).length>qty[i])return tools[i]+' 庫存不足'
}return ''}
const btn=(label,act,cl='',disabled=false,title='')=>`<button class="${cl}" onclick="${act}" ${disabled?'disabled':''} ${title?'title="'+title+'" aria-label="'+title+'"':''}>${label}</button>`
const pic=i=>`<span role="img" aria-label="${tools[i]}" class="photo" style="background-position:${i%3*50}% ${Math.floor(i/3)*50}%"></span>`
const names=['首頁總覽','工具預約','我的租借','違規紀錄'],cat=i=>i<3?'手工具':'電動工具'
function menu(){document.body.classList.toggle(innerWidth<=900?'open':'closed')}
function go(n,t=0){closePop();page=n;tab=t;filter=0;query='';only=false;document.body.classList.remove('open');render();scrollTo(0,0)}
function toast(s){let el=modal.open?$('#msg'):$('#toast');el.textContent=s;clearTimeout(timer);timer=setTimeout(()=>el.textContent='',3200)}
function pop(title,html,m=''){mode=m;modal.innerHTML=`<div class="bar"><h2>${title}</h2>${btn(icon(6),'closePop()','round',false,'關閉')}</div>${html}<div id="msg" role="status" class="danger"></div>`;if(!modal.open)modal.showModal()}
function closePop(){modal.close();mode=''}
function render(){
sync()
$('aside').innerHTML=`<div class="brand"><i class="sun"></i><div>北科大工具租借<small>NTUT TOOLS</small></div></div><div class="label">功能選單</div>`+names.map((x,i)=>btn(icon(i)+x,'go('+i+')','nav '+(i===page?'on':''))).join('')+`<div class="push"></div>`+btn(icon(9)+'租借規則','rules()','nav')+btn(`<span class="avatar">${icon(11)}</span><span>${user}<small>登出</small></span>${icon(7)}`,'logout()','account')
$('main').innerHTML=`<header class="bar"><div class="row">${btn(icon(4),'menu()','plain',false,'切換導覽列')}<b>${names[page]}</b></div><div class="row">${btn(icon(8)+date(now)+' '+time(now),'refresh()','plain',false,'重新整理')}${btn(icon(11),'logout()','round mobile',false,'登出')}</div></header>${offline?'<div class="notice">連線中斷，目前為上次同步的資料。請點擊時間重新整理。</div>':''}`+(page===0?hero():`<h1>${names[page]}</h1>`)+(page<2?catalog():page===2?rentals():historyView())
if(page<2)cards()
}
function hero(){
let order=['逾時未還','歸還緩衝中','可取用','即將到期','等待歸還','借用中','待取用'],r=live().sort((a,b)=>order.indexOf(rentalStatus(a))-order.indexOf(rentalStatus(b))||a.s-b.s)[0],n=live().length
return `<section class="hero"><div><span class="pill"><i class="dot"></i> ${r?rentalStatus(r):'可以預約'}</span><h1>${r?tools[r.i]+'・'+(r.t?rentalStatus(r):rentalStatus(r)==='可取用'?'現在可取用':rentalStatus(r)):'今天想借什麼工具？'}</h1><div class="sub">${r?span(r)+'<br>'+detail(r):'從下方選擇工具，預約未來 7 天的時段。'}</div><div class="actions">${r?btn('查看驗證碼'+icon(7),`codes(['${r.c}'])`,'dark'):btn('新增預約'+icon(5),'go(1)','dark')}${btn(r?'我的租借':'租借規則',r?'go(2,'+Number(!!r.t)+')':'rules()','plain')}</div><div class="metrics"><span>借用中<b>${held().length} / 2</b></span><span>待取用<b>${n-held().length}</b></span><span>違規點數<b>${points().length}</b></span></div></div>
<div class="meter"><svg viewBox="0 0 300 202"><g transform="translate(150 138)">${Array.from({length:61},(_,i)=>`<path transform="rotate(${i*4-120})" d="M0 -${i%5?89:76}V-111" stroke="#fff" stroke-width="1.7"/>`).join('')}<path d="M-109.12 63A126 126 0 1 1 109.12 63" fill="none" stroke="#c7d3cb" stroke-width="7" stroke-linecap="round"/><path d="M-109.12 63A126 126 0 1 1 109.12 63" fill="none" stroke="#232724" stroke-width="7" stroke-linecap="round" pathLength="4" stroke-dasharray="${n} 5"/><circle transform="rotate(${n*60-120})" cy="-126" r="10" fill="#e6fc80" stroke="#222" stroke-width="3"/></g></svg><div><b>${n}<em> / 4</em></b><small>有效預約</small></div></div></section>`}

function catalog(){return `${lock()?'<div class="notice warn">'+lock()+'</div>':''}<div class="bar section"><h2>${page?'選擇工具':'工具即時庫存'} <small>7 種 · 25 件</small></h2><div class="filters">${['全部','手工具','電動工具'].map((x,i)=>btn(x,'filter='+i+';render()',filter===i?'on':'')).join('')}</div></div>${page?`<div class="row search"><input type="search" placeholder="搜尋工具名稱" aria-label="搜尋工具" oninput="query=this.value;cards()"><label><input type="checkbox" onchange="only=this.checked;cards()" ${only?'checked':''}> 只看有庫存</label></div><p class="sub" style="margin:12px 0">目前無庫存的工具也可以預約未來時段。</p>`:''}<div class="grid" id="cards"></div><div id="cart"></div>`}
function cards(){
let input=$('input[type=search]');if(input&&input.value!==query)input.value=query
$('#cards').innerHTML=tools.map((x,i)=>{
let a=avail(i),n=cart.filter(v=>v===i).length,disable=!!lock()||cart.length>=2||cart.length+live().length>=4
if(filter&&filter!==(i<3?1:2)||only&&!a||!x.includes(query.trim()))return ''
return `<article class="card ${n?'chosen':''}"><div class="bar"><span class="pill">${cat(i)}</span><small>${a?'':'全數借出'}</small></div>${btn(pic(i),'info('+i+')','picture',false,'查看'+x)}<h3>${x}</h3><p>${desc[i]}</p><div class="bar"><span class="counts"><b>${a}</b> / ${qty[i]} 可用</span>${n?`<div class="step">${btn(icon(13),'add('+i+',-1)','',false,'移除'+x)}${n}${btn(icon(5),'add('+i+',1)','accent',disable,'增加'+x)}</div>`:btn(icon(5),'add('+i+',1)','round',disable,'加入'+x)}</div></article>`}).join('')||'<p>沒有符合條件的工具</p>'
$('#cart').innerHTML=cart.length?`<div class="bar basket"><button class="round" onclick="cart=[];cards()" aria-label="清空已選工具">×</button><span>已選 ${cart.length} / 2　${cart.map(i=>tools[i]).join('、')}</span>${btn('選擇時段'+icon(12),'schedule(true)','accent',!!lock())}</div>`:''
}
function add(i,n){if(n<0)cart.splice(cart.indexOf(i),1);else if(!lock()&&cart.length<2&&cart.length+live().length<4)cart.push(i);closePop();cards()}
function info(i){pop(tools[i],pic(i)+`<span class="pill">${cat(i)}</span><p>${desc[i]}</p><p>即時庫存　${avail(i)} / ${qty[i]} 件</p><small>實際可預約數量依所選日期與時段為準。</small><div class="actions">${btn('加入預約','add('+i+',1)','dark wide',!!lock()||cart.length>=2||cart.length+live().length>=4)}</div>`)}
function schedule(reset=false){
sync();if(reset){chosen=day(now);start=end=0}
let days=Array.from({length:7},(_,i)=>day(now)+i*DAY),hours=Array.from({length:14},(_,i)=>chosen+(8+i)*H)
let reasons=[...new Set(hours.map(h=>issue(h,h+H)).filter(Boolean))]
pop('選擇預約時段',`<p>${cart.map(i=>tools[i]).join('、')} · ${cart.length} 件</p><b>01　預約日期</b><div class="days">${days.map((d,i)=>btn((i?'週'+'日一二三四五六'[dt(d).getUTCDay()]:'今天')+'<br>'+date(d),'chosen='+d+';start=end=0;schedule()',chosen===d?'dark':'')).join('')}</div><b>02　選擇起始小時與最後一小時</b><div class="sub">每格 1 小時，最多連選 4 格。再點起始格可清除。</div><div class="hours">${hours.map(h=>btn(time(h),'selectHour('+h+')',h>=start&&h<end?'sel':'',!!issue(h,h+H),issue(h,h+H))).join('')}</div>${reasons.length?'<small>灰色時段　'+reasons.join('、')+'</small>':''}<div class="notice">${start?span({s:start,e:end})+'　共 '+(end-start)/H+' 小時':'請選擇可用時段'}</div>${btn('下一步，確認預約','review()','dark wide',!start||!!issue(start,end))}`,'schedule')}
function selectHour(h){if(h===start){start=end=0}else if(!start||h<start){start=h;end=h+H}else{let reason=issue(start,h+H);if(reason)return toast(reason);end=h+H}schedule()}
function review(){pop('確認預約',`<div class="box"><h3>${cart.map(i=>tools[i]).join('、')}</h3><p>${span({s:start,e:end})}　共 ${(end-start)/H} 小時</p>可取用　${time(start-15*M)}–${time(start+15*M)}<br>應歸還　${time(end)}<br>最晚免罰歸還　${time(end+15*M)}</div><p>將建立 ${cart.length} 筆預約。逾時未取或逾時未還，每件記違規 1 點。</p><div class="actions">${btn('返回修改','schedule()')}${btn('確認預約','book()','dark grow')}</div>`)}
function detail(r){let s=rentalStatus(r),left=t=>Math.max(0,Math.ceil((t-now)/M))
if(r.done)return r.pen?'違規 +1 點':r.back?'實際歸還 '+date(r.back)+' '+time(r.back):r.done
if(r.t)return r.pen?'已逾時 '+Math.ceil((now-r.e)/M)+' 分鐘，請立即歸還':now>=r.e?'請於 '+time(r.e+15*M)+' 前歸還':'距離歸還還有 '+left(r.e)+' 分鐘'
return r.wait?'等待前一位歸還，暫不計點':s==='可取用'?'請於 '+time(r.deadline)+' 前取用 · 剩 '+left(r.deadline)+' 分鐘':'取用時間 '+time(r.s-15*M)+'–'+time(r.deadline)}
const byCode=c=>db.rows.find(r=>r.c===c)
function codes(ids,success=false){let list=ids.map(byCode).filter(r=>r&&r.u===user&&active(r));if(!list.length)return pop('驗證碼已失效','<p>請至我的租借查看最新狀態。</p>')
pop(success?'✓ 預約成功':'工具站驗證碼',list.map(r=>`<div class="box"><div class="bar"><h3>${tools[r.i]}</h3><span class="pill">${rentalStatus(r)}</span></div><div class="bar"><strong class="code">${r.c}</strong>${btn('複製',`copyCode('${r.c}')`)}</div><small>${span(r)}<br>${detail(r)}</small></div>`).join('')+`<p class="sub">請在工具站輸入對應的 6 碼數字。取用和歸還使用同一組驗證碼。</p><div class="actions">${btn('我的租借','go(2,'+Number(!!list[0].t)+')','dark grow')}${btn('完成','closePop()')}</div>`,'code');modal.ids=ids}
async function copyCode(c){try{await navigator.clipboard.writeText(c);toast('已複製驗證碼')}catch{toast('請長按或選取六碼數字複製')}}
function rentals(){let rows=mine().filter(r=>tab===2?r.done:active(r)&&Number(!!r.t)===tab).sort((a,b)=>tab===2?b.s-a.s:a.s-b.s)
return `<div class="section filters">${['待取用','借用中','歷史紀錄'].map((s,i)=>btn(s,'go(2,'+i+')',tab===i?'on':'')).join('')}</div>${lock()?'<div class="notice warn">'+lock()+'</div>':''}`+(rows.map(r=>`<div class="box reservation"><div class="thumb">${pic(r.i)}</div><div class="grow"><div class="row"><h3>${tools[r.i]}</h3><span class="pill ${r.pen?'bad':r.wait||rentalStatus(r)==='歸還緩衝中'?'warn':''}">${rentalStatus(r)}</span></div><p>${span(r)}</p><small>${r.t?'#'+r.unit+' · 取用 '+time(r.t)+' · ':''}${detail(r)}</small></div>${r.done?'':`<div class="actions">${btn('查看驗證碼',`codes(['${r.c}'])`,'dark')}${r.t?'':btn('取消預約',`cancelAsk('${r.c}')`)}</div>`}</div>`).join('')||`<div class="box empty"><p>目前沒有${['待取用的工具','借用中的工具','歷史紀錄'][tab]}</p>${btn('瀏覽工具','go(1)','accent')}</div>`)}
function cancelAsk(c){let r=byCode(c);if(!r)return refresh();pop('確定取消預約？',`<p>${tools[r.i]}　${span(r)}</p><p>取消後驗證碼將失效，預約時段會立即釋出。</p><div class="actions">${btn('保留預約','closePop()')}${btn('確認取消',`cancelOne('${r.id}')`,'danger')}</div>`)}
function historyView(){let a=points(),b=a.filter(r=>r.t).length;return `<div class="box"><small>累積違規點數</small><h1>${a.length} 點</h1><p>未取用 ${a.length-b} 次　逾時歸還 ${b} 次</p><div class="notice">${lock()||'目前可以新增預約'}</div>${btn('查看計點規則','rules()')}</div>`+(a.reverse().map(r=>`<div class="bar box"><div><b>${tools[r.i]} · ${r.pen}</b><br><small>${span(r)}</small></div><b class="danger">+1 點</b></div>`).join('')||'<div class="box empty">目前沒有違規紀錄</div>')}
function rules(){pop('租借規則',`<p><b>預約</b><br>含今天共 7 天，每天 08:00–22:00。整點起借，連續 1–4 小時。每件算一筆，每次及每個時段最多 2 件，總計最多 4 筆有效預約。</p><p><b>取用</b><br>開始前後各 15 分鐘可取用，提前取用不延長租期。取用前可隨時取消。若前一位延遲歸還，恢復庫存後至少保留 15 分鐘取用時間，最晚至原定結束時間。因缺貨無法取得完整取用時間時免罰。</p><p><b>歸還與計點</b><br>超過取用期限未取，自動釋出並記 1 點。超過歸還時間 15 分鐘，每件記 1 點且不重複計點。逾時未還暫停新增。曾同時借用 2 件，須全部歸還才能再新增預約。</p>${btn('知道了','closePop()','dark wide')}`)}

// Auth and server state. The RPC is authoritative for all transitions.
let client,channel,delta=0,busy=false,queued=false,who='',generation=0,station=false,ready=false
function sync(){now=Date.now()+delta}
function gate(body){
 closePop();document.body.className='gate';$('aside').innerHTML=''
 $('main').innerHTML=`<section class="entry"><div><i class="sun"></i><b>NTUT TOOLS</b></div>${body}<p id="feedback" role="status"></p></section>`
}
function feedback(text,bad=true){let node=$('#feedback');if(node){node.className=bad?'danger':'notice';node.textContent=text}}
function authPage(signup=false){
 gate(`<h1>北科大工具租借</h1><p class="sub">${signup?'註冊後請通知管理者綁定學號。':'請使用已綁定學號或工具站權限的帳號。'}</p>
 <form onsubmit="authenticate(event,${signup})"><label for="email">電子郵件</label><input type="email" autocomplete="email" id="email" required placeholder="name@example.com">
 <label for="password">密碼</label><input id="password" type="password" autocomplete="${signup?'new':'current'}-password" required minlength="${signup?8:1}" placeholder="${signup?'至少 8 個字元':'請輸入密碼'}">
 <button class="dark wide">${signup?'建立帳號':'登入'} ${icon(12)}</button></form>${btn(signup?'返回登入':'註冊新帳號','authPage('+(!signup)+')','plain wide')}`)
}
async function authenticate(ev,signup){
 ev.preventDefault();const button=ev.target.querySelector('button');button.disabled=true
 const input={email:$('#email').value.trim(),password:$('#password').value}
 try{
  const {data,error}=signup?await client.auth.signUp({...input,options:{emailRedirectTo:new URL('./',location.href).href}}):await client.auth.signInWithPassword(input)
  if(error)throw error
  if(data.session)await connect(data.session)
  else feedback('請至信箱完成驗證，並通知管理者綁定帳號後再登入。',false)
 }catch(e){feedback(signup?'註冊未完成，請確認信箱、密碼強度與寄信限制。':'無法登入，請確認信箱、密碼及信箱驗證狀態。')}
 finally{button.disabled=false}
}
function clearState(){
 generation++;if(channel)client.removeChannel(channel);channel=null
 ready=false;who='';station=false;db=null;user='';page=tab=filter=0;query='';only=false;cart=[];offline=false;queued=false;busy=false
 $('#toast').textContent=''
}
async function logout(){
 clearState();gate('<p>正在登出…</p>')
 try{const {error}=await client.auth.signOut({scope:'local'});if(error)throw error;authPage()}
 catch{gate('<p>未能完成登出，請重試或關閉此分頁。</p>'+btn('重試','logout()'))}
}
function stationPage(){
 gate(`<h1>工具站</h1><p class="sub">請核對實物後輸入學生提供的六碼驗證碼。每次只處理一件。</p>
 <form onsubmit="stationAction(event)"><label for="pin">驗證碼</label><input class="code" id="pin" required pattern="[0-9]{6}" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="000000">
 <div class="actions"><button class="accent grow" value="take">確認取用</button><button class="dark grow" value="return">確認歸還</button></div></form>${btn('登出','logout()','plain wide')}`)
}
async function stationAction(ev){
 ev.preventDefault();if(!ev.submitter||busy)return
 const op=ev.submitter.value,code=$('#pin').value
 if(!confirm((op==='take'?'確認交付工具？':'確認已收回工具？')+'　'+code))return
 await request(op,{code})
}
async function connect(session){
 if(!session){clearState();authPage();return}
 if(who===session.user.id&&ready)return
 clearState();who=session.user.id;gate('<p>正在讀取帳號權限…</p>');await refresh()
}
function applySnapshot(data){
 offline=false;delta=data.now-Date.now();sync()
 if(data.station){if(!station)stationPage();station=true;ready=true;if(data.result){$('#pin').value='';feedback(data.result,false)}return}
 if(station){location.reload();return}
 ready=true;user=data.student
 qty.splice(0,qty.length,...data.qty)
 db={locks:{[user]:data.locked},rows:[...data.rows.map(r=>({...r,u:user})),...data.stock]}
 document.body.classList.remove('gate')
 if(!channel){
  channel=client.channel('ntut-stock').on('postgres_changes',{event:'UPDATE',schema:'public',table:'ntut_signal'},()=>refresh()).subscribe()
 }
 if(document.activeElement?.type!=='search')render();else cards()
 if(modal.open&&mode==='code')codes(modal.ids)
 if(modal.open&&mode==='schedule')schedule()
}
async function request(op,payload={}){
 if(!who)return
 if(busy){if(op==='view')queued=true;else toast('正在同步，請稍後再試');return}
 const token=generation;busy=true
 try{
  const {data,error}=await client.rpc('ntut_api',{op,payload})
  if(token!==generation)return
  if(error)throw error
  if(data.error){feedback(data.error);return}
  if(op==='book'){cart=[];closePop()}
  applySnapshot(data)
  if(op==='book')codes(data.pins,true)
  if(op==='cancel'){go(2);toast('已取消預約')}
 }catch(e){
  if(token!==generation)return
  let info=e.code==='P0001'?e.message:'無法同步，請確認網路及 Supabase 設定。'
  if(!ready||info.includes('尚未綁定')||e.code==='PGRST301'){
   ready=false;db=null;gate(`<h1>帳號狀態</h1>${btn('重新讀取','refresh()','dark wide')}${btn('登出','logout()','plain wide')}`);feedback(info)
  }else if(station)feedback(info)
  else{
   if(op==='view'){offline=true;render()}
   else {toast(info+' 請先查閱我的租借再重新送出。');queued=true}
  }
 }finally{if(token===generation){busy=false;if(queued){queued=false;setTimeout(refresh,250)}}}
}
function refresh(){return request('view')}
function book(){return request('book',{s:start,e:end,items:cart.slice()})}
function cancelOne(id){return request('cancel',{id})}
async function boot(){
 if(!/^https:\/\/[^/]+\/?$/.test(SUPABASE_URL)||!SUPABASE_PUBLISHABLE_KEY.startsWith('sb_publishable_')){
  gate('<h1>北科大工具租借</h1><p>網站尚未設定完成。請管理者填寫 config.js 內的 Supabase 網址與 Publishable Key。</p>');return
 }
 if(!window.supabase){gate('<h1>連線失敗</h1><p>無法載入 Supabase，請確認網路後重新整理。</p>');return}
 client=window.supabase.createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,{auth:{storage:sessionStorage,storageKey:'ntut-'+location.pathname.split('/').slice(0,-1).join('-')}})
 client.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'){clearState();authPage()}})
 const {data}=await client.auth.getSession();await connect(data.session)
 setInterval(()=>{if(ready&&!station&&!document.hidden)refresh()},20000)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ready&&!station)refresh()})
 window.addEventListener('online',refresh)
}
boot().catch(()=>gate('<h1>無法啟動網站</h1><p>請確認網路、設定值及瀏覽器是否允許分頁儲存。</p>'))
