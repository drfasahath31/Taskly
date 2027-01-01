import {useState,FormEvent} from 'react'
import {db,Task,CATEGORIES,Priority,toggle,day,blank} from './db'

export function Editor({task,close}:{task:Task;close:()=>void}){
  const [t,setT]=useState(task),[error,setError]=useState('')
  const set=(p:Partial<Task>)=>setT({...t,...p})
  async function save(e:FormEvent){
    e.preventDefault()
    if(!t.title.trim())return setError('Give the task a title.')
    try{await db.tasks.put({...t,title:t.title.trim()});close()}catch{setError('Could not save. Check device storage and try again.')}
  }
  return <div className="overlay"><form className="sheet" onSubmit={save}>
    <label>Title<input autoFocus value={t.title} onChange={e=>set({title:e.target.value})}/></label>
    <label>Notes<textarea value={t.notes} onChange={e=>set({notes:e.target.value})}/></label>
    <label>Links, one per line (Name | address)<textarea placeholder="Lecture | https://youtube.com/..." value={t.links||''} onChange={e=>set({links:e.target.value})}/></label>
    <label>Category<select value={t.category} onChange={e=>set({category:e.target.value})}>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></label>
    <label>Priority<select value={t.priority} onChange={e=>set({priority:e.target.value as Priority})}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label>
    <label>Deadline<input type="date" value={t.due} onChange={e=>set({due:e.target.value})}/></label>
    {error&&<p role="alert">{error}</p>}
    <div className="row"><button className="primary">Save task</button><button type="button" onClick={close}>Cancel</button></div>
  </form></div>
}

export function List({tasks,empty}:{tasks:Task[];empty:string}){
  const [edit,setEdit]=useState<Task|null>(null)
  if(!tasks.length)return <p className="empty">{empty}</p>
  return <>{tasks.map(t=><article key={t.id} className={`task ${t.priority} ${t.done?'done':''}`}>
    <input type="checkbox" checked={t.done} onChange={()=>toggle(t)} aria-label={`Complete ${t.title}`}/>
    <div><h3>{t.title}</h3>{t.notes&&<p>{t.notes}</p>}
      <Links text={t.links}/>
      <small>{t.category}, {t.priority} priority{t.due&&`, ${!t.done&&t.due<day()?'overdue since':'due'} ${t.due}`}</small>
      <div className="row">
        <button onClick={()=>setEdit(t)}>Edit</button>
        <button onClick={()=>db.tasks.add({...t,id:blank().id,done:false,doneAt:'',createdAt:new Date().toISOString()})}>Duplicate</button>
        <Delete id={t.id}/>
      </div></div></article>)}
    {edit&&<Editor task={edit} close={()=>setEdit(null)}/>}</>
}
// Only web, Telegram and email links are opened; anything else is ignored.
function Links({text=''}:{text?:string}){
  return <div className="row">{text.split('\n').map((line,i)=>{
    const cut=line.indexOf('|'),url=line.slice(cut+1).trim()
    return /^(https?:\/\/|tg:|mailto:)/i.test(url)?<a key={i} href={url} target="_blank" rel="noreferrer">{cut>0?line.slice(0,cut).trim():'Open link'}</a>:null
  })}</div>
}
function Delete({id}:{id:string}){
  const [sure,setSure]=useState(false)
  return <button onClick={()=>sure?db.tasks.delete(id):setSure(true)} onBlur={()=>setSure(false)}>{sure?'Confirm delete':'Delete'}</button>
}
