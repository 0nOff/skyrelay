import {createServer} from 'node:http'
import {randomUUID} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {connect} from './db.mjs'
import {service} from './tgcloud/lib/service.js'
import {party} from './party.mjs'
import {localLive} from './local-live.mjs'

const db=connect(process.env.RELAY_DB || 'crews.sqlite')
const host=process.env.HOST || '127.0.0.1'
const port=Number(process.env.PORT || 4177)
createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Referrer-Policy','no-referrer')
  const path=req.url.split('?')[0]
  if(req.method==='GET' && ['/duet.html','/swarm.html','/cover.html','/zones.html','/index.html'].includes(path)){
    res.setHeader('Content-Type','text/html; charset=utf-8')
    return res.end(readFileSync('dist'+path,'utf8').replace('<body>','<body data-rooms>'))
  }
  if(req.method==='GET' && (path==='/'||path==='/relay.html')){
    if(!/\bsky_sid=[\da-f-]{36}\b/.test(req.headers.cookie || '')){
      res.setHeader('Set-Cookie','sky_sid='+randomUUID()+'; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000')
    }
    res.setHeader('Content-Type','text/html; charset=utf-8')
    if(path==='/relay.html'||new URL(req.url,'http://localhost').searchParams.has('crew'))return res.end(readFileSync('dist/relay.html'))
    return res.end(readFileSync('dist/index.html','utf8').replace('<body>','<body data-rooms>'))
  }
  if(req.method!=='POST'||!['/relay','/party'].includes(path)){res.writeHead(404).end();return}
  res.setHeader('Content-Type','application/json; charset=utf-8')
  const user=/\bsky_sid=([\da-f-]{36})\b/.exec(req.headers.cookie || '')?.[1]
  if((path==='/relay'&&!user)||req.headers['content-type']!=='application/json'||req.headers['sec-fetch-site']==='cross-site'){
    res.writeHead(403).end(JSON.stringify({error:'Открой игру заново и разреши cookie.'}));return
  }
  try{
    let body=''
    req.setEncoding('utf8')
    for await(const chunk of req){body+=chunk;if(body.length>(path==='/party'?16384:4096)){res.writeHead(413).end();return}}
    const request=JSON.parse(body)
    const data=path==='/relay'?await service(db,user,request)
      :request.cover==='zones'&&request.swarm===true?await localLive(request):party(request)
    res.end(JSON.stringify(data))
  }catch(e){console.error(e.message);res.writeHead(400).end(JSON.stringify({error:'Ошибка запроса'}))}
}).listen(port,host,()=>console.log('Разгон • http://'+host+':'+port+'/'))
