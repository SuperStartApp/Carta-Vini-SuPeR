import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SourceTextModule, SyntheticModule, createContext } from 'node:vm';
import { stripTypeScriptTypes } from 'node:module';
import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';
const env = {NEXT_PUBLIC_SUPABASE_URL:'https://legacy.invalid',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'old-public',SWM_SUPABASE_ADMIN_KEY:'fake-old-secret',SWM_MASTER_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_fake'};
let calls=[];
const ctx=createContext({process:{env},Request,Response,URL,URLSearchParams,TextDecoder,console});
const mods=new Map();
const rpc=(label)=>({rpc:async(name,params)=>{calls.push({label,name,params});return {data:'received',error:null}}});
const mocks={
 'server-only':{},
 'node:crypto':{createHmac},
 'node:net':{isIP},
 '@supabase/supabase-js':{createClient:(url)=>rpc(url)},
 '../../../lib/service-account-admin':{serviceAccountAdmin:()=>rpc('legacy')},
 '../../../lib/newsletter':{newsletterConsentVersion:'v1',newsletterEmail:s=>s.includes('@')?s:null,newsletterPrivacyUrl:s=>s.startsWith('https://')},
 '@supabase/ssr':{createServerClient:()=>{throw Error('Legacy auth must not run')}},
 'next/server':{NextResponse:class extends Response{static redirect(u,s){return Response.redirect(u,s)} static next(){return new Response(null)}}},
 './lib/service':{serviceCookie:{}},
};
function source(path){let m=mods.get(path);if(!m){m=new SourceTextModule(stripTypeScriptTypes(readFileSync(path,'utf8')),{context:ctx,identifier:path});mods.set(path,m)}return m}
function resolve(spec,ref){
 if(Object.hasOwn(mocks,spec)){if(!mods.has(spec)){const x=mocks[spec];mods.set(spec,new SyntheticModule(Object.keys(x),function(){for(const [k,v] of Object.entries(x))this.setExport(k,v)},{context:ctx}))}return mods.get(spec)}
 const path=new URL(spec+'.ts','file://'+process.cwd()+'/'+ref.identifier).pathname.replace(process.cwd()+'/','');return source(path)
}
async function load(path){let m=source(path);if(m.status==='unlinked')await m.link(resolve);if(m.status==='linked')await m.evaluate();return m.namespace}
const cut=await load('src/lib/inlocale-cutover.ts');
const cfg=await load('src/lib/supabase-config.ts');
const route=await load('src/app/api/newsletter/route.ts');
const proxy=await load('src/proxy.ts');
let n=0;function check(label,fn){return Promise.resolve().then(fn).then(()=>{n++;console.log('PASS',label)})}
function req(extra={}){return new Request('https://menu.cartavinidigitale.it/api/newsletter',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({email:'test@example.invalid',slug:'test',language:'it',version:'v1',privacy_url:'https://example.invalid/privacy',consent:'on',...extra})})}
await check('off uses old config',()=>assert.equal(cfg.supabaseConfig().url,'https://legacy.invalid'));
await check('off uses only old newsletter',async()=>{calls=[];assert.equal((await route.POST(req())).status,204);assert.equal(calls[0].label,'legacy')});
env.SWM_INLOCALE_CUTOVER='preview';
await check('preview disables legacy credentials',()=>assert.equal(cfg.supabaseConfig(),null));
await check('preview public config uses master',()=>assert.equal(cut.masterPublicConfig().url,cut.masterUrl));
await check('preview prevents newsletter writes even when master secret present',async()=>{env.SWM_NEWSLETTER_INGRESS_TOKEN='a'.repeat(64);calls=[];assert.equal((await route.POST(req())).status,503);assert.equal(calls.length,0)});
await check('preview denies legacy POST without forwarding',async()=>{assert.equal((await proxy.proxy({method:'POST'})).status,410)});
await check('invalid newsletter blocked before RPC',async()=>{calls=[];assert.equal((await route.POST(req({consent:'off'}))).status,400);assert.equal(calls.length,0)});
env.SWM_INLOCALE_CUTOVER='live';
await check('live uses master only',async()=>{calls=[];assert.equal((await route.POST(req())).status,204);assert.equal(calls.length,1);assert.equal(calls[0].label,cut.masterUrl);assert.equal(calls[0].params.source_key.length,64);assert.equal(calls[0].name,'inlocale_wm_newsletter_ingress');assert.equal(calls[0].params.ingress_token,'a'.repeat(64))});
await check('live without master secret fails closed',async()=>{delete env.SWM_NEWSLETTER_INGRESS_TOKEN;calls=[];assert.equal((await route.POST(req())).status,503);assert.equal(calls.length,0)});
await check('invalid public key rejected',()=>{env.SWM_MASTER_SUPABASE_PUBLISHABLE_KEY='sb_secret_fake';assert.equal(cut.masterPublicConfig(),null)});
await check('wrong mode fails closed',()=>{env.SWM_INLOCALE_CUTOVER='typo';assert.throws(()=>cfg.supabaseConfig())});
console.log(n+' tests passed; simulated RPCs only');
