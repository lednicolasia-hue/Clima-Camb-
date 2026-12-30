import http from 'node:http';
import {readFile} from 'node:fs/promises';
const html=await readFile(new URL('./index.html',import.meta.url));
let cache=null,busy=null,cacheAt=0;
async function weather(){
 if(cache&&Date.now()-cacheAt<600000)return cache;
 if(busy)return busy;
 busy=(async()=>{const key=process.env.WEATHERAPI_KEY;if(!key)throw Error('Configure WEATHERAPI_KEY no servidor');
 const url=new URL('https://api.weatherapi.com/v1/forecast.json');url.search=new URLSearchParams({key,q:'-23.2758,-51.2783',days:'1',aqi:'no',alerts:'no'}).toString();
 const r=await fetch(url,{signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('WeatherAPI HTTP '+r.status);const d=await r.json(),c=d.current; const codes={1000:0,1003:2,1006:3,1009:3,1030:45,1063:80,1066:71,1069:66,1072:56,1087:95,1114:75,1117:75,1135:45,1147:48,1150:51,1153:53,1168:56,1171:57,1180:80,1183:61,1186:81,1189:63,1192:82,1195:65,1198:66,1201:67,1204:66,1207:67,1210:71,1213:71,1216:73,1219:73,1222:75,1225:75,1237:77,1240:80,1243:81,1246:82,1249:66,1252:67,1255:85,1258:86,1261:77,1264:77,1273:95,1276:95,1279:95,1282:95}; let code=codes[c.condition.code];if(code===undefined){console.warn('Código fora da tabela:',c.condition.code,c.condition.text);code=3;}
 const result={temperature:c.temp_c,humidity:c.humidity,wind:c.wind_kph,code,day:c.is_day,max:d.forecast.forecastday[0].day.maxtemp_c,min:d.forecast.forecastday[0].day.mintemp_c,timestamp:c.last_updated_epoch*1000};
 if(Object.values(result).some(v=>typeof v!=='number'||!Number.isFinite(v)))throw Error('Dados inválidos');cache=result;cacheAt=Date.now();return result;})();
 try{return await busy}finally{busy=null}
}
http.createServer(async(req,res)=>{res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Cache-Control','no-store');
 const path=new URL(req.url,'http://localhost').pathname;
 if(path==='/weather.json'){try{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(await weather()))}catch(err){console.error('Falha ao buscar clima:',err.message);res.writeHead(503,{'Content-Type':'application/json'});res.end('{"error":"unavailable"}')}return}
 if(path==='/'||path==='/index.html'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html);return}res.writeHead(404);res.end();
}).listen(Number(process.env.PORT)||8080,'0.0.0.0',()=>console.log('Clima: http://localhost:8080 | demonstração: /?demo=1'));
