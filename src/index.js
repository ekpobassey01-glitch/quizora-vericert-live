async function init(db){
await db.batch([
db.prepare("CREATE TABLE IF NOT EXISTS users(email TEXT PRIMARY KEY,name TEXT,pass TEXT,plan TEXT)"),
db.prepare("CREATE TABLE IF NOT EXISTS certs(code TEXT PRIMARY KEY,name TEXT,course TEXT,issuer TEXT,email TEXT)"),
db.prepare("CREATE TABLE IF NOT EXISTS pins(pin TEXT PRIMARY KEY,plan TEXT,email TEXT)")
])}
const J=o=>Response.json(o);
export default{async fetch(req,env){
const url=new URL(req.url);
if(!url.pathname.startsWith("/api/"))return env.ASSETS.fetch(req);
await init(env.DB);
let b={};try{b=await req.json()}catch(e){}
if(url.pathname=="/api/register"){
let u=await env.DB.prepare("SELECT * FROM users WHERE email=?").bind(b.email).first();
if(u)return J({error:"Already registered"});
await env.DB.prepare("INSERT INTO users VALUES(?,?,?,?)").bind(b.email,b.name,b.pass,"Free").run();
return J({ok:1,user:{email:b.email,name:b.name,plan:"Free"}})}
if(url.pathname=="/api/login"){
let u=await env.DB.prepare("SELECT * FROM users WHERE email=? AND pass=?").bind(b.email,b.pass).first();
return u?J({ok:1,user:u}):J({error:"Wrong email/password"})}
if(url.pathname=="/api/issue"){
await env.DB.prepare("INSERT INTO certs VALUES(?,?,?,?,?)").bind(b.code,b.name,b.course,b.issuer,b.email).run();
return J({ok:1})}
if(url.pathname=="/api/verify"){
let c=await env.DB.prepare("SELECT * FROM certs WHERE code=?").bind(b.code).first();
return J({cert:c||null})}
if(url.pathname=="/api/my"){
let r=await env.DB.prepare("SELECT * FROM certs WHERE email=?").bind(b.email).all();
return J({certs:r.results})}
if(url.pathname=="/api/admin"){
let users=(await env.DB.prepare("SELECT email,name,plan FROM users").all()).results;
let certs=(await env.DB.prepare("SELECT * FROM certs").all()).results;
let pins=(await env.DB.prepare("SELECT * FROM pins").all()).results;
return J({users,certs,pins})}
if(url.pathname=="/api/genpin"){
await env.DB.prepare("INSERT INTO pins VALUES(?,?,?)").bind(b.pin,b.plan,"").run();
return J({ok:1})}
if(url.pathname=="/api/activate"){
let p=await env.DB.prepare("SELECT * FROM pins WHERE pin=?").bind(b.pin).first();
if(!p)return J({error:"Invalid PIN"});
if(p.email&&p.email!=b.email)return J({error:"PIN locked to another email"});
await env.DB.prepare("UPDATE pins SET email=? WHERE pin=?").bind(b.email,b.pin).run();
await env.DB.prepare("UPDATE users SET plan=? WHERE email=?").bind(p.plan,b.email).run();
return J({ok:1,plan:p.plan})}
if(url.pathname=="/api/revoke"){
await env.DB.prepare("DELETE FROM certs WHERE code=?").bind(b.code).run();
return J({ok:1})}
return J({error:"unknown"})}}
