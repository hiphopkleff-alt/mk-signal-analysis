const http = require("http");
const https = require("https");
const PORT = Number(process.env.PORT) || 10000;
const ALLOWED_HOSTS = new Set(["api.bybit.com","biquote.io","data-api.binance.vision","api-gcp.binance.com","api.binance.com","api1.binance.com","api2.binance.com","api3.binance.com","api4.binance.com"]);

function send(res,status,data){
  const body=typeof data==="string"?data:JSON.stringify(data);
  res.writeHead(status,{"content-type":typeof data==="string"?"text/plain; charset=utf-8":"application/json; charset=utf-8","access-control-allow-origin":"*","cache-control":"no-store"});
  res.end(body);
}
async function upstream(url){
  const parsed=new URL(url);
  if(!ALLOWED_HOSTS.has(parsed.hostname)) throw new Error("Upstream host not allowed");
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),10000);
  try{
    const r=await fetch(url,{signal:controller.signal,headers:{"accept":"application/json","user-agent":"MK-Signal-Analysis/1.0"}});
    const body=await r.text();
    if(!r.ok) throw new Error(parsed.hostname+" returned HTTP "+r.status);
    return {body,contentType:r.headers.get("content-type")||"application/json"};
  }finally{clearTimeout(timer);}
}
function route(reqUrl){
  const u=new URL(reqUrl,"http://localhost");
  const p=u.pathname;
  if(p==="/health") return {url:null,health:true};
  if(p==="/api/crypto/instruments") return {url:"https://api.bybit.com/v5/market/instruments-info?category=spot"};
  if(p==="/api/crypto/binance-exchange-info") return {url:"https://data-api.binance.vision/api/v3/exchangeInfo"};
  if(p==="/api/crypto/tickers") return {url:"https://api.bybit.com/v5/market/tickers?category=spot"};
  if(p==="/api/crypto/kline"){
    const symbol=u.searchParams.get("symbol"),interval=u.searchParams.get("interval")||"15",limit=u.searchParams.get("limit")||"120";
    if(!/^[A-Z0-9]{3,30}$/.test(symbol||"")||!/^(5|15|60|240|D|W|M)$/.test(interval)||!/^[0-9]{1,3}$/.test(limit)) throw new Error("Invalid crypto candle parameters");
    return {url:"https://api.bybit.com/v5/market/kline?category=spot&symbol="+encodeURIComponent(symbol)+"&interval="+interval+"&limit="+limit};
  }
  if(p==="/api/fx/symbols") return {url:"https://biquote.io/api/symbols?"+new URLSearchParams({type:"Forex",quotedWithinDays:"7"}).toString()};
  if(p==="/api/fx/latest"){
    const symbols=u.searchParams.getAll("symbols").filter(x=>/^[A-Z0-9._-]{3,20}$/.test(x));
    if(!symbols.length||symbols.length>100) throw new Error("Provide 1 to 100 valid symbols");
    const q=new URLSearchParams();symbols.forEach(x=>q.append("symbols",x));
    return {url:"https://biquote.io/api/latest?"+q.toString()};
  }
  const ohlc=p.match(/^\/api\/fx\/([A-Z0-9._-]{3,20})\/ohlc$/);
  if(ohlc){
    const interval=u.searchParams.get("interval")||"15m",limit=u.searchParams.get("limit")||"120";
    if(!/^(1m|5m|15m|30m|1h|4h|1d|1w|1M)$/.test(interval)||!/^[0-9]{1,3}$/.test(limit)) throw new Error("Unsupported FX candle interval");
    return {url:"https://biquote.io/api/"+ohlc[1]+"/ohlc?interval="+encodeURIComponent(interval)+"&limit="+limit};
  }
  if(p==="/api/crypto/binance-tickers") return {url:"https://data-api.binance.vision/api/v3/ticker/24hr"};
  if(p==="/api/crypto/binance-ticker"){
    const symbol=u.searchParams.get("symbol");
    if(!/^[A-Z0-9]{3,30}$/.test(symbol||"")) throw new Error("Invalid symbol");
    const host="data-api.binance.vision";
    return {url:"https://"+host+"/api/v3/ticker/24hr?symbol="+encodeURIComponent(symbol)};
  }
  if(p==="/api/crypto/binance-klines"){
    const symbol=u.searchParams.get("symbol"),interval=u.searchParams.get("interval")||"15m",limit=u.searchParams.get("limit")||"120";
    if(!/^[A-Z0-9]{3,30}$/.test(symbol||"")||!/^(5m|15m|1h|4h|1d|1w|1M)$/.test(interval)||!/^[0-9]{1,3}$/.test(limit)) throw new Error("Invalid Binance candle parameters");
    return {url:"https://data-api.binance.vision/api/v3/klines?symbol="+encodeURIComponent(symbol)+"&interval="+encodeURIComponent(interval)+"&limit="+limit};
  }
  return null;
}
http.createServer(async(req,res)=>{
  try{
    const pathname=new URL(req.url,"http://localhost").pathname;
    if(req.method!=="GET")return send(res,405,{error:"Method not allowed"});
    const target=route(req.url);
    if(target&&target.health) return send(res,200,{status:"ok",service:"MK Signal Market Data API",time:new Date().toISOString()});
    if(!target) return send(res,404,{error:"Route not found"});
    const result=await upstream(target.url);
    res.writeHead(200,{"content-type":result.contentType,"access-control-allow-origin":"*","cache-control":"no-store"});
    res.end(result.body);
  }catch(e){const message=e.message||"Market provider unavailable";send(res,502,{error:message,time:new Date().toISOString()});}
}).listen(PORT,"0.0.0.0",()=>console.log("MK Signal API listening on 0.0.0.0:"+PORT));
