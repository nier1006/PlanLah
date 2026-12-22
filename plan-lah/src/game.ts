import {z} from 'zod'
import mock from './mock.json'
export const modes = z.enum(['Friday Night Run','Birthday Mission'])
export type Mode = z.infer<typeof modes>
export const venues = [
 {id:'mamak',name:'Mamak Corner',kind:'Food',cost:9,duration:35,diets:['Vegan','Vegetarian','Halal'],x:24,y:70,color:'#ffbe61',detail:'Flexible seating and a cheap bite.',closes:1380},
 {id:'mall',name:'Mall District',kind:'Shopping',cost:19,duration:35,diets:['Vegan','Vegetarian','Halal'],x:73,y:28,color:'#78bbff',detail:'Easy food options, busy pickup lane.',closes:1320},
 {id:'karaoke',name:'Karaoke Tower',kind:'Music',cost:22,duration:50,diets:[],x:40,y:25,color:'#c4a6ff',detail:'A private room. The last slot ends at 9:15 PM.',closes:1275},
 {id:'games',name:'Board-Game Café',kind:'Games',cost:15,duration:45,diets:['Vegetarian'],x:77,y:70,color:'#ff9fb9',detail:'Great for a long chat over a short game.',closes:1320},
 {id:'lrt',name:'LRT Interchange',kind:'Transport',cost:3,duration:20,diets:[],x:50,y:51,color:'#72e4cd',detail:'A central transfer with connections across town.',closes:1380},
 {id:'park',name:'Park District',kind:'Outdoors',cost:0,duration:25,diets:[],x:18,y:30,color:'#a6df76',detail:'A free stop with room for a birthday surprise.',closes:1200},
]
export const venueIds = z.enum(['mamak','mall','karaoke','games','lrt','park'])
export const friendSchema = z.object({name:z.string().min(1).max(28),budget:z.number().int().min(15).max(100),start:z.number().int().min(960).max(1110),end:z.number().int().min(1230).max(1439),diet:z.enum(['Any','Vegan','Vegetarian','Halal']),like:venueIds,hidden:z.string().min(1).max(120),origin:z.string().min(1).max(35),travel:z.number().int().min(5).max(60)})
export const scenarioSchema=z.array(friendSchema).length(4).refine(f=>new Set(f.map(p=>p.name.toLowerCase())).size===4)
export type Friend=z.infer<typeof friendSchema>
export const planSchema=z.object({mode:modes,friends:scenarioSchema,stops:z.array(venueIds).min(1).max(3),start:z.number().int().min(1020).max(1200),backup:venueIds.nullable(),booked:venueIds.nullable(),pin:z.boolean(),shield:z.boolean()}).refine(p=>new Set(p.stops).size===p.stops.length)
export type Plan=z.infer<typeof planSchema>
export const eventSchema=z.object({type:z.enum(['delay','cancellation']),friend:z.number().int().min(0).max(3),description:z.string().min(1).max(200),minutes:z.number().int().min(10).max(35)})
export type Event=z.infer<typeof eventSchema>
export const abilities=['Poll Bomb','Budget Check','Early Booking','Backup Plan','Location Pin','Split Bill Shield'] as const
export type Ability=typeof abilities[number]
export const venue=(id:string)=>venues.find(v=>v.id===id)!
export const clock=(m:number)=>`${Math.floor(m/60)%12||12}:${String(m%60).padStart(2,'0')} ${m>=720?'PM':'AM'}`
export function route(stops:Plan['stops'],start:number){
 let time=start
 return stops.map((id,i)=>{
  const location=venue(id)
  if(i) {
   const previous=venue(stops[i-1])
   time+=5+Math.round(Math.hypot(location.x-previous.x,location.y-previous.y)/5)
  }
  const arrival=time
  time+=location.duration
  return {location,arrival,end:time}
 })
}
export function generate():Friend[]{
 const names=['Nadia','Irfan','Chloe','Wei','Sofia','Amir','Ravi','Hana'].sort(()=>Math.random()-.5)
 return scenarioSchema.parse(mock.map((p,i)=>({...p,name:names[i],budget:p.budget+Math.floor(Math.random()*9)-4,travel:p.travel+Math.floor(Math.random()*11)-5,like:venues[Math.floor(Math.random()*venues.length)].id})))
}
export const mockFriends=scenarioSchema.parse(mock)
export function assess(plan:Plan,extra=0,delay=0){
 const schedule=route(plan.stops,plan.start+delay)
 const cost=schedule.reduce((sum,s)=>sum+s.location.cost,extra)
 const finish=schedule.at(-1)?.end??plan.start
 return plan.friends.map(f=>{
  const issues:string[]=[]
  if(cost>f.budget+(plan.shield?8:0)) issues.push(`RM${cost} exceeds their RM${f.budget} budget`)
  if(plan.start+delay<f.start||finish>f.end) issues.push('the itinerary conflicts with their availability')
  if(schedule.some(s=>s.end>s.location.closes+(plan.booked===s.location.id?20:0))) issues.push('a venue closes before the activity ends')
  const meals=schedule.filter(s=>['Food','Shopping','Games'].includes(s.location.kind))
  if(f.diet!=='Any'&&meals.length&&!meals.some(s=>s.location.diets.includes(f.diet))) issues.push(`no ${f.diet.toLowerCase()} food option`)
  const score=Math.max(5,Math.min(100,73+(plan.stops.includes(f.like)?17:0)+(plan.mode==='Birthday Mission'&&plan.stops.length>1?5:0)-issues.length*19-delay))
  return {name:f.name,issues,confirmed:!issues.some(i=>i.includes('budget')||i.includes('availability')),score}
 })
}
export function fallbackEvent(plan:Plan):Event{
 const results=assess(plan)
 const vulnerable=results.findIndex(r=>!r.confirmed)
 if(vulnerable>=0)return {type:'cancellation',friend:vulnerable,minutes:15,description:`${plan.friends[vulnerable].name} is about to pull out because ${results[vulnerable].issues[0]}.`}
 const friend=plan.friends.reduce((far,f,i)=>f.travel>plan.friends[far].travel?i:far,0)
 return {type:'delay',friend,minutes:plan.pin?10:20,description:`${plan.friends[friend].name} is stuck on the way from ${plan.friends[friend].origin}. The next train is delayed.`}
}
