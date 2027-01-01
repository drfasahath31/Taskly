import {useState,useEffect} from 'react'
import {useLiveQuery} from 'dexie-react-hooks'
import {db,Task,Goal,day} from './db'

interface Timer{id:string;mode:string;minutes:number;acc:number;startedAt:number;taskId:string}
const fresh=(mode='Focus',minutes=25,taskId=''):Timer=>({id:crypto.randomUUID(),mode,minutes,acc:0,startedAt:0,taskId})
const load=():Timer=>{try{return JSON.parse(localStorage.getItem('timer')!)||fresh()}catch{return fresh()}}
const PRESETS:[string,number][]=[['Focus',25],['Short break',5],['Long break',15],['Stopwatch',0]]
const clock=(s:number)=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`

export function Focus({tasks}:{tasks:Task[]}){
  const [t,setT]=useState(load),[,tick]=useState(0),[msg,setMsg]=useState('')
  const sessions=useLiveQuery(()=>db.sessions.orderBy('endedAt').reverse().toArray())||[]
  const save=(n:Timer)=>{localStorage.setItem('timer',JSON.stringify(n));setT(n)}
  // Time comes from timestamps, so it stays right after backgrounding or reload.
  const elapsed=Math.floor((t.acc+(t.startedAt?Date.now()-t.startedAt:0))/1000),total=t.minutes*60
  async function finish(seconds:number,endedAt=Date.now()){
    if(!t.mode.includes('break')&&seconds>0)await db.sessions.put({id:t.id,taskId:t.taskId,seconds,endedAt:new Date(endedAt).toISOString()})
    save(fresh(t.mode,t.minutes,t.taskId));setMsg('Session complete. Well done!')
  }
  useEffect(()=>{const i=setInterval(()=>tick(x=>x+1),500);return()=>clearInterval(i)},[])
  useEffect(()=>{if(total&&t.startedAt&&elapsed>=total)finish(total,t.startedAt+total*1000-t.acc)})
  const idle=!t.startedAt&&!t.acc
  const today=sessions.filter(s=>day(new Date(s.endedAt))===day()).reduce((a,s)=>a+s.seconds,0)
  return <><h1>Focus</h1>
    <div className="row">{PRESETS.map(([m,n])=><button key={m} disabled={!idle} aria-pressed={t.mode===m} onClick={()=>save(fresh(m,n,t.taskId))}>{m}</button>)}</div>
    {t.mode!=='Stopwatch'&&<label>Minutes<input type="number" min="1" max="600" disabled={!idle} value={t.minutes} onChange={e=>save({...t,minutes:Math.min(600,Math.max(1,Number(e.target.value)||1))})}/></label>}
    <label>Task<select value={t.taskId} onChange={e=>save({...t,taskId:e.target.value})}><option value="">No task</option>{tasks.filter(x=>!x.done||x.id===t.taskId).map(x=><option key={x.id} value={x.id}>{x.title}</option>)}</select></label>
    <div className="timer">{clock(total?Math.max(0,total-elapsed):elapsed)}</div>
    <div className="row">
      <button className="primary" onClick={()=>{setMsg('');save(t.startedAt?{...t,acc:t.acc+Date.now()-t.startedAt,startedAt:0}:{...t,startedAt:Date.now()})}}>{t.startedAt?'Pause':t.acc?'Resume':'Start'}</button>
      {!idle&&<button onClick={()=>finish(total?Math.min(elapsed,total):elapsed)}>Finish and save</button>}
      {!idle&&<button onClick={()=>save(fresh(t.mode,t.minutes,t.taskId))}>Discard</button>}
    </div><p role="status">{msg}</p>
    <h2>Today: {Math.round(today/60)} min</h2>
    {sessions.slice(0,10).map(s=><p key={s.id}>{new Date(s.endedAt).toLocaleString()}, {clock(s.seconds)} {tasks.find(x=>x.id===s.taskId)?.title}</p>)}
  </>
}

export function Goals(){
  const goals=useLiveQuery(()=>db.goals.toArray())||[]
  const [title,setTitle]=useState(''),[target,setTarget]=useState('')
  function add(){
    if(!title.trim())return
    db.goals.add({id:crypto.randomUUID(),title:title.trim(),target,milestones:[]});setTitle('');setTarget('')
  }
  return <><h1>Goals</h1>
    <label>New goal<input value={title} onChange={e=>setTitle(e.target.value)}/></label>
    <label>Target date<input type="date" value={target} onChange={e=>setTarget(e.target.value)}/></label>
    <button className="primary" onClick={add}>Add goal</button>
    {!goals.length&&<p className="empty">No goals yet. Add one, then break it into milestones.</p>}
    {goals.map(g=><Card key={g.id} g={g}/>)}</>
}
function Card({g}:{g:Goal}){
  const [text,setText]=useState(''),[sure,setSure]=useState(false)
  const pct=g.milestones.length?Math.round(g.milestones.filter(m=>m.done).length/g.milestones.length*100):0
  const put=(milestones:Goal['milestones'])=>db.goals.update(g.id,{milestones})
  return <section className="hero goal"><h2>{g.title}</h2><p>{pct}% complete{g.target&&`, target ${g.target}`}</p><progress max="100" value={pct}/>
    {g.milestones.map(m=><div className="row" key={m.id}>
      <label><input type="checkbox" checked={m.done} onChange={()=>put(g.milestones.map(x=>x.id===m.id?{...x,done:!x.done}:x))}/> {m.text}</label>
      <button onClick={()=>put(g.milestones.filter(x=>x.id!==m.id))}>Remove</button></div>)}
    <input placeholder="Next milestone" value={text} onChange={e=>setText(e.target.value)}/>
    <div className="row"><button onClick={()=>{if(text.trim()){put([...g.milestones,{id:crypto.randomUUID(),text:text.trim(),done:false}]);setText('')}}}>Add milestone</button>
    <button onClick={()=>sure?db.goals.delete(g.id):setSure(true)}>{sure?'Confirm delete':'Delete goal'}</button></div></section>
}
