import {eventSchema, modes, planSchema, scenarioSchema} from '../../src/game'
import {z} from 'zod'

export default async function handler(request:Request){
 if(request.method!=='POST') return new Response(null,{status:405})
 const key=process.env.GEMINI_API_KEY
 if(!key) return Response.json({error:'Gemini is unavailable'},{status:503})
 try{
  const input=z.discriminatedUnion('action',[
   z.object({action:z.literal('scenario'),mode:modes}),
   z.object({action:z.literal('event'),plan:planSchema})
  ]).parse(await request.json())
  const prompt=input.action==='scenario'
   ? `Generate a coherent Malaysian hangout puzzle for ${input.mode}. Return only a JSON array of exactly four unique fictional friends. Include name, budget (15–100 RM), start (960–1110 minutes since midnight), end (1230–1439), diet (Any, Vegan, Vegetarian, Halal), like (mamak, mall, karaoke, games, lrt, park), hidden (short previous encounter or priority), origin (KL neighbourhood), travel (5–60 minutes). All four should be able to attend an affordable outing starting at 18:30.`
   : `Generate one complication targeting the weakest point of this fictional itinerary. Venue costs and durations are mamak 9/35, mall 19/35, karaoke 22/50, games 15/45, lrt 3/20, park 0/25. JSON object only: type (delay or cancellation), friend (zero-based index), description (short explanation), minutes (10–35). Data: ${JSON.stringify(input.plan)}`
  const model=process.env.GEMINI_MODEL||'gemini-2.5-flash'
  const response=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,{
   method:'POST',headers:{'content-type':'application/json','x-goog-api-key':key},
   body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{responseMimeType:'application/json',thinkingConfig:{thinkingBudget:0}}}),
   signal:AbortSignal.timeout(8000)
  })
  if(!response.ok) return Response.json({error:'Gemini request failed'},{status:502})
  const payload=await response.json()
  const data=JSON.parse(payload.candidates[0].content.parts.map((p:{text:string})=>p.text).join(''))
  return Response.json((input.action==='scenario'?scenarioSchema:eventSchema).parse(data))
 }catch{
  return Response.json({error:'Scenario or complication unavailable'},{status:422})
 }
}
