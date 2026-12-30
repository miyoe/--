/* ===== 구글 로그인 · 클라우드 세이브 · 온라인 랭킹 (Supabase) =====
   아래 두 값만 채우면 켜집니다. 비어 있으면 게임은 지금처럼 이 브라우저에만 저장합니다. */
const SUPA_URL='https://joflcndehdqeglhxvxnp.supabase.co';   // 예: https://abcdefgh.supabase.co
const SUPA_KEY='sb_publishable_k_35rF1oVMYgsgpk-VfUcA_pMNkYdSs';   // publishable(anon) 키. secret / service_role 키는 절대 넣지 마세요
(()=>{
if(!SUPA_URL||!SUPA_KEY)return;
const META='scholar-matrix-cloud',DISCARD='scholar-matrix-discarded';
let db,uid=null,ready=false,busy=false,syncing=false,sentRank='';
const meta=()=>{try{return JSON.parse(localStorage.getItem(META))||{}}catch(e){return{}}};
const setMeta=(rev,last)=>localStorage.setItem(META,JSON.stringify({uid,rev,last}));
const local=()=>localStorage.getItem(KEY);

/* 타이틀 화면의 버튼과 상태 표시 */
const box=document.createElement('div');box.style.cssText='display:flex;flex-direction:column;align-items:center;gap:4px';
const btn=document.createElement('button');btn.type='button';btn.textContent='연결 중…';btn.disabled=true;
const msg=document.createElement('small');msg.setAttribute('role','status');
box.append(btn,msg);$('bCont').parentElement.after(box);
const say=t=>{msg.textContent=t};
/* 클라우드를 확인하는 동안에는 새 게임·이어하기를 잠깐 막음 */
for(const id of ['bNew','bCont'])$(id).addEventListener('click',e=>{if(syncing){e.stopImmediatePropagation();say('저장 데이터를 확인하는 중이에요…')}},true);

function useCloud(row){
 const raw=JSON.stringify(row.data);
 localStorage.setItem(KEY,raw);setMeta(row.rev,raw);
 save=()=>{};ready=false;location.reload()}

async function upload(rev){/* rev: 마지막으로 본 클라우드 버전. null이면 처음 저장 */
 const raw=local();if(!raw)return;
 const data=JSON.parse(raw),next=(rev||0)+1;
 const q=rev==null?db.from('saves').insert({user_id:uid,data,rev:next}):db.from('saves').update({data,rev:next}).eq('user_id',uid).eq('rev',rev);
 const{data:rows,error}=await q.select('rev');
 if(error)throw error;
 if(!rows.length){ready=false;say('다른 기기에서 저장한 기록이 있어요. 새로고침해 주세요.');toast('클라우드 저장 중지: 새로고침해 주세요');return}
 setMeta(next,raw);say('클라우드에 저장됨 · '+new Date().toLocaleTimeString('ko-KR'))}

async function push(){
 if(!ready||busy)return;busy=true;
 try{if(mode!='title')save();const m=meta();if(local()&&local()!==m.last)await upload(m.rev);await ranks();await scores()}
 catch(e){say('클라우드 저장 실패 · 이 기기에는 저장돼 있어요')}
 busy=false}

/* 로그인 직후: 이 기기와 클라우드 중 어느 쪽을 쓸지 정함 */
async function sync(){
 const{data:row,error}=await db.from('saves').select('data,rev').eq('user_id',uid).maybeSingle();
 if(error)throw error;
 const m=meta(),raw=local(),mine=m.uid===uid;
 if(!row){
  if(raw&&m.uid&&!mine&&!confirm('이 브라우저의 세이브는 다른 계정에서 쓰던 거예요. 지금 계정에 올릴까요?'))return say('클라우드 저장 꺼짐');
  setMeta(null,null);if(raw)await upload(null)}
 else if(!raw)return useCloud(row);
 else if(mine&&m.rev===row.rev){if(raw!==m.last)await upload(row.rev);else say('클라우드와 같아요')}
 else if(mine&&raw===m.last)return useCloud(row);
 else{
  const a=row.data,b=JSON.parse(raw);
  const cloud=confirm(`세이브가 두 개예요.\n\n클라우드: ${a.name} · Lv.${a.lv}\n이 기기: ${b.name} · Lv.${b.lv}\n\n[확인] 클라우드 것 사용\n[취소] 이 기기 것 사용`);
  /* 버리는 쪽은 한 번 더 남겨 둠 */
  localStorage.setItem(DISCARD,cloud?raw:JSON.stringify(a));
  if(cloud)return useCloud(row);
  setMeta(row.rev,null);await upload(row.rev)}
 ready=true}

/* 랭킹: 내 전장별 최고 기록을 올리고, 전체 상위 50개를 받아옴 */
function adoptRankId(){
 const r=rankStore(),id=uid.slice(0,8);if(r.id===id)return;
 for(const x of r.list)if(x.id===r.id)x.id=id;
 localStorage.setItem(SKEY,JSON.stringify(scoreRead().map(x=>x.id===r.id?{...x,id}:x)));r.id=id;localStorage.setItem(RKEY,JSON.stringify(r))}
let sentScore='';
async function scores(force){
 const mine=myScores(load()).map(x=>({...x,user_id:uid,name:cleanName(x.name)})),key=JSON.stringify(mine);
 if(!force&&key===sentScore)return;
 if(mine.length){const{error}=await db.from('scores').upsert(mine,{onConflict:'user_id,board'});if(error)throw error}
 const q=()=>db.from('scores').select('user_id,board,name,value,info,date');
 const res=await Promise.all([...['lv','catch','size'].map(b=>q().eq('board',b).order('value',{ascending:false}).limit(30)),q().like('board','boss:%').order('value').limit(500)]);
 for(const r of res)if(r.error)throw r.error;
 scoreMerge(res.flatMap(r=>r.data).map(x=>({...x,id:x.user_id.slice(0,8)})));sentScore=key}

async function ranks(force){
 const best={},s=load();
 for(const x of s?.board||[])if(!best[x.map]||best[x.map].wave<x.wave)best[x.map]={user_id:uid,map:x.map,name:cleanName(x.name),wave:x.wave,date:x.date};
 const mine=Object.values(best),key=JSON.stringify(mine);
 if(!force&&key===sentRank)return;
 if(mine.length){const{error}=await db.from('ranks').upsert(mine,{onConflict:'user_id,map'});if(error)throw error}
 const{data,error}=await db.from('ranks').select('user_id,map,name,wave,date').order('wave',{ascending:false}).limit(50);
 if(error)throw error;
 rankMerge(data.map(x=>({...x,id:x.user_id.slice(0,8)})));sentRank=key}

async function start(session){
 uid=session.user.id;syncing=true;say('저장 데이터를 확인하는 중…');
 btn.textContent='로그아웃';btn.title=session.user.email||'';
 const free=setTimeout(()=>{syncing=false},8000);
 try{adoptRankId();await sync();if(ready){await ranks(true);await scores(true)}}
 catch(e){say('클라우드에 연결하지 못했어요 · 이 기기에 저장돼요')}
 clearTimeout(free);syncing=false}

const sc=document.createElement('script');
sc.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js';
sc.onerror=()=>{btn.textContent='클라우드 연결 실패'};
sc.onload=async()=>{
 db=window.supabase.createClient(SUPA_URL,SUPA_KEY);
 const{data:{session}}=await db.auth.getSession();
 btn.disabled=false;btn.textContent='구글 로그인';
 btn.onclick=async()=>{
  if(uid){await push();await db.auth.signOut();location.reload();return}
  const{error}=await db.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}});
  if(error)say('로그인하지 못했어요')};
 if(session)start(session);
 setInterval(push,60000);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)push()});
 const title=toTitle;toTitle=skip=>{title(skip);push()}};
document.head.append(sc)})();
