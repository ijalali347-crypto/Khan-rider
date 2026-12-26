/* KHAN web push + ringing alerts (test phase) */
(function(){
const SUPABASE_URL="https://khzqerdrhzdrkhdxfaxn.supabase.co";
const SUPABASE_KEY="sb_publishable_0LIpUqxt0wjVxlmjOswCkQ_EHk3ZmDq";
const VAPID_PUBLIC_KEY="BAuU7iwGjcRbgzeI2WaSTDEPBQ9O9czEjd7BzWr9e2dGCKu62-qfPF9HttKMzGnWv2BOWnAIRXAw2bdD6f80N54";
let ctx=null,ringTimer=null;
function unlock(){try{if(!ctx)ctx=new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==="suspended")ctx.resume()}catch(e){}}
addEventListener("pointerdown",unlock,{passive:true});
function beepSeq(){try{unlock();if(!ctx)return;const t=ctx.currentTime;[880,1174,880,1174].forEach((f,i)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=f;o.type="sine";g.gain.setValueAtTime(.28,t+i*.24);g.gain.exponentialRampToValueAtTime(.001,t+i*.24+.22);o.connect(g).connect(ctx.destination);o.start(t+i*.24);o.stop(t+i*.24+.23)})}catch(e){}}
function ring(seconds){seconds=seconds||12;stopRing();beepSeq();try{navigator.vibrate&&navigator.vibrate([300,120,300,120,500])}catch(e){}
 let n=0;ringTimer=setInterval(()=>{n++;beepSeq();try{navigator.vibrate&&navigator.vibrate([300,120,300])}catch(e){}if(n*2>=seconds)stopRing()},2000)}
function stopRing(){if(ringTimer)clearInterval(ringTimer);ringTimer=null;try{navigator.vibrate&&navigator.vibrate(0)}catch(e){}}
async function notify(title,body,tag){try{
 if("serviceWorker" in navigator){const reg=await navigator.serviceWorker.ready;
  if(Notification.permission==="granted"){await reg.showNotification(title,{body,tag:tag||"khan-order",requireInteraction:true,vibrate:[300,120,300,120,500],data:{url:location.href}});return}}
 if("Notification" in window&&Notification.permission==="granted")new Notification(title,{body,tag:tag||"khan-order"});
}catch(e){}}
function b64ToBytes(s){const pad="=".repeat((4-s.length%4)%4);const raw=atob((s+pad).replace(/-/g,"+").replace(/_/g,"/"));return Uint8Array.from(raw,c=>c.charCodeAt(0))}
function identity(role){try{
 if(role==="seller"){const s=JSON.parse(localStorage.getItem("khanOwnerSession")||"null")||{};return{email:s.email||"",shop_name:s.shop||"",phone:s.phone||"",area:s.area||s.city||""}}
 const r=JSON.parse(localStorage.getItem("khanRiderSession")||"null")||{};return{email:r.email||"",shop_name:"",phone:r.phone||"",area:r.area||""};
}catch(e){return{email:"",shop_name:"",phone:"",area:""}}}
async function saveSub(role,sub){const id=identity(role);const j=sub.toJSON();
 const row={role,email:id.email,shop_name:id.shop_name,phone:id.phone,area:id.area,endpoint:j.endpoint,p256dh:j.keys&&j.keys.p256dh,auth:j.keys&&j.keys.auth,updated_at:new Date().toISOString()};
 const r=await fetch(SUPABASE_URL+"/rest/v1/khan_push_subscriptions?on_conflict=endpoint",{method:"POST",headers:{apikey:SUPABASE_KEY,Authorization:"Bearer "+SUPABASE_KEY,"Content-Type":"application/json",Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify(row)});
 return r.ok}
async function enable(role){unlock();ring(4);
 if(!("Notification" in window))return{ok:false,msg:"This browser does not support notifications. Install the app / use Chrome."};
 const perm=await Notification.requestPermission();
 if(perm!=="granted")return{ok:false,msg:"Notifications blocked. Phone Settings > Apps > Chrome/KHAN > Notifications ON. Ringing still works while app is open."};
 let pushOk=false,msg="🔔 Alerts ON — ringing + vibration + notification";
 try{
  const reg=await navigator.serviceWorker.ready;
  let sub=await reg.pushManager.getSubscription();
  if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64ToBytes(VAPID_PUBLIC_KEY)});
  pushOk=await saveSub(role,sub);
  if(!pushOk)msg="🔔 Ringing ON. Closed-app push needs the one SQL + server step (guide saved).";
 }catch(e){msg="🔔 Ringing ON. Closed-app push not registered on this browser yet."}
 await notify(role==="seller"?"KHAN Seller 🔔":"KHAN Rider 🛵","Test alert — order ringing is ON","khan-test");
 return{ok:true,push:pushOk,msg}}
window.KhanPush={ring,stopRing,notify,enable,unlock};
})();
