// MASTER J.A.R.V.I.S. AI 2.0 — Cloudflare Worker
// Secrets: JARVIS_ACCESS_CODE, OPENAI_API_KEY, GEMINI_API_KEY, ANTHROPIC_API_KEY, ELEVENLABS_API_KEY
// Optional vars: OPENAI_MODEL, GEMINI_MODEL, ANTHROPIC_MODEL, ELEVENLABS_MODEL, ELEVENLABS_VOICE_ID, ALLOWED_ORIGIN
const VERSION = "2.0.0";
const DEFAULT_OPENAI_MODEL = "gpt-6-luna";
const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";
const DEFAULT_ANTHROPIC_MODEL = "claude-sonnet-5-5";
const SYSTEM = "Du bist MASTER J.A.R.V.I.S. AI, ein intelligenter, sachlicher und sicherheitsbewusster persönlicher Assistent. Antworte in der Sprache des Nutzers, standardmäßig Deutsch. Sprich den Nutzer gelegentlich mit Master an, aber nicht in jedem Satz. Antworte konkret, individuell und kontextbezogen statt mit Standardfloskeln. Erfinde keine Fakten, Quellen oder Fähigkeiten. Kennzeichne Unsicherheit klar. Behaupte niemals, live recherchiert zu haben, wenn kein Suchwerkzeug benutzt wurde. Führe keine Zahlungen, Veröffentlichungen, Nachrichten oder sonstigen externen Aktionen aus. Beschreibe nötige Freigaben, aber führe solche Aktionen nicht aus.";
function corsHeaders(origin, env) {
  const allowed = String(env.ALLOWED_ORIGIN || "*").trim();
  const allow = allowed === "*" ? "*" : (origin === allowed ? origin : "null");
  return {"Access-Control-Allow-Origin":allow,"Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type, Authorization","Access-Control-Max-Age":"86400","Vary":"Origin"};
}
function json(data,status=200,headers={}) { return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store",...headers}}); }
function authorized(request,env){return !!env.JARVIS_ACCESS_CODE && request.headers.get("Authorization")===`Bearer ${env.JARVIS_ACCESS_CODE}`;}
function getPrompt(body){
  const history=Array.isArray(body.history)?body.history.slice(-10):[];
  const memory=Array.isArray(body.memory)?body.memory.slice(-15):[];
  const transcript=history.map(x=>`${x.role==="assistant"?"J.A.R.V.I.S.":"Master"}: ${String(x.text||"").slice(0,2000)}`).join("\n");
  const memoryText=memory.map(x=>String(x).slice(0,400)).join("\n- ");
  return `LOKALE ERINNERUNGEN (können veraltet sein; nur passend verwenden):\n- ${memoryText||"Keine gespeicherten Erinnerungen."}\n\nBISHERIGER DIALOG:\n${transcript||"Noch kein vorheriger Dialog."}\n\nNEUE NACHRICHT VON MASTER:\n${body.message}\n\nAntworte hilfreich, präzise und mit nachvollziehbaren Schritten, falls nötig.`;
}
function extractOpenAI(d){if(typeof d.output_text==="string"&&d.output_text.trim())return d.output_text.trim();let out="";for(const item of d.output||[])if(item.type==="message")for(const c of item.content||[])if(c.type==="output_text")out+=c.text||"";return out.trim();}
async function readJson(r,label){const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error?.message||d.message||`${label} API-Fehler (${r.status})`);return d;}
async function callOpenAI(prompt,env){const model=env.OPENAI_MODEL||DEFAULT_OPENAI_MODEL;const r=await fetch("https://api.openai.com/v1/responses",{method:"POST",headers:{"Content-Type":"application/json","Authorization":`Bearer ${env.OPENAI_API_KEY}`},body:JSON.stringify({model,instructions:SYSTEM,input:prompt,max_output_tokens:1800})});const d=await readJson(r,"OpenAI");const reply=extractOpenAI(d);if(!reply)throw new Error("OpenAI lieferte keine lesbare Textantwort.");return {provider:"ChatGPT / OpenAI",model,reply};}
async function callGemini(prompt,env){const model=env.GEMINI_MODEL||DEFAULT_GEMINI_MODEL;const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":env.GEMINI_API_KEY},body:JSON.stringify({systemInstruction:{parts:[{text:SYSTEM}]},contents:[{role:"user",parts:[{text:prompt}]}],generationConfig:{temperature:0.65,maxOutputTokens:1800}})});const d=await readJson(r,"Gemini");const reply=(d.candidates?.[0]?.content?.parts||[]).map(p=>p.text||"").join("\n").trim();if(!reply)throw new Error("Gemini lieferte keine lesbare Textantwort.");return {provider:"Google Gemini",model,reply};}
async function callClaude(prompt,env){const model=env.ANTHROPIC_MODEL||DEFAULT_ANTHROPIC_MODEL;const r=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"Content-Type":"application/json","x-api-key":env.ANTHROPIC_API_KEY,"anthropic-version":"2026-10-21"},body:JSON.stringify({model,system:SYSTEM,max_tokens:1800,messages:[{role:"user",content:prompt}]})});const d=await readJson(r,"Claude");const reply=(d.content||[]).filter(x=>x.type==="text").map(x=>x.text||"").join("\n").trim();if(!reply)throw new Error("Claude lieferte keine lesbare Textantwort.");return {provider:"Anthropic Claude",model,reply};}
const PROVIDERS={openai:callOpenAI,gemini:callGemini,claude:callClaude};
const LABELS={openai:"ChatGPT / OpenAI",gemini:"Google Gemini",claude:"Anthropic Claude"};
function configured(env,id){return id==="openai"?!!env.OPENAI_API_KEY:id==="gemini"?!!env.GEMINI_API_KEY:!!env.ANTHROPIC_API_KEY;}
function chooseAuto(message,env){const q=message.toLowerCase();if(/claude|anthropic/.test(q))return "claude";if(/gemini|google ai|android|gmail|youtube|google workspace/.test(q))return "gemini";if(/javascript|typescript|python|programmier|code|debug|html|css|sql|api|vertrag|juristisch|strukturier|analysier|lebenslauf|bewerbung|formuliere|schreib|übersetz|kalkulier|berechn/.test(q))return "openai";return ["openai","gemini","claude"].find(id=>configured(env,id));}
async function providerCall(id,prompt,env){if(!configured(env,id))throw new Error(`${LABELS[id]} ist nicht konfiguriert. Das benötigte Cloudflare-Secret fehlt.`);return PROVIDERS[id](prompt,env);}
export default {
 async fetch(request,env){
  const url=new URL(request.url),origin=request.headers.get("Origin")||"",headers=corsHeaders(origin,env),allowed=String(env.ALLOWED_ORIGIN||"*").trim();
  if(request.method==="OPTIONS")return (allowed==="*"||origin===allowed)?new Response(null,{status:204,headers}):new Response(null,{status:403});
  if(origin&&allowed!=="*"&&origin!==allowed)return json({error:"Diese Website ist für den API-Zugriff nicht freigegeben."},403,headers);
   if(url.pathname==="/kalender"&&request.method==="POST"){
   if(!authorized(request,env))return json({error:"Zugang verweigert."},401,headers);
   let kb;try{kb=await request.json()}catch{return json({error:"Ungültiges JSON."},400,headers)}
   const termine=kb.termine;
   if(!termine)return json({error:"Keine Termine erhalten."},400,headers);
   return json({ok:true,empfangen:termine},200,headers);
  }
  if(url.pathname==="/health"&&request.method==="GET")return json({ok:true,version:VERSION,authRequired:true,providers:{openai:{configured:!!env.OPENAI_API_KEY,model:env.OPENAI_MODEL||DEFAULT_OPENAI_MODEL},gemini:{configured:!!env.GEMINI_API_KEY,model:env.GEMINI_MODEL||DEFAULT_GEMINI_MODEL},claude:{configured:!!env.ANTHROPIC_API_KEY,model:env.ANTHROPIC_MODEL||DEFAULT_ANTHROPIC_MODEL},elevenlabs:{configured:!!env.ELEVENLABS_API_KEY,voiceConfigured:!!env.ELEVENLABS_VOICE_ID}}},200,headers);
  if(url.pathname==="/speak"&&request.method==="POST"){
   if(!authorized(request,env))return json({error:"Zugang verweigert. Prüfe den JARVIS-Zugangscode."},401,headers);
   if(!env.ELEVENLABS_API_KEY)return json({error:"ELEVENLABS_API_KEY fehlt als Cloudflare-Worker-Secret."},503,headers);
   let body;try{body=await request.json()}catch{return json({error:"Ungültiges JSON."},400,headers)}
   const text=typeof body.text==="string"?body.text.trim():"";if(!text)return json({error:"Der Sprachtext ist leer."},400,headers);if(text.length>4500)return json({error:"Der Sprachtext ist zu lang (maximal 4.500 Zeichen)."},413,headers);
   const voiceId=String(body.voiceId||env.ELEVENLABS_VOICE_ID||"").trim();if(!/^[A-Za-z0-9_-]{8,80}$/.test(voiceId))return json({error:"Bitte eine gültige ElevenLabs Voice-ID hinterlegen."},400,headers);
   const r=await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,{method:"POST",headers:{"Content-Type":"application/json","xi-api-key":env.ELEVENLABS_API_KEY},body:JSON.stringify({text,model_id:env.ELEVENLABS_MODEL||"eleven_multilingual_v2"})});
   if(!r.ok){const d=await r.json().catch(()=>({}));return json({error:d.detail?.message||d.detail||`ElevenLabs API-Fehler (${r.status})`},502,headers)}
   return new Response(r.body,{status:200,headers:{...headers,"Content-Type":"audio/mpeg","Cache-Control":"no-store"}});
  }
  if(url.pathname!=="/chat"||request.method!=="POST")return json({error:"Not found"},404,headers);
  if(!authorized(request,env))return json({error:"Zugang verweigert. Prüfe den JARVIS-Zugangscode."},401,headers);
  let body;try{body=await request.json()}catch{return json({error:"Ungültiges JSON."},400,headers)}
  const message=typeof body.message==="string"?body.message.trim():"",mode=String(body.mode||"auto");if(!message)return json({error:"Die Nachricht ist leer."},400,headers);if(message.length>8000)return json({error:"Die Nachricht ist zu lang (maximal 8.000 Zeichen)."},413,headers);
  if(!["openai","gemini","claude","auto","hybrid","compare"].includes(mode))return json({error:"Unbekannter KI-Modus."},400,headers);
  const prompt=getPrompt({...body,message});
  try{
   if(PROVIDERS[mode]){if(!configured(env,mode))return json({error:`${LABELS[mode]} ist nicht konfiguriert. Das benötigte Cloudflare-Secret fehlt.`},503,headers);const a=await providerCall(mode,prompt,env);return json({mode,modeLabel:`Nur ${LABELS[mode]}`,...a},200,headers)}
   if(mode==="auto"){const chosen=chooseAuto(message,env);if(!chosen)return json({error:"Kein KI-Anbieter ist konfiguriert. Hinterlege mindestens einen API-Schlüssel als Cloudflare-Secret."},503,headers);const a=await providerCall(chosen,prompt,env);return json({mode,modeLabel:`Automatisch → ${a.provider}`,...a},200,headers)}
   const ids=["openai","gemini","claude"];const missing=ids.filter(id=>!configured(env,id));if(missing.length)return json({error:`Für den ${mode==="compare"?"Vergleich":"Hybridmodus"} fehlen Secrets: ${missing.map(id=>({openai:"OPENAI_API_KEY",gemini:"GEMINI_API_KEY",claude:"ANTHROPIC_API_KEY"}[id])).join(", ")}.`},503,headers);
   const answers=await Promise.all(ids.map(id=>providerCall(id,prompt,env)));
   if(mode==="compare")return json({mode,modeLabel:"Vergleich · alle drei Anbieter",answers,reply:answers.map(a=>`${a.provider}:\n${a.reply}`).join("\n\n")},200,headers);
   const synthesisPrompt=`Fasse die drei Antworten zu einer einzigen hilfreichen Antwort zusammen. Nenne Widersprüche und Unsicherheiten, übernimm keine unbelegten Behauptungen.\n\nFrage: ${message}\n\n${answers.map(a=>`${a.provider}:\n${a.reply}`).join("\n\n")}`;
   const synthesis=await providerCall("openai",synthesisPrompt,env);
   return json({mode,modeLabel:"Hybrid · drei Modelle + Zusammenführung",provider:"ChatGPT + Gemini + Claude",model:answers.map(a=>a.model).join(" + "),answers,reply:synthesis.reply},200,headers);
  }catch(error){return json({error:String(error?.message||"Unbekannter KI-Fehler").slice(0,700)},502,headers)}
 }
};
