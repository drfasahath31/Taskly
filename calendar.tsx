import {useState} from 'react'
import {useLiveQuery} from 'dexie-react-hooks'
import {db,Task,day} from './db'
import {List} from './ui'

export function Calendar({tasks}:{tasks:Task[]}){
  const goals=useLiveQuery(()=>db.goals.toArray())||[]
  const [month,setMonth]=useState(()=>new Date(new Date().getFullYear(),new Date().getMonth(),1))
  const [picked,setPicked]=useState(day())
  const y=month.getFullYear(),m=month.getMonth()
  const lead=month.getDay(),count=new Date(y,m+1,0).getDate()
  const go=(n:number)=>setMonth(new Date(y,m+n,1))
  return <><h1>Calendar</h1>
    <div className="row"><button onClick={()=>go(-1)}>Previous</button><h2>{month.toLocaleDateString(undefined,{month:'long',year:'numeric'})}</h2><button onClick={()=>go(1)}>Next</button></div>
    <div className="month">{['Su','Mo','Tu','We','Th','Fr','Sa'].map(d=><small key={d}>{d}</small>)}
      {Array.from({length:lead},(_,i)=><span key={'x'+i}/>)}
      {Array.from({length:count},(_,i)=>{const d=day(new Date(y,m,i+1))
        const busy=tasks.some(t=>t.due===d)||goals.some(g=>g.target===d)
        return <button key={d} aria-pressed={picked===d} className={busy?'busy':''} onClick={()=>setPicked(d)}>{i+1}</button>})}
    </div>
    <h2>{picked}</h2>
    {goals.filter(g=>g.target===picked).map(g=><p key={g.id}>Goal target: {g.title}</p>)}
    <List tasks={tasks.filter(t=>t.due===picked)} empty="No tasks due on this day."/></>
}
