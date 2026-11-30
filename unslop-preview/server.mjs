import http from 'node:http';
import { readFile } from 'node:fs/promises';
const root='/app/public'; 
const types={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'application/javascript; charset=utf-8',webp:'image/webp',png:'image/png'};
http.createServer(async(req,res)=>{
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);res.end();return}
  let path;try{path=new URL(req.url,'http://localhost').pathname}catch{res.writeHead(400);res.end();return}
  if(path==='/health'){res.writeHead(200,{'Content-Type':'text/plain'});res.end('ok');return}
  if(path==='/')path='/index.html';
  if(!/^\/(?:index\.html|preview\.css|preview\.js|logo-light\.png|images\/quantumm\/studio\/(?:categories\/)?[a-z-]+\.webp)$/.test(path)){res.writeHead(404);res.end('Not found');return}
  try{const data=await readFile(root+path);res.writeHead(200,{'Content-Type':types[path.split('.').pop()]||'application/octet-stream','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'});res.end(req.method==='HEAD'?undefined:data)}catch{res.writeHead(404);res.end('Not found')}
}).listen(Number(process.env.PORT)||8080,'0.0.0.0');