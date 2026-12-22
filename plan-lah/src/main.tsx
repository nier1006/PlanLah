import React,{useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {motion,MotionConfig} from 'framer-motion'
import {DndContext,closestCenter,KeyboardSensor,PointerSensor,useSensor,useSensors} from '@dnd-kit/core'
import {SortableContext,arrayMove,sortableKeyboardCoordinates,useSortable,verticalListSortingStrategy} from '@dnd-kit/sortable'
import {CSS} from '@dnd-kit/utilities'
import {create} from 'zustand'
import {persist} from 'zustand/middleware'
import {ArrowRight,CalendarDays,ChevronDown,Coffee,Compass,Gamepad2,Gift,GripVertical,Lock,MapPin,Mic,Navigation,ShoppingBag,Sparkles,TrainFront,TreePine,Users,Wallet,X,Zap} from 'lucide-react'
import {abilities,assess,clock,eventSchema,fallbackEvent,generate,mockFriends,route,scenarioSchema,venue,venues} from './game'
import type {Ability,Event,Mode,Plan} from './game'
import './style.css'

const birthday='Birthday Mission'
const opening={mode:'Friday Night Run' as Mode,friends:mockFriends,stops:[] as Plan['stops'],start:1080,backup:null,booked:null,pin:false,shield:false}
type Run={plan:Plan;phase:'plan'|'outing'|'result';actions:number;momentum:number;scouted:string[];position:string;selected:string;event:Event|null;step:number;extra:number;delay:number;absent:number[];used:Ability[];runs:number;source:string;message:string}
const fresh:Run={plan:opening,phase:'plan',actions:9,momentum:100,scouted:[],position:'lrt',selected:'lrt',event:null,step:0,extra:0,delay:0,absent:[],used:[],runs:0,source:'Mock scenario',message:''}
const useRun=create<Run>()(persist(()=>fresh,{name:'plan-lah-v1'}))
const update=useRun.setState
const colors=['#ffba75','#aac1ff','#f4a6d0','#9fe3bd']
const icons=[Coffee,ShoppingBag,Mic,Gamepad2,TrainFront,TreePine]
const toolNotes=['Reveal all four favourite venues','Reveal hidden priorities and travel times','Hold the selected venue and extend its slot','Save a scouted alternative for the outing','Reduce transport delays','Cover up to RM8 of a budget gap']
async function chaos(payload:object){
 if(import.meta.env.DEV&&import.meta.env.VITE_LIVE_AI!=='true') throw Error('Mock mode')
 const result=await fetch('/.netlify/functions/chaos',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(9500)})
 if(!result.ok)throw Error('Unavailable')
 return result.json()
}
function SortableStop({id,arrival,remove}:{id:string;arrival:number;remove:()=>void}){
 const {attributes,listeners,setNodeRef,transform,transition}=useSortable({id})
 return <div className="slot" ref={setNodeRef} style={{transform:CSS.Transform.toString(transform),transition}}><button className="grip" aria-label={`Reorder ${venue(id).name}`} {...attributes} {...listeners}><GripVertical size={16}/></button><span><strong>{venue(id).name}</strong><small>{clock(arrival)} · RM{venue(id).cost}</small></span><button className="icon-button" aria-label={`Remove ${venue(id).name}`} onClick={remove}><X size={15}/></button></div>
}
function App(){
 const s=useRun()
 const {plan,phase}=s
 const [busy,setBusy]=useState(false)
 const [modeOpen,setModeOpen]=useState(false)
 useEffect(()=>{
  const initial=useRun.getState()
  if((!import.meta.env.DEV||import.meta.env.VITE_LIVE_AI==='true')&&initial.source==='Mock scenario'&&initial.actions===9&&!initial.plan.stops.length&&initial.phase==='plan') void restart(initial.plan.mode)
 },[])
 const selected=venue(s.selected)
 const schedule=route(plan.stops,plan.start)
 const current=phase==='plan'?s.position:s.event?'lrt':plan.stops[Math.min(s.step,plan.stops.length-1)]||'lrt'
 const active=venue(current)
 const ready=s.scouted.includes(selected.id)
 const cost=schedule.reduce((t,a)=>t+a.location.cost,0)
 const unlocked=Math.min(6,3+s.runs)
 const sensors=useSensors(useSensor(PointerSensor,{activationConstraint:{distance:5}}),useSensor(KeyboardSensor,{coordinateGetter:sortableKeyboardCoordinates}))
 const changePlan=(patch:Partial<Plan>)=>update({plan:{...plan,...patch}})
 const spend=(patch:Partial<Run>)=>update({actions:s.actions-1,momentum:Math.max(0,s.momentum-5),...patch})
 async function restart(mode:Mode){
  setModeOpen(false)
  setBusy(true)
  let friends=import.meta.env.DEV&&s.runs===0?mockFriends:generate()
  let source=friends===mockFriends?'Mock scenario':'Built-in scenario'
  try{friends=scenarioSchema.parse(await chaos({action:'scenario',mode}));source='Gemini scenario'}catch{}
  update({...fresh,plan:{...opening,mode,friends},runs:s.runs,source})
  setBusy(false)
 }
 async function send(){
  setBusy(true)
  let event=fallbackEvent(plan)
  try{event=eventSchema.parse(await chaos({action:'event',plan}))}catch{}
  update({phase:'outing',event,absent:assess(plan).flatMap((r,i)=>!r.confirmed&&i!==event.friend?[i]:[])})
  setBusy(false)
 }
 function useTool(tool:Ability){
  const patch:Partial<Plan>={}
  if(tool==='Early Booking')patch.booked=plan.stops.find(id=>id===selected.id)??null
  if(tool==='Backup Plan')patch.backup=plan.stops.some(id=>id===selected.id)?null:selected.id as Plan['stops'][number]
  if(tool==='Location Pin')patch.pin=true
  if(tool==='Split Bill Shield')patch.shield=true
  spend({plan:{...plan,...patch},used:[...s.used,tool],message:`${tool} used`})
 }
 function resolve(response:'wait'|'ride'|'continue'|'backup'){
  const event=s.event!
  const delay=event.type==='delay'&&response==='wait'?Math.max(0,event.minutes-(plan.pin?10:0)):0
  const newPlan=response==='backup'&&plan.backup?{...plan,stops:[plan.backup],start:Math.max(plan.start,...plan.friends.map(f=>f.start))}:plan
  const extra=response==='ride'?8:0
  const results=assess(newPlan,extra,delay)
  const absent=results.flatMap((r,i)=>!r.confirmed||(i===event.friend&&response==='continue')?[i]:[])
  update({event:null,plan:newPlan,step:0,delay,extra,absent,momentum:Math.max(0,s.momentum-(response==='backup'?12:0)),message:response==='wait'?(delay?`The group waited ${delay} minutes.`:'The shared location pin helped the group catch up.'):response==='ride'?'The group booked a ride for RM8 each.':response==='backup'?'The group switched to the backup stop.':`${plan.friends[event.friend].name} dropped out.`})
 }
 function advance(){
  if(s.step+1<plan.stops.length)update({step:s.step+1})
  else update({phase:'result',runs:s.runs+1})
 }
 const results=assess(plan,s.extra,s.delay)
 const attended=4-s.absent.length
 const avg=Math.round(results.reduce((n,r,i)=>n+(s.absent.includes(i)?0:Math.max(0,r.score-Math.floor((100-s.momentum)/10))),0)/4)
 const grade=attended===4&&avg>=78?'S':attended===4?'A':attended===3?'B':attended===2?'C':attended===1?'D':'F'
 return <MotionConfig reducedMotion="user"><div className="shell">
  <header className="top"><div className="brand"><span className="logo"><Navigation size={20} fill="currentColor"/></span><div>Plan Lah!<small>THE IMPOSSIBLE HANGOUT</small></div></div><div className="mode-wrap"><button className="outline mode" disabled={busy} onClick={()=>setModeOpen(!modeOpen)}>{plan.mode===birthday?<Gift size={16}/>:<CalendarDays size={16}/>} {plan.mode} <ChevronDown size={14}/></button>{modeOpen&&<div className="dropdown">{(['Friday Night Run',birthday] as Mode[]).map(m=><button key={m} onClick={()=>void restart(m)}>{m}{m===plan.mode?' · New run':''}</button>)}</div>}</div></header>
  <section className="intro"><div><div className="phase"><i/> {phase==='plan'?'PHASE 01 / PLANNING':phase==='outing'?'PHASE 02 / THE OUTING':'OUTING COMPLETE'}</div><h1>{phase==='plan'?'Make it happen.':phase==='outing'?'Keep them together.':'Did it happen?'}</h1><p>{phase==='plan'?(plan.mode===birthday?`Plan a surprise for ${plan.friends[0].name}. The destination stays out of their invite.`:'Scout the city, build an itinerary and get the group to show up.'):phase==='outing'?'Get the group to the final stop.':'See who made it and how the plan landed.'}</p></div><div className="stats"><span><Zap size={18}/><b>{s.actions}</b> actions</span><span><Users size={18}/><b>{s.momentum}%</b> momentum</span></div></section>
  <main className="layout">
   <section className="panel city"><div className="panel-title"><span><Compass size={19}/> City map</span><small>KUALA LUMPUR</small></div>
    <div className="map">
      <div className="roads" aria-hidden="true">{[[-10,31,12],[0,56,-18],[-3,79,8],[25,34,74],[53,34,78],[77,36,97],[2,18,3],[7,92,-9]].map(([x,y,a],i)=><i key={i} style={{left:x+'%',top:y+'%',transform:`rotate(${a}deg)`}}/>)}</div>
      <svg className="map-route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points={schedule.map(({location})=>`${location.x},${location.y}`).join(' ')} fill="none" stroke="#a5f1c8" strokeWidth="2" strokeDasharray="5 5" vectorEffect="non-scaling-stroke"/></svg>
      {venues.map((v,i)=>{const Icon=icons[i];return <button key={v.id} aria-pressed={s.selected===v.id} className={`marker ${s.selected===v.id?'selected':''}`} style={{left:v.x+'%',top:v.y+'%',color:v.color}} onClick={()=>update({selected:v.id})}><span><Icon size={22}/></span><strong>{v.name}</strong></button>})}
      {phase==='plan'?<motion.div className="you" initial={false} animate={{left:active.x+'%',top:active.y+'%'}}><Navigation size={12} fill="currentColor"/></motion.div>:plan.friends.map((f,i)=><motion.div key={f.name} className="you friend-pin" title={f.name} initial={{left:'50%',top:'51%'}} animate={{left:(s.absent.includes(i)?50:active.x+(i-1.5)*5)+'%',top:(s.absent.includes(i)?57+i*4:active.y-13)+'%'}} transition={{duration:.65,delay:i*.07}} style={{background:colors[i]}}>{f.name[0]}</motion.div>)}
    </div>
    <div className="venue-bar"><div><strong>{selected.name}</strong><small>{ready?`RM${selected.cost} · ${selected.duration} min · closes ${clock(selected.closes)}`:`${selected.kind} · Scout to reveal details`}</small>{ready&&<small>{selected.detail}</small>}</div>{phase==='plan'&&(ready?<button className="outline" disabled={busy||plan.stops.length===3||plan.stops.some(id=>id===selected.id)} onClick={()=>changePlan({stops:[...plan.stops,selected.id as Plan['stops'][number]]})}>Add stop</button>:<button className="outline" disabled={busy||!s.actions} onClick={()=>spend({position:selected.id,scouted:[...s.scouted,selected.id]})}><MapPin size={15}/> Scout</button>)}</div>
   </section>
   <aside className="panel side">
    {phase==='plan'?<><div className="panel-title"><span><CalendarDays size={19}/> Your itinerary</span><small>{plan.stops.length} / 3 STOPS</small></div><div className="side-body"><label className="time">Meet at <select value={plan.start} onChange={e=>changePlan({start:Number(e.target.value)})}>{Array.from({length:13},(_,i)=>1020+i*15).map(t=><option key={t} value={t}>{clock(t)}</option>)}</select></label>
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={({active,over})=>{if(over&&active.id!==over.id)changePlan({stops:arrayMove(plan.stops,plan.stops.findIndex(id=>id===active.id),plan.stops.findIndex(id=>id===over.id))})}}>
    <SortableContext items={plan.stops} strategy={verticalListSortingStrategy}>{schedule.map(({location,arrival})=><SortableStop key={location.id} id={location.id} arrival={arrival} remove={()=>changePlan({stops:plan.stops.filter(id=>id!==location.id)})}/>)}</SortableContext></DndContext>
    {Array.from({length:3-plan.stops.length},(_,i)=><div className="empty" key={i}><span>{String(plan.stops.length+i+1).padStart(2,'0')}</span> Add a scouted venue</div>)}
    <div className="cost"><span><Wallet size={16}/> Per person</span><strong>RM{cost}</strong></div><button className="primary" disabled={busy||!plan.stops.length} onClick={()=>void send()}>{busy?'Coordinating…':'Send the plan'} <ArrowRight size={17}/></button></div></>:
    phase==='outing'?<><div className="panel-title"><span><TrainFront size={19}/> Outing live</span><small>{attended} / 4 ATTENDING</small></div><div className="side-body"><h2>{s.event?s.event.type==='delay'?'Transport delay':'Possible cancellation':active.name}</h2>{s.event&&plan.mode===birthday&&<p>{plan.friends[0].name}’s invite only shows the meeting time. The destination is revealed on arrival.</p>}<p aria-live="polite">{s.event?.description||s.message}</p>{!s.event&&<p>{clock(route(plan.stops,plan.start+s.delay)[s.step].arrival)} · Stop {s.step+1} of {plan.stops.length}</p>}{s.event?<div className="responses">{s.event.type==='delay'&&<><button className="outline" onClick={()=>resolve('wait')}>Wait for them</button><button className="outline" onClick={()=>resolve('ride')}>Book a ride · RM8 each</button></>}{plan.backup&&<button className="outline" onClick={()=>resolve('backup')}>Switch to {venue(plan.backup).name}</button>}<button className="primary" onClick={()=>resolve('continue')}>Continue without them <ArrowRight size={16}/></button></div>:<button className="primary" onClick={advance}>{s.step+1<plan.stops.length?'Travel to next stop':'Finish the outing'} <ArrowRight size={16}/></button>}</div></>:
    <><div className="panel-title"><span><Sparkles size={19}/> Run results</span><small>{attended} / 4 ATTENDED</small></div><div className="side-body"><div className="grade">{grade}</div><h2>{['It Actually Happened','Everyone Came','One Person Missed Out','Changed Venue Three Times','Still Deciding in the Group Chat','Next Time Lah'][['S','A','B','C','D','F'].indexOf(grade)]}</h2><p>{avg}% group satisfaction</p>{s.runs<=3&&<p>Unlocked {abilities[2+s.runs]}</p>}<button className="primary" disabled={busy} onClick={()=>void restart(plan.mode)}>{busy?'Finding friends…':'Play again'} <ArrowRight size={16}/></button></div></>}
   </aside>
  </main>
  <section className="panel friends"><div className="panel-title"><span><Users size={19}/> The group chat</span><small>{s.source.toUpperCase()}</small></div><div className="friend-grid">{plan.friends.map((f,i)=><article key={f.name}><div className="friend-head"><span className="avatar" style={{background:colors[i]}}>{f.name[0]}</span><div><strong>{f.name}</strong><small>{plan.mode===birthday&&i===0?'Birthday guest':f.origin}</small></div></div><div className="friend-info"><span><Wallet size={14}/> RM{f.budget}</span><span><CalendarDays size={14}/> {clock(f.start)}–{clock(f.end)}</span></div><small>{f.diet==='Any'?'No dietary restrictions':f.diet}</small>{s.used.includes('Poll Bomb')&&<small>Likes {venue(f.like).name}</small>}{s.used.includes('Budget Check')&&<small>{f.travel} min away · {f.hidden}</small>}{phase!=='plan'&&<small>{s.absent.includes(i)?'Dropped out':s.event?.friend===i?'Checking in':'Confirmed'}{phase==='result'&&!s.absent.includes(i)?` · ${Math.max(0,results[i].score-Math.floor((100-s.momentum)/10))}% satisfied`:''}</small>}{phase==='result'&&results[i].issues.map(issue=><small key={issue}>{issue}</small>)}</article>)}</div></section>
  {phase==='plan'&&<section className="panel toolkit"><div className="panel-title"><span><Sparkles size={19}/> Planning toolkit</span><small>{unlocked} / 6 UNLOCKED</small></div><div className="tools">{abilities.map((tool,i)=><button className="outline" title={toolNotes[i]} key={tool} disabled={busy||i>=unlocked||!s.actions||s.used.includes(tool)||(tool==='Early Booking'&&!plan.stops.some(id=>id===selected.id))||(tool==='Backup Plan'&&(!ready||plan.stops.some(id=>id===selected.id)))} onClick={()=>useTool(tool)}>{i>=unlocked?<Lock size={14}/>:<Zap size={14}/>}<span>{tool}<small>{toolNotes[i]}</small></span></button>)}</div><div className="tool-status" aria-live="polite">{s.message}</div></section>}
 </div></MotionConfig>
}
createRoot(document.getElementById('root')!).render(<App/>)
