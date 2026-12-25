import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
const allowed=new Set(['index.html','style.css','app.js','game.js','icon.ico','image/background.jpg']);
http.createServer((req,res)=>{const name=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';if(!allowed.has(name)){res.writeHead(404);res.end();return;}fs.readFile(path.join(root,name),(err,data)=>{if(err){res.writeHead(500);res.end();return;}res.setHeader('Content-Type',({'html':'text/html; charset=utf-8','js':'text/javascript; charset=utf-8','css':'text/css; charset=utf-8','ico':'image/x-icon','jpg':'image/jpeg'})[name.split('.').pop()]);res.end(data);});}).listen(Number(process.env.PORT || 4173),'127.0.0.1',()=>console.log('不升级就不会死：http://127.0.0.1:4173'));
