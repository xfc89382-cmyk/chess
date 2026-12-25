// سيرفر الشطرنج: بدون أي حزم خارجية. شغله بالأمر: node server.js
const http=require('http'),fs=require('fs'),path=require('path');
const PORT=process.env.PORT||3000,rooms=new Map(),subs=new Map();
const H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type','Access-Control-Allow-Methods':'GET,POST,OPTIONS'};
const push=id=>{const d=rooms.get(id);for(const r of subs.get(id)||[])r.write('data: '+JSON.stringify({exists:!!d,data:d||null})+'\n\n')};
setInterval(()=>{for(const [id,d] of rooms)if(Date.now()-d.t>6*3600e3&&!(subs.get(id)||new Set()).size)rooms.delete(id)},600e3);
http.createServer((q,s)=>{
 const u=new URL(q.url,'http://x'),p=u.pathname;
 if(q.method==='OPTIONS'){s.writeHead(204,H);return s.end()}
 if(p==='/api/room'){
  const id=(u.searchParams.get('id')||'').replace(/\D/g,'').slice(0,6);if(!id){s.writeHead(400,H);return s.end()}
  if(q.method==='GET'&&u.searchParams.get('watch')){
   s.writeHead(200,{...H,'Content-Type':'text/event-stream','Cache-Control':'no-cache',Connection:'keep-alive'});
   if(!subs.has(id))subs.set(id,new Set());subs.get(id).add(s);
   const d=rooms.get(id);s.write('data: '+JSON.stringify({exists:!!d,data:d||null})+'\n\n');
   const k=setInterval(()=>s.write(': ping\n\n'),20000);
   return q.on('close',()=>{clearInterval(k);subs.get(id)?.delete(s)});
  }
  if(q.method==='GET'){s.writeHead(200,{...H,'Content-Type':'application/json'});const d=rooms.get(id);return s.end(JSON.stringify({exists:!!d,data:d||null}))}
  if(q.method==='POST'){let b='';q.on('data',c=>{b+=c;if(b.length>1e5)q.destroy()});q.on('end',()=>{
   try{const j=JSON.parse(b),old=rooms.get(id);
    if(j.op==='set')rooms.set(id,{...j.data,t:Date.now()});
    else if(j.op==='update'&&old)rooms.set(id,{...old,...j.data,t:Date.now()});
    else{s.writeHead(404,H);return s.end()}
    push(id);s.writeHead(200,H);s.end('{}')}catch(e){s.writeHead(400,H);s.end()}});return}
 }
 const f=p==='/'||p==='/index.html'?'chess-pc.html':p.slice(1);
 const fp=path.join(__dirname,'public',path.basename(f));
 fs.readFile(fp,(e,d)=>{if(e){s.writeHead(404);return s.end('Not found')}
  s.writeHead(200,{'Content-Type':fp.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream'});s.end(d)});
}).listen(PORT,()=>console.log('Chess server on port '+PORT));
