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
 for(const r of myScores(s)){const ref=board(r.board).doc(uid),old=(await ref.get()).data();
  if(!old||better(r.board,r.value,old.value)||old.name!=r.name&&old.value==r.value)await ref.set({uid,name:r.name,value:Math.floor(r.value),info:String(r.info||'').slice(0,20),date:r.date})}
 for(const r of rankList().filter(x=>x.id==uid.slice(0,10))){const ref=db.collection('waves').doc(uid+'_'+MAPS.findIndex(m=>m.n==r.map)),old=(await ref.get()).data();
  if(!old||r.wave>old.wave)await ref.set({uid,name:r.name,wave:r.wave,map:r.map,date:r.date})}}

/* 랭킹 받아오기 */
async function pull(names){if(!user)return;const got=[];
 await Promise.all(names.map(async b=>{const q=await board(b).orderBy('value',isTime(b)?'asc':'desc').limit(30).get();
  q.forEach(d=>got.push({...d.data(),board:b,id:d.id.slice(0,10)}))}));scoreMerge(got)}
async function pullWaves(){const q=await db.collection('waves').orderBy('wave','desc').limit(50).get();rankMerge(q.docs.map(d=>({...d.data(),id:d.data().uid.slice(0,10)})))}
const hook=(fn,names)=>async(...a)=>{try{await push();await pull(names(...a))}catch(e){console.warn(e)}fn(...a)};
fishRank=hook(fishRank,()=>['size','catch']);lvRank=hook(lvRank,()=>['lv']);
bossRank=hook(bossRank,id=>id?['boss:'+id]:[]);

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
 ready=true;await push();await pullWaves()}

(async()=>{try{
 await script('app');await script('auth');await script('firestore');
 firebase.initializeApp(FIREBASE_CONFIG);auth=firebase.auth();db=firebase.firestore();
 auth.onAuthStateChanged(async u=>{user=u;ready=false;
  if(!u)return label('구글로 로그인');
  label(`${u.displayName||'로그인됨'} · 로그아웃`);adoptId(u.uid);
  try{await sync()}catch(e){console.warn(e);label('동기화 실패 · 새로고침 해주세요',true)}});
 btn.onclick=async()=>{if(user){await push();return auth.signOut()}
  try{await auth.signInWithPopup(new firebase.auth.GoogleAuthProvider())}catch(e){alert('로그인 실패: '+(e.code||e.message))}};
 setInterval(push,30000);addEventListener('visibilitychange',()=>{if(document.hidden)push()});
}catch(e){console.warn(e);label('로그인 서버에 연결 못 함',true)}})();
})();
