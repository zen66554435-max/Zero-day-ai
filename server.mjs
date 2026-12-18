// ZERO DAY — multi-provider AI gateway. User API keys are request-scoped and never persisted.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT=resolve(fileURLToPath(new URL('.',import.meta.url)));
const PORT=Number(process.env.PORT||3000);
const LIMIT=12000;
const providers={
 openai:{kind:'openai',url:'https://api.openai.com/v1/chat/completions'},
 groq:{kind:'openai',url:'https://api.groq.com/openai/v1/chat/completions'},
 openrouter:{kind:'openai',url:'https://openrouter.ai/api/v1/chat/completions'},
 deepseek:{kind:'openai',url:'https://api.deepseek.com/chat/completions'},
 mistral:{kind:'openai',url:'https://api.mistral.ai/v1/chat/completions'},
 together:{kind:'openai',url:'https://api.together.xyz/v1/chat/completions'},
 xai:{kind:'openai',url:'https://api.x.ai/v1/chat/completions'},
 gemini:{kind:'gemini',url:'https://generativelanguage.googleapis.com/v1beta/models/'}
};
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon'};
const hits=new Map();
function send(res,status,data,type='application/json; charset=utf-8'){res.writeHead(status,{'Content-Type':type,'X-Content-Type-Options':'nosniff','Cache-Control':'no-store'});res.end(typeof data==='string'?data:JSON.stringify(data))}
async function readBody(req){let raw='';for await(const part of req){raw+=part;if(raw.length>200000)throw new Error('حجم الطلب كبير جداً')}return JSON.parse(raw)}
async function chat(req,res){
 const ip=req.socket.remoteAddress||'unknown',now=Date.now(),recent=(hits.get(ip)||[]).filter(t=>now-t<60000);
 if(recent.length>=30)return send(res,429,{error:'طلبات كثيرة. انتظر قليلاً ثم حاول مجدداً.'});
 hits.set(ip,[...recent,now]);
 let body;try{body=await readBody(req)}catch{return send(res,400,{error:'بيانات الطلب غير صالحة'})}
 const {provider,apiKey,model,messages}=body||{},config=providers[provider];
 if(!config)return send(res,400,{error:'المزوّد المحدد غير مدعوم'});
 if(typeof apiKey!=='string'||apiKey.length<8||apiKey.length>500)return send(res,400,{error:'أدخل مفتاح API صالحاً'});
 if(typeof model!=='string'||!model.trim()||model.length>160||/[\r\n]/.test(model))return send(res,400,{error:'معرّف النموذج غير صالح'});
 if(!Array.isArray(messages)||!messages.length||messages.length>40)return send(res,400,{error:'لا توجد رسائل صالحة'});
 const clean=messages.slice(-30).map(m=>({role:m.role==='assistant'?'assistant':'user',content:String(m.text||'').slice(0,LIMIT)}));
 if(config.kind==='gemini'){
  const contents=clean.map(m=>({role:m.role==='assistant'?'model':'user',parts:[{text:m.content}]}));
  const url=config.url+encodeURIComponent(model)+':generateContent';
  try{const upstream=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':apiKey},body:JSON.stringify({systemInstruction:{parts:[{text:'أنت ZERO DAY، مساعد ذكي دقيق وعملي. أجب بلغة المستخدم.'}]},contents}),signal:AbortSignal.timeout(90000)});
   const data=await upstream.json();if(!upstream.ok)return send(res,502,{error:data.error?.message||'رفض مزوّد Gemini الطلب'});
   const reply=data.candidates?.[0]?.content?.parts?.map(p=>p.text||'').join('')||'';if(!reply)return send(res,502,{error:'لم يُرجع النموذج نصاً'});return send(res,200,{reply});
  }catch(e){return send(res,502,{error:e.name==='TimeoutError'?'انتهت مهلة الاتصال بالمزوّد':'تعذر الاتصال بمزوّد النموذج'})}
 }
 const msgs=[{role:'system',content:'أنت ZERO DAY، مساعد ذكي دقيق وعملي. أجب بلغة المستخدم.'},...clean];
 try{const upstream=await fetch(config.url,{method:'POST',headers:{'Content-Type':'application/json','Authorization:'+' Bearer '+apiKey,...(provider==='openrouter'?{'HTTP-Referer':'https://zero-day-ai.onrender.com','X-Title':'ZERO DAY'}:{})},body:JSON.stringify({model,messages:msgs,temperature:0.7}),signal:AbortSignal.timeout(90000)});
  const data=await upstream.json();if(!upstream.ok)return send(res,502,{error:data.error?.message||data.message||'رفض مزوّد النموذج الطلب'});
  const reply=data.choices?.[0]?.message?.content;if(typeof reply!=='string'||!reply)return send(res,502,{error:'لم يُرجع النموذج نصاً'});return send(res,200,{reply});
 }catch(e){return send(res,502,{error:e.name==='TimeoutError'?'انتهت مهلة الاتصال بالمزوّد':'تعذر الاتصال بمزوّد النموذج'})}
}
createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(req.method==='POST'&&url.pathname==='/api/chat')return chat(req,res);
 if(url.pathname==='/api/health'&&req.method==='GET')return send(res,200,{status:'ok',service:'ZERO DAY',providers:Object.keys(providers)});
 if(req.method!=='GET'&&req.method!=='HEAD')return send(res,405,{error:'Method not allowed'});
 let pathname;try{pathname=decodeURIComponent(url.pathname)}catch{return send(res,400,'Bad path','text/plain')}
 if(pathname==='/')pathname='/index.html';
 const file=resolve(ROOT,'.'+pathname);
 if(file!==ROOT&&!file.startsWith(ROOT+sep))return send(res,404,'Not found','text/plain');
 try{const data=await readFile(file);res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','X-Content-Type-Options':'nosniff'});return res.end(req.method==='HEAD'?undefined:data)}
 catch{return send(res,404,'Not found','text/plain')}
}).listen(PORT,()=>console.log('ZERO DAY listening on '+PORT));
