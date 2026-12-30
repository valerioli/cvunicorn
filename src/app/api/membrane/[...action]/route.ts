import { getCache } from "@vercel/functions";
import { createCipheriv, createDecipheriv, createPublicKey, randomBytes, publicEncrypt, verify } from "node:crypto";
import { signer } from "./signer";

// HTTPS test gateway. Only an expiring, signed contact address and public key
// are cached. Projects, accounts and application sessions live on the local PC.
export const runtime = "nodejs";
export const maxDuration = 35;
const domain = "membrane.cvunicorn.com";
const cacheKey = "cvunicorn-membrane-preview-1";
const headers = {"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow","X-Content-Type-Options":"nosniff"};
const bad = (status = 403) => Response.json({error:"没有访问权限"}, {status,headers});
const unavailable = (stage="connection") => Response.json({offline:true,stage,error:"中心连接暂时中断，请稍后重试。"}, {status:503,headers});
type Notice={claim:string;signature:string};
const publicKey = (key:string) => createPublicKey({key:Buffer.from(key,"base64"),type:"spki",format:"der"});
function valid(entry:Notice){
  if(!entry||typeof entry.claim!=="string"||typeof entry.signature!=="string"||
     !verify(null,Buffer.from(entry.claim),publicKey(signer),Buffer.from(entry.signature,"base64")))return null;
  const {host,path,until,key}=JSON.parse(entry.claim);
  const now=Math.floor(Date.now()/1000);
  if(!/^[a-z0-9-]{4,63}\.trycloudflare\.com$/.test(host)||!/^\/[a-f0-9]{64}$/.test(path)||
     !Number.isSafeInteger(until)||until<=now||until>now+180)return null;
  return {url:"https://"+host+path,key:publicKey(key)};
}
const allowed = /^(?:auth\/(?:login|logout|me|register)|projects\/[a-z]+|portfolio\/[a-z]+|permits\/[a-z]+|files\/(?:list|add|open|pages|remove)|invite|accept|recall|remember|ask)$/;
export async function POST(req:Request,ctx:{params:Promise<{action:string[]}>}){
  if(req.headers.get("host")!==domain || req.headers.get("content-type")?.split(";")[0]!=="application/json")return bad();
  const path=(await ctx.params).action.join("/");
  const notice=path==="contact";
  if(!notice&&(!allowed.test(path)||req.headers.get("origin")!=="https://"+domain||
      (req.headers.get("sec-fetch-site")??"same-origin")!=="same-origin"))return bad();
  const limit=notice?2048:path==="files/add"?4050000:256000;
  if(Number(req.headers.get("content-length"))>limit)return Response.json({error:"远程试用仅限模拟资料，单次提交请控制在 3 MB 内。"},{status:413,headers});
  const bytes=Buffer.from(await req.arrayBuffer());
  if(bytes.length>limit||bytes.length===0)return bad(413);
  let stage="cache";
  try{
    const cache=getCache();
    if(notice){
      const entry=JSON.parse(bytes.toString());
      if(!valid(entry))return bad();
      await cache.set(cacheKey,entry,{ttl:150});
      return Response.json({ok:true},{headers});
    }
    const cached=await cache.get(cacheKey);
    if(!cached)return unavailable("idle");
    stage="ticket";
    const entry=valid(cached as Notice);
    if(!entry)return unavailable("expired");
    stage="request";
    const token=(req.headers.get("cookie")||"").match(/(?:^|;\s*)__Host-mem_sid=([A-Za-z0-9_-]{20,128})(?:;|$)/)?.[1]||"";
    const ip=(req.headers.get("x-vercel-forwarded-for")||req.headers.get("x-real-ip")||"").split(",")[0].trim();
    const meta=Buffer.from(JSON.stringify({ts:Date.now(),path,token,ip:/^[\da-fA-F.:]{3,50}$/.test(ip)?ip:"unknown"})+"\n");
    // Protect both directions across the temporary transport. Do not forward
    // HTTP cookies, IP headers, request paths, redirects or upstream errors.
    const key=randomBytes(32),iv=randomBytes(12);
    const cipher=createCipheriv("aes-256-gcm",key,iv);
    cipher.setAAD(Buffer.from("membrane/request/1"));
    const enc=Buffer.concat([cipher.update(meta),cipher.update(bytes),cipher.final(),cipher.getAuthTag()]);
    const body=Buffer.concat([publicEncrypt({key:entry.key,oaepHash:"sha256"},key),iv,enc]);
    stage="relay";
    const upstream=await fetch(entry.url,{method:"POST",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(26000),
      headers:{"Content-Type":"application/octet-stream"},body:new Uint8Array(body)});
    if(!upstream.ok)return unavailable("link-"+upstream.status);
    stage="reply";
    const wire=Buffer.from(await upstream.arrayBuffer());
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
  }catch(error){
    const issue = error instanceof Error ? (error.cause as {code?:string}|undefined)?.code : undefined;
    return unavailable(stage==="relay" && issue && /^[A-Z0-9_]{3,40}$/.test(issue) ? "relay-"+issue : stage);
  }
}
