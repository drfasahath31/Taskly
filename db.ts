import Dexie, {Table} from 'dexie'
export type Priority='low'|'medium'|'high'
export interface Task{id:string;title:string;notes:string;category:string;priority:Priority;due:string;done:boolean;doneAt:string;createdAt:string;links?:string}
export interface Session{id:string;taskId:string;seconds:number;endedAt:string}
export interface Goal{id:string;title:string;target:string;milestones:{id:string;text:string;done:boolean}[]}
class DB extends Dexie{
  tasks!:Table<Task,string>
  sessions!:Table<Session,string>
  goals!:Table<Goal,string>
  constructor(){super('taskly');this.version(1).stores({tasks:'id,due,createdAt'});this.version(2).stores({sessions:'id,endedAt',goals:'id'})}
}
export const db=new DB()
export const CATEGORIES=['Study','Work','Health','Fitness','Personal','Religious','Finance','Other']
/** Local calendar date as YYYY-MM-DD (not UTC). */
export const day=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
export const blank=():Task=>({id:crypto.randomUUID(),title:'',notes:'',category:'Personal',priority:'medium',due:day(),done:false,doneAt:'',createdAt:new Date().toISOString()})
export const toggle=(t:Task)=>db.tasks.update(t.id,{done:!t.done,doneAt:t.done?'':new Date().toISOString()})
