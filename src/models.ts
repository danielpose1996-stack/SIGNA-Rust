export interface Term { id:string; year:number; half:number }
export interface Student { id:string; name:string; document:string; email:string; phone:string }
export interface Item { id:string; name:string; weight:number; removed?:boolean }
export interface Group extends Item { weighted:boolean; direct?:boolean; subs:Item[] }
export interface Week { id:string; name:string; date:string; kind:string; marks:Record<string,string>; removed?:boolean }
export type Scores=Record<string,Record<string,number>>
export interface Cut extends Item {
  groups:Group[]; weeks:Week[]; grades:Scores; bonuses:Scores; locked:boolean
  enabled:boolean; attendanceWeight?:number; points:Record<string,number>
}
export interface Course {
  id:string; term:string; code:string; name:string; school:string; section:string
  students:Student[]; cuts:Cut[]
}
export interface Catalog {
  terms:Term[]; courses:Course[]
  settings:{teacher?:string; color?:string; icon?:string; scale?:boolean}
}
export interface Snapshot {revision:number; body:string; folder:string|null; pending:boolean}
export interface Row {row:number;action:string;student:Student;reason:string}
