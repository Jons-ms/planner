/* Спільне сховище сім'ї: вхід, записи й файли у Firestore */
import {initializeApp,initializeAuth,indexedDBLocalPersistence,browserLocalPersistence,onAuthStateChanged,signInWithEmailAndPassword,signOut,initializeFirestore,persistentLocalCache,persistentMultipleTabManager,collection,doc,setDoc,deleteDoc,getDoc,getDocFromCache,onSnapshot,Bytes} from './firebase.js';
import {CONFIG,EMAIL} from './config.js';

// окреме ім'я застосунку: вхід сюди не збиває вхід у планувальник на тому самому сайті
const app=initializeApp(CONFIG,'simya');
const auth=initializeAuth(app,{persistence:[indexedDBLocalPersistence,browserLocalPersistence]});
const fs=initializeFirestore(app,{localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()}),ignoreUndefinedProperties:true});
const col=c=>collection(fs,'family','main',c),ref=(c,...p)=>doc(fs,'family','main',c,...p);

export const onUser=f=>onAuthStateChanged(auth,f);
export const login=p=>signInWithEmailAndPassword(auth,EMAIL,p);
export const logout=()=>signOut(auth);

// без інтернету запис лежить у телефоні й сам відправляється згодом, тож форму не тримаємо
let late=()=>{};export const onLate=f=>{late=f};
const ack=p=>new Promise((ok,no)=>{let t=setTimeout(()=>{t=0;ok('pending')},navigator.onLine?5000:300);p.then(()=>{if(t){clearTimeout(t);ok()}},e=>{if(t){clearTimeout(t);no(e)}else late(e)})});
export const put=(c,{id,...x})=>ack(setDoc(ref(c,id),x));
export const cut=(c,id)=>ack(deleteDoc(ref(c,id)));
export const watch=(c,next,err)=>onSnapshot(col(c),{includeMetadataChanges:true},s=>next(s.docs.map(d=>({...d.data(),id:d.id})),s.metadata.fromCache),err);

// файл ділиться на частини, бо один документ Firestore вміщує до 1 МБ
const PART=900*1024;export const MAX=10*1024*1024;
export async function upload(blob,{name,type,id}={}){
  if(!navigator.onLine)throw{code:'offline'};if(blob.size>MAX)throw{code:'too_large'};
  id=id||'f'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
  const b=new Uint8Array(await blob.arrayBuffer()),k=Math.max(1,Math.ceil(b.length/PART));
  for(let i=0;i<k;i++)await setDoc(ref('files',id,'parts',String(i)),{b:Bytes.fromUint8Array(b.slice(i*PART,(i+1)*PART))});
  await setDoc(ref('files',id),{n:name||'',ty:type||blob.type||'application/octet-stream',s:b.length,k,at:Date.now()});
  return{id,s:b.length};
}
const read=async r=>{try{const d=await getDocFromCache(r);if(d.exists())return d}catch(e){}return getDoc(r)};
export async function file(id){
  const m=await read(ref('files',id));if(!m.exists())throw{code:'missing'};const{k,ty}=m.data(),a=[];
  for(let i=0;i<k;i++){const p=await read(ref('files',id,'parts',String(i)));if(!p.exists())throw{code:'missing'};a.push(p.data().b.toUint8Array())}
  return new Blob(a,{type:ty});
}
export async function drop(id){const m=await read(ref('files',id));const k=m.exists()?m.data().k:0;await cut('files',id);for(let i=0;i<k;i++)await ack(deleteDoc(ref('files',id,'parts',String(i))))}
