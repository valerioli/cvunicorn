import { getCache } from "@vercel/functions";
import { createCipheriv, createDecipheriv, createHash, createPublicKey, randomBytes, publicEncrypt, verify } from "node:crypto";
import { signer } from "./signer";

// Sample workspace only. The center initiates every connection. The temporary
// mailbox only contains ciphertext and short-lived routing metadata.
export const runtime="nodejs";
export const maxDuration=35;
const domain="membrane.cvunicorn.com";
const prefix="membrane/try/2/";
const headers={"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow","X-Content-Type-Options":"nosniff"};
const bad=(status=403)=>Response.json({error:"没有访问权限"},{status,headers});
const unavailable=(stage="connection")=>Response.json({offline:true,stage,error:"中心连接暂时中断，请稍后重试。"},{status:503,headers});
const publicKey=(key:string)=>createPublicKey({key:Buffer.from(key,"base64"),type:"spki",format:"der"});
const sleep=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms));
const digest=(v:Buffer|string)=>createHash("sha256").update(v).digest("hex");
const slots=[0,1,2],block=1100000;
type Cache=ReturnType<typeof getCache>;
type Note={id:string;expires:number;count:number};
type Notice={claim:string;signature:string};
const limitError=()=>Response.json({error:"远程试用仅限模拟资料，单次提交请控制在 3 MB 内。"},{status:413,headers});
function validate(entry:Notice){
  if(!entry||typeof entry.claim!=="string"||typeof entry.signature!=="string"||
    !verify(null,Buffer.from(entry.claim),publicKey(signer),Buffer.from(entry.signature,"base64")))return null;
  const {until,key,nonce}=JSON.parse(entry.claim);
  const now=Math.floor(Date.now()/1000);
  if(!/^[a-f0-9]{32}$/.test(nonce)||!Number.isSafeInteger(until)||until<=now||until>now+90)return null;
  return {key:publicKey(key),session:prefix+digest(key)+"/"};
}
async function write(cache:Cache,key:string,b:Buffer) {
  const chunks=Array.from({length:Math.ceil(b.length/block)},(_,i)=>b.subarray(i*block,(i+1)*block).toString("base64"));
  await Promise.all(chunks.map((text,i)=>cache.set(key+"/"+i,text,{ttl:35})));
  return chunks.length;
}
async function read(cache:Cache,key:string,n:number) {
  if(!Number.isInteger(n)||n<1||n>4)throw Error("Size");
  const parts=await Promise.all(Array.from({length:n},(_,i)=>cache.get(key+"/"+i)));
  if(parts.some(x=>typeof x!=="string"))throw Error("Missing");
  return Buffer.concat(parts.map(part=>Buffer.from(part as string,"base64")));
}
const allowed=/^(?:auth\/(?:login|logout|me|phone|profile|send|withdraw|support)|projects\/[a-z]+|portfolio\/[a-z]+|permits\/[a-z]+|files\/(?:list|add|open|pages|remove)|invite|accept|recall|remember|ask)$/;
async function receive(cache:Cache,raw:Buffer,req:Request,reply:boolean){
  const claim=req.headers.get("x-center-claim")||"",signature=req.headers.get("x-center-signature")||"";
  if(claim.length>1600||!verify(null,Buffer.from(claim),publicKey(signer),Buffer.from(signature,"base64")))return bad();
  const {at,hash,id}=JSON.parse(claim);
  if(Math.abs(Date.now()-at)>25000||hash!==digest(raw))return bad();
  if(reply){
    if(!/^[a-f0-9]{48}$/.test(id))return bad();
    const key=prefix+"reply/"+id;
    const n=await write(cache,key,raw);
    await cache.set(key,n,{ttl:30});
    return Response.json({ok:true},{headers});
  }
  const notice=JSON.parse(raw.toString());
  const portal=validate(notice);
  if(!portal)return bad();
  await cache.set(prefix+"online",notice,{ttl:46});
  const since=Date.now();
  while(Date.now()-since<7300){
    const candidates=await Promise.all(slots.map(i=>cache.get(portal.session+i))) as (Note|null)[];
    const i=candidates.findIndex(p=>p&&p.expires>Date.now()&&/^[a-f0-9]{48}$/.test(p.id));
    if(i>=0){
      const p=candidates[i]!;
      const data=await read(cache,prefix+"in/"+p.id,p.count);
      await cache.set(portal.session+i,{id:p.id,expires:0},{ttl:4});
      return new Response(new Uint8Array(data),{headers:{...headers,"content-type":"application/octet-stream","x-id":p.id}});
    }
    await sleep(650);
  }
  return new Response(null,{status:204,headers});
}
async function transmit(cache:Cache,owner:string,b:Buffer){
  const id=randomBytes(24).toString("hex"),answer=prefix+"reply/"+id;
  const count=await write(cache,prefix+"in/"+id,b);
  const expires=Date.now()+23000;
  // Multiple requests can arrive together, e.g. overview, attachments and
  // approvals. Never re-submit an uncertain write; replies have a unique ID.
  let slot=-1;
  for(let pass=0;pass<16;pass++){
    const start=randomBytes(1)[0]%3;
    for(let j=0;j<3;j++){
      const i=(start+j)%3;
      const old=await cache.get(owner+i) as Note|null;
      if(!old||old.expires<=Date.now()){
        await cache.set(owner+i,{id,expires,count},{ttl:25});
        await sleep(85);
        const current=await cache.get(owner+i) as Note|null;
        if(current?.id===id){slot=i;break}
      }
    }
    if(slot!==-1)break;
    await sleep(180);
  }
  if(slot===-1)return null;
  while(Date.now()<expires){
    const n=await cache.get(answer) as number|null;
    if(n)return read(cache,answer,n);
    await sleep(275);
  }
  return null;
}
export async function POST(req:Request,ctx:{params:Promise<{action:string[]}>}){
  if(req.headers.get("host")!==domain)return bad();
  const path=(await ctx.params).action.join("/");
  const service=path==="receive"||path==="respond";
  if(!service&&(!allowed.test(path)||req.headers.get("content-type")?.split(";")[0]!=="application/json"||
     req.headers.get("origin")!=="https://"+domain||(req.headers.get("sec-fetch-site")??"same-origin")!=="same-origin"))return bad();
  const limit=path==="respond"?4060000:path==="receive"?2048:path==="files/add"?4050000:256000;
  if(Number(req.headers.get("content-length"))>limit)return limitError();
  const bytes=Buffer.from(await req.arrayBuffer());
  if(bytes.length>limit||bytes.length===0)return limitError();
  let stage="cache";
  try{
    const cache=getCache();
    if(service)return await receive(cache,bytes,req,path==="respond");
    const entry=validate(await cache.get(prefix+"online") as Notice);
    if(!entry)return unavailable("idle");
    stage="request";
    const token=(req.headers.get("cookie")||"").match(/(?:^|;\s*)__Host-mem_sid=([A-Za-z0-9_-]{20,128})(?:;|$)/)?.[1]||"";
    const ip=(req.headers.get("x-vercel-forwarded-for")||req.headers.get("x-real-ip")||"").split(",")[0].trim();
    const meta=Buffer.from(JSON.stringify({ts:Date.now(),path,token,ip:/^[\da-fA-F.:]{3,50}$/.test(ip)?ip:"unknown"})+"\n");
    const key=randomBytes(32),iv=randomBytes(12);
    const cipher=createCipheriv("aes-256-gcm",key,iv);
    cipher.setAAD(Buffer.from("membrane/request/1"));
    const enc=Buffer.concat([cipher.update(meta),cipher.update(bytes),cipher.final(),cipher.getAuthTag()]);
    const body=Buffer.concat([publicEncrypt({key:entry.key,oaepHash:"sha256"},key),iv,enc]);
    stage="transfer";
    const wire=await transmit(cache,entry.session,body);
    if(!wire)return unavailable("timeout");
    stage="reply";
    const decrypt=createDecipheriv("aes-256-gcm",key,wire.subarray(0,12));
    decrypt.setAAD(Buffer.from("membrane/reply/1"));decrypt.setAuthTag(wire.subarray(-16));
    const plain=Buffer.concat([decrypt.update(wire.subarray(12,-16)),decrypt.final()]);
    const sep=plain.indexOf(10);
    if(sep<0||sep>512)return unavailable();
    const {status,session}=JSON.parse(plain.subarray(0,sep).toString());
    const response=new Headers(headers);
    response.set("Content-Type",path==="files/open"&&status===200?"application/octet-stream":"application/json; charset=utf-8");
    if(typeof session==="string"&&/^(?:[A-Za-z0-9_-]{20,128})?$/.test(session)){
      response.set("Set-Cookie","__Host-mem_sid="+session+"; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age="+(session?43200:0));
    }
    return new Response(new Uint8Array(plain.subarray(sep+1)),{status,headers:response});
  }catch{return unavailable(stage)}
}
