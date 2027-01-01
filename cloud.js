/* ===== 구글 로그인 · 클라우드 세이브 · 랭킹 (Firebase) ===== */
/* Firebase 콘솔 > 프로젝트 설정 > 내 앱(웹)에 나오는 값을 그대로 붙여넣으세요 */
const FIREBASE_CONFIG={
  apiKey:'AIzaSyC3EGsl_8aK-06d0ZoXcxf8DLe9GrH_Q0w',
  authDomain:'miyoe-27d46.firebaseapp.com',
  projectId:'miyoe-27d46',
  appId:'1:10450110108:web:de0151f20c881aef23cf59'
};
(()=>{
const VER_='13.5.1';
const btn=document.createElement('button');btn.type='button';
const box=document.createElement('div');box.style.cssText='display:flex;justify-content:center';box.append(btn);
document.getElementById('bCont').parentElement.after(box);
const label=(t,off=false)=>{btn.textContent=t;btn.disabled=off};
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
/* ===== 관리자 계정 ===== */
/* 이메일을 그대로 적지 않고 SHA-256 값만 둠 */
const ADMIN_HASH='972a70d29bf4b08349eeefa3b8f92f3daf2f54e453fdd0f9acd4703e6667e7d3';
const CHEATS=['nonelv','stopsilver'];
let isAdmin=false,allow=false;
const redeem0=redeem;redeem=raw=>!allow&&CHEATS.includes(String(raw).trim().toLowerCase())?'없는 코드예요.':redeem0(raw);
async function setAdmin(u){let ok=false;
 if(u&&u.email&&u.emailVerified){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(u.email.toLowerCase()));ok=[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')==ADMIN_HASH}
 isAdmin=ok;const i=TABS.menu.findIndex(t=>t[0]=='admin');
 if(ok&&i<0)TABS.menu.push(['admin','관리자']);if(!ok&&i>=0)TABS.menu.splice(i,1)}
const BK='admin-backup:';
const drawWin0=drawWin;drawWin=()=>{if(tab=='admin'&&!isAdmin)tab='set';drawWin0();if(tab!='admin')return;
 const has=get(BK+user.uid),body=document.getElementById('body');
 body.innerHTML=`<p>관리자 기능이에요. 켠 세이브는 랭킹에 등록되지 않아요.</p>
 <p><button data-adm="stopsilver">전부 해금</button> <button data-adm="nonelv">무적 모드 (레벨 1 · 스탯 9999 · 페널티 없음)</button></p>
 <p><button data-adm="restore" ${has?'':'disabled'}>켜기 전 세이브로 되돌리기</button></p><p id="admmsg" role="status"></p>`;
 body.querySelectorAll('[data-adm]').forEach(b=>b.onclick=ev=>{ev.stopPropagation();admin(b.dataset.adm)})};
async function admin(what){if(!isAdmin||!user)return;const key=BK+user.uid;
 if(what=='restore'){const data=get(key);if(!data||!confirm('관리자 기능을 켜기 전 세이브로 되돌릴까요?\n그 뒤에 진행한 내용은 사라져요.'))return;
  save=()=>{};put(KEY,data);try{localStorage.removeItem(key)}catch(e){}await push();return location.reload()}
 if(!confirm('지금 세이브에 적용할까요?\n적용 전 세이브는 이 기기에 백업해 둬요.'))return;
 if(!get(key)){save();put(key,JSON.stringify(S))}
 allow=true;let msg;try{msg=redeem(what)}finally{allow=false}save();drawWin();document.getElementById('admmsg').textContent=msg}

if(!FIREBASE_CONFIG.apiKey)return label('Firebase 설정 필요',true);
if(location.protocol=='file:')return label('구글 로그인은 웹에 올려야 돼요',true);
label('로그인 연결 중…',true);
const script=n=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=`https://www.gstatic.com/firebasejs/${VER_}/firebase-${n}-compat.js`;s.onload=ok;s.onerror=no;document.head.append(s)});

let auth,db,user=null,ready=false,busy=false;
const saveRef=()=>db.collection('saves').doc(user.uid);
const board=b=>db.collection('boards').doc(b.replace(':','_')).collection('scores');

/* 세이브 올리기: 로그인 때 비교가 끝난 뒤에만 */
async function push(){if(!ready||busy||!user)return;const data=get(KEY),mark='fb-sync:'+user.uid;if(!data||data==get(mark))return;
 busy=true;try{await saveRef().set({data,at:firebase.firestore.FieldValue.serverTimestamp()});put(mark,data);await pushScores()}catch(e){console.warn('클라우드 저장 실패',e)}busy=false}

async function pushScores(){let s;try{s=JSON.parse(get(KEY))}catch(e){return}if(!s||cheated(s))return;
 const uid=user.uid;
 for(const r of myScores(s)){const k=`fb-sc:${uid}:${r.board}`,sig=JSON.stringify([r.name,r.value]);if(get(k)==sig)continue;
  const ref=board(r.board).doc(uid),old=(await ref.get()).data();
  if(!old||better(r.board,r.value,old.value)||old.name!=r.name&&old.value==r.value)await ref.set({uid,name:r.name,value:Math.floor(r.value),info:String(r.info||'').slice(0,20),date:r.date});
  put(k,sig)}
 for(const r of rankList().filter(x=>x.id==uid.slice(0,10))){const k=`fb-wv:${uid}:${r.map}`,sig=JSON.stringify([r.name,r.wave]);if(get(k)==sig)continue;
  const ref=db.collection('waves').doc(uid+'_'+MAPS.findIndex(m=>m.n==r.map)),old=(await ref.get()).data();
  if(!old||r.wave>old.wave)await ref.set({uid,name:r.name,wave:r.wave,map:r.map,date:r.date});
  put(k,sig)}}

/* 랭킹 받아오기 */
async function pull(names){if(!user)return;const got=[];
 await Promise.all(names.map(async b=>{const q=await board(b).orderBy('value',isTime(b)?'asc':'desc').limit(10).get();
  q.forEach(d=>got.push({...d.data(),board:b,id:d.id.slice(0,10)}))}));scoreMerge(got)}
async function pullWaves(map){if(!user)return;const q=await db.collection('waves').where('map','==',map).orderBy('wave','desc').limit(10).get();rankMerge(q.docs.map(d=>({...d.data(),id:d.data().uid.slice(0,10)})))}
const hook=(fn,names)=>async(...a)=>{try{await push();await pull(names(...a))}catch(e){console.warn(e)}fn(...a)};
fishRank=hook(fishRank,()=>['size','catch']);lvRank=hook(lvRank,()=>['lv']);
bossRank=hook(bossRank,id=>id?['boss:'+id]:[]);
const mapRank0=mapRank;mapRank=async map=>{if(map)try{await push();await pullWaves(map)}catch(e){console.warn(e)}mapRank0(map)};

/* 이 기기의 랭킹 ID를 계정 ID로 바꿔, 내 기록이 두 줄로 나오지 않게 함 */
function adoptId(uid){const r=rankStore(),old=r.id,id=uid.slice(0,10);if(old==id)return;
 r.id=id;r.list=r.list.map(x=>x.id==old?{...x,id}:x);put(RKEY,JSON.stringify(r));put(SKEY,JSON.stringify(scoreRead().filter(x=>x.id!=old)))}

function useCloud(data){const local=get(KEY);if(local)put('fb-backup',local);save=()=>{};put(KEY,data);put('fb-sync:'+user.uid,data);location.reload()}
const brief=t=>{try{const d=JSON.parse(t);return`${d.name} · Lv.${d.lv} · 코인 ${d.coin}`}catch(e){return'읽을 수 없음'}};

async function sync(){const doc=await saveRef().get(),cloud=doc.exists?doc.data().data:null,local=get(KEY),last=get('fb-sync:'+user.uid);
 if(cloud&&cloud!=local){
  if(!local||local==last)return useCloud(cloud);          /* 다른 기기에서만 진행됨 */
  if(cloud!=last){                                          /* 양쪽 다 바뀜: 직접 고름 */
   if(confirm(`저장이 두 개 있어요.\n\n[확인] 클라우드: ${brief(cloud)}\n[취소] 이 기기: ${brief(local)}`))return useCloud(cloud);
   put('fb-backup',cloud)}}
 else if(cloud)put('fb-sync:'+user.uid,cloud);
 ready=true;await push()}

(async()=>{try{
 await script('app');await script('auth');await script('firestore');
 firebase.initializeApp(FIREBASE_CONFIG);auth=firebase.auth();db=firebase.firestore();
 auth.onAuthStateChanged(async u=>{user=u;ready=false;
  try{await setAdmin(u)}catch(e){console.warn(e)}
  if(!u)return label('구글로 로그인');
  label(`${u.displayName||'로그인됨'} · 로그아웃`);adoptId(u.uid);
  try{await sync()}catch(e){console.warn(e);label('동기화 실패 · 새로고침 해주세요',true)}});
 btn.onclick=async()=>{if(user){await push();return auth.signOut()}
  try{await auth.signInWithPopup(new firebase.auth.GoogleAuthProvider())}catch(e){alert('로그인 실패: '+(e.code||e.message))}};
 setInterval(push,180000);addEventListener('visibilitychange',()=>{if(document.hidden)push()});
}catch(e){console.warn(e);label('로그인 서버에 연결 못 함',true)}})();
})();
