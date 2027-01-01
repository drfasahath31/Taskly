import {useState,useRef} from 'react'
import {db,Task,day,blank,CATEGORIES} from './db'
import {List,Editor} from './ui'

const Add=()=>{const [t,setT]=useState<Task|null>(null)
  return <><button className="primary" onClick={()=>setT(blank())}>Add task</button>{t&&<Editor task={t} close={()=>setT(null)}/>}</>}

export function Home({tasks}:{tasks:Task[]}){
  const now=new Date(),today=day(),h=now.getHours()
  const doneOn=(d:string)=>tasks.filter(t=>t.done&&day(new Date(t.doneAt))===d).length
  const pending=tasks.filter(t=>!t.done),overdue=pending.filter(t=>t.due&&t.due<today)
  const dueNow=pending.filter(t=>t.due&&t.due<=today),done=doneOn(today)
  const pct=done+dueNow.length?Math.round(done/(done+dueNow.length)*100):0
  const week=[6,5,4,3,2,1,0].map(n=>{const d=new Date();d.setDate(d.getDate()-n);return{name:d.toLocaleDateString(undefined,{weekday:'short'}),n:doneOn(day(d))}})
  // A streak stays alive until a full day passes with nothing completed.
  let streak=0;const c=new Date();if(!done)c.setDate(c.getDate()-1)
  while(doneOn(day(c))){streak++;c.setDate(c.getDate()-1)}
  const max=Math.max(1,...week.map(w=>w.n))
  return <>
    <h1>{h<12?'Good morning':h<17?'Good afternoon':'Good evening'}</h1>
    <p>{now.toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'})}</p>
    <section className="hero"><div className="ring" style={{['--p' as string]:pct}}><b>{pct}%</b></div>
      <div><h2>{dueNow.length?`${dueNow.length} left for today`:done?'Today is clear':'Plan your day'}</h2>
      <p>{done} done today, {pending.length} pending, {overdue.length} overdue</p><p>{streak}-day streak</p></div></section>
    <Add/>
    <h2>Today and overdue</h2><List tasks={dueNow} empty="Nothing due. Add a task to start your day."/>
    <h2>Upcoming</h2><List tasks={pending.filter(t=>t.due>today).sort((a,b)=>a.due.localeCompare(b.due)).slice(0,3)} empty="No upcoming deadlines."/>
    <h2>Last 7 days</h2><div className="bars">{week.map((w,i)=><div key={i}><b>{w.n}</b><i style={{height:w.n/max*80+2}}/><small>{w.name}</small></div>)}</div>
  </>
}

const FILTERS=['All','Today','Upcoming','Completed','Overdue','High priority']
export function Tasks({tasks}:{tasks:Task[]}){
  const [f,setF]=useState('All'),[cat,setCat]=useState(''),[q,setQ]=useState('')
  const today=day()
  const match:Record<string,(t:Task)=>boolean>={All:()=>true,Today:t=>!t.done&&t.due===today,Upcoming:t=>!t.done&&t.due>today,Completed:t=>t.done,Overdue:t=>!t.done&&!!t.due&&t.due<today,'High priority':t=>!t.done&&t.priority==='high'}
  return <><h1>Tasks</h1><Add/>
    <input placeholder="Search tasks" value={q} onChange={e=>setQ(e.target.value)}/>
    <select aria-label="Category" value={cat} onChange={e=>setCat(e.target.value)}><option value="">All categories</option>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select>
    <div className="row">{FILTERS.map(x=><button key={x} aria-pressed={f===x} onClick={()=>setF(x)}>{x}</button>)}</div>
    <List tasks={tasks.filter(t=>match[f](t)&&(!cat||t.category===cat)&&t.title.toLowerCase().includes(q.toLowerCase()))} empty="No tasks match. Change the filter or add one."/></>
}

export function Profile({tasks}:{tasks:Task[]}){
  const [msg,setMsg]=useState(''),file=useRef<HTMLInputElement>(null)
  async function exportData(){
    const goals=await db.goals.toArray(),sessions=await db.sessions.toArray()
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify({version:2,tasks,goals,sessions})],{type:'application/json'}))
    a.download=`taskly-backup-${day()}.json`;a.click()
  }
  async function restore(f?:File){
    if(!f)return
    try{const d=JSON.parse(await f.text())
      if(!Array.isArray(d.tasks)||!d.tasks.every((t:Task)=>typeof t.id==='string'&&typeof t.title==='string'&&typeof t.due==='string'))throw 0
      await db.tasks.bulkPut(d.tasks);await db.goals.bulkPut(d.goals||[]);await db.sessions.bulkPut(d.sessions||[]);setMsg(`Restored ${d.tasks.length} tasks.`)
    }catch{setMsg('That file is not a TASKLY backup.')}
  }
  const theme=()=>{const n=document.documentElement.dataset.theme==='light'?'dark':'light';document.documentElement.dataset.theme=n;localStorage.setItem('theme',n)}
  return <><h1>Profile</h1><p>Your data stays on this device.</p>
    <div className="row"><button onClick={theme}>Switch theme</button><button onClick={exportData}>Export backup</button><button onClick={()=>file.current?.click()}>Restore backup</button></div>
    <input ref={file} type="file" accept=".json" hidden onChange={e=>restore(e.target.files?.[0])}/><p role="status">{msg}</p></>
}
