import ReactDOM from 'react-dom/client'
import {HashRouter,Routes,Route,NavLink} from 'react-router-dom'
import {useLiveQuery} from 'dexie-react-hooks'
import {db} from './db'
import {Home,Tasks,Profile} from './pages'
import {Focus,Goals} from './more'
import {Calendar} from './calendar'
import './style.css'
document.documentElement.dataset.theme=localStorage.getItem('theme')||'dark'
function App(){
  const tasks=useLiveQuery(()=>db.tasks.orderBy('createdAt').reverse().toArray())
  if(!tasks)return <main>Loading your tasks…</main>
  return <HashRouter><nav><NavLink to="/">Home</NavLink><NavLink to="/tasks">Tasks</NavLink><NavLink to="/calendar">Calendar</NavLink><NavLink to="/goals">Goals</NavLink><NavLink to="/focus">Focus</NavLink><NavLink to="/profile">Profile</NavLink></nav>
    <main><Routes><Route path="/tasks" element={<Tasks tasks={tasks}/>}/><Route path="/calendar" element={<Calendar tasks={tasks}/>}/><Route path="/goals" element={<Goals/>}/><Route path="/focus" element={<Focus tasks={tasks}/>}/><Route path="/profile" element={<Profile tasks={tasks}/>}/><Route path="*" element={<Home tasks={tasks}/>}/></Routes></main></HashRouter>
}
ReactDOM.createRoot(document.getElementById('root')!).render(<App/>)
