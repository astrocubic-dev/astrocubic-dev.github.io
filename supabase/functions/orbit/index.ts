import '../../../ascii-drop/orbit.js'
const url=Deno.env.get('SUPABASE_URL')!
const secret=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, apikey, x-client-info, content-type'}
const encoder=new TextEncoder()
async function sign(id:string,start:number){
 const key=await crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign'])
 return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC',key,encoder.encode('orbit:'+id+':'+start)))))
}
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers})
 const reply=(data:unknown,status=200)=>Response.json(data,{headers,status})
 try {
 const auth=await fetch(url+'/auth/v1/user',{headers:{apikey:secret,Authorization:req.headers.get('Authorization')||''}})
 if(!auth.ok)return reply({error:'session'},401)
 const {id}=await auth.json()
 const {ticket,inputs,country}=await req.json()
 const now=Date.now(),start=ticket?.start??now
 const d=new Date(start).toISOString().slice(0,10)
 let s=null,t=null
 if(ticket){
   if(ticket.sig!==await sign(id,start)||now-start>1800000||!Array.isArray(inputs)||inputs.length>6000)return reply({error:'ticket'},400)
   const run=new (globalThis as any).OrbitRun(d)
   for(const [ms,key] of inputs){
     if(!Number.isInteger(ms)||ms<run.time||ms>=90000||typeof key!=='string'||!/^[LRUDHB]$/.test(key)||run.done)return reply({error:'input'},400)
     run.advance(ms,key)
   }
   run.advance(90000)
   if(now-start+100<run.time)return reply({error:'early'},400)
   s=run.score;t=run.history()
 }
 const result=await fetch(url+'/rest/v1/rpc/orbit_daily',{method:'POST',headers:{apikey:secret,Authorization:'Bearer '+secret,'Content-Type':'application/json'},body:JSON.stringify({d,p:id,c:typeof country==='string'&&/^[A-Z]{2}$/.test(country)?country:'XX',s,t})})
 if(!result.ok){console.error(await result.text());return reply({error:'ranking'},502)}
 const data=await result.json()
 return reply({...data,verified:s,ticket:ticket?undefined:{start,sig:await sign(id,start)}})
 }catch(e){console.error(e);return reply({error:'run'},400)}
})
