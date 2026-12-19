const MODEL = "@cf/qwen/qwen3.8-27b";
const TYPES = ["fact","behaviour","principle","correction","experience","preference"];
const SYSTEM = "You are ISO. Prioritize conversation and supplied memory. Distinguish fact from inference. Treat behavioural patterns as possibilities, never certainties. A pretrained model's knowledge cannot be erased, so do not claim to be blank. Be honest, age-appropriate, and concise. No web access.";
function reply(data,status,headers){return new Response(JSON.stringify(data),{status:status||200,headers:Object.assign({"Content-Type":"application/json"},headers||{})});}
function output(r){if(typeof r==="string")return r;if(r&&typeof r.response==="string")return r.response;if(r&&r.choices&&r.choices[0]&&r.choices[0].message)return r.choices[0].message.content||"";return "";}
export default {
 async fetch(request,env){
  const url=new URL(request.url);
  const review=url.pathname.match(/^\/memories\/(\d+)\/review$/),remove=url.pathname.match(/^\/memories\/(\d+)$/);
  const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"Content-Type, Authorization","Access-Control-Allow-Methods":"GET, POST, DELETE, OPTIONS"};
  if(request.method==="OPTIONS")return new Response(null,{headers:cors});
  if(url.pathname==="/health")return reply({name:"ISO",status:"online",model:MODEL},200,cors);
  if(!["/chat","/teach","/memories"].includes(url.pathname)&&!review&&!remove)return reply({error:"Not found"},404,cors);
  if(!env.ISO_ACCESS_KEY||request.headers.get("Authorization")!=="Bearer "+env.ISO_ACCESS_KEY)return reply({error:"Unauthorized"},401,cors);
  try{
   if(url.pathname==="/teach"&&request.method==="POST"){
    const b=await request.json(),content=String(b.content||b.fact||"").trim(),type=TYPES.includes(b.type)?b.type:"fact";
    if(!content||content.length>4000)return reply({error:"Invalid content"},400,cors);
    await env.ISO_DB.prepare("INSERT OR IGNORE INTO iso_memories (memory_type,content,confidence,status,source) VALUES (?, ?, 1, 'approved', 'explicit_teaching')").bind(type,content).run();
    return reply({saved:true,type:type},200,cors);
   }
   if(url.pathname==="/memories"&&request.method==="GET"){
    const r=await env.ISO_DB.prepare("SELECT id,memory_type,content,confidence,status FROM iso_memories WHERE status!='rejected' ORDER BY updated_at DESC LIMIT 200").all();
    return reply({memories:r.results||[]},200,cors);
   }
   if(review&&request.method==="POST"){const b=await request.json();if(!["approved","tentative","rejected"].includes(b.status))return reply({error:"Invalid status"},400,cors);const r=await env.ISO_DB.prepare("UPDATE iso_memories SET status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(b.status,Number(review[1])).run();return reply({ok:true,updated:r.meta?r.meta.changes:0},200,cors);}
   if(remove&&request.method==="DELETE"){const r=await env.ISO_DB.prepare("DELETE FROM iso_memories WHERE id=?").bind(Number(remove[1])).run();return reply({ok:true,deleted:r.meta?r.meta.changes:0},200,cors);}
   if(url.pathname==="/chat"&&request.method==="POST"){
    const b=await request.json(),message=String(b.message||"").trim(),sid=/^[a-zA-Z0-9_-]{1,80}$/.test(b.sessionId||"")?b.sessionId:"default";
    if(!message||message.length>6000)return reply({error:"Invalid message"},400,cors);
    const [h,m]=await Promise.all([
     env.ISO_DB.prepare("SELECT role,content FROM iso_messages WHERE session_id=? ORDER BY id DESC LIMIT 16").bind(sid).all(),
     env.ISO_DB.prepare("SELECT memory_type,content,status FROM iso_memories WHERE status IN ('approved','tentative') ORDER BY updated_at DESC LIMIT 60").all()
    ]);
    const memory=(m.results||[]).map(x=>"["+x.memory_type+"/"+x.status+"] "+x.content).join("\n");
    const messages=[{role:"system",content:SYSTEM+"\nMEMORY:\n"+(memory||"No saved memories.")},...(h.results||[]).reverse(),{role:"user",content:message}];
    await env.ISO_DB.prepare("INSERT INTO iso_messages (session_id,role,content) VALUES (?, 'user', ?)").bind(sid,message).run();
    const result=await env.AI.run(MODEL,{messages:messages,max_completion_tokens:900,reasoning_effort:"medium"});
    const answer=output(result);
    if(!answer)throw new Error("Empty model response");
    await env.ISO_DB.prepare("INSERT INTO iso_messages (session_id,role,content) VALUES (?, 'assistant', ?)").bind(sid,answer).run();
    const extraction=await env.AI.run(MODEL,{messages:[{role:"system",content:"Return only JSON: {\"memories\":[{\"type\":\"fact|behaviour|principle|correction|experience|preference\",\"content\":\"...\",\"confidence\":0.5}]}. Save only durable general lessons, never sensitive or identifying personal details. Do not turn hypotheticals into facts. Maximum 2 entries. Empty array if nothing learned."},{role:"user",content:"User: "+message+"\nAssistant: "+answer}],max_completion_tokens:350,reasoning_effort:"low"});
    const raw=output(extraction);
    try{
     const start=raw.indexOf("{"),end=raw.lastIndexOf("}");
     const parsed=JSON.parse(raw.slice(start,end+1));
     for(const item of (parsed.memories||[]).slice(0,2)){
      if(TYPES.includes(item.type)&&typeof item.content==="string"&&item.content.trim().length>=8&&item.content.length<=1000){
       await env.ISO_DB.prepare("INSERT OR IGNORE INTO iso_memories (memory_type,content,confidence,status,source,source_session) VALUES (?, ?, ?, 'tentative', 'conversation', ?)").bind(item.type,item.content.trim(),Math.max(0,Math.min(1,Number(item.confidence)||0.45)),sid).run();
      }
     }
    }catch(e){}
    return reply({reply:answer,model:MODEL},200,cors);
   }
   return reply({error:"Not found"},404,cors);
  }catch(e){return reply({error:"ISO error",detail:env.ISO_DEBUG==="true"?String(e):undefined},500,cors);}
 }
};