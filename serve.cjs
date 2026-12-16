// Optional localhost preview. The published app contains only static assets.
const {createServer} = require('node:http');
const {readFile} = require('node:fs');
const {join,extname} = require('node:path');
const types = {'.js':'text/javascript','.css':'text/css','.html':'text/html','.woff2':'font/woff2','.svg':'image/svg+xml','.png':'image/png'};
const port = Number(process.env.PORT || 4173);
createServer((req,res)=>{
  const path = new URL(req.url, 'http://localhost').pathname;
  const file = path==='/' ? 'index.html' : path.slice(1);
  const mime = types[extname(file)];
  if (!mime || !/^(fonts\/)?[a-z0-9-]+\.[a-z0-9]+$/i.test(file)) {
    res.writeHead(404); return res.end();
  }
  readFile(join(__dirname,file),(error,data)=>{
    if(error) { res.writeHead(404); return res.end(); }
    res.writeHead(200,{'Content-Type':mime,'Cache-Control':'no-store'});
    res.end(data);
  });
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/'));
