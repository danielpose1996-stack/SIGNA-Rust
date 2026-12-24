import {ChangeDetectionStrategy, Component, input, output} from '@angular/core'
import {FormsModule} from '@angular/forms'
import {ActivityDraft, active} from './core.mjs'

@Component({
  selector:'signa-activity-editor',
  imports:[FormsModule],
  templateUrl:'./activity-editor.html',
  styleUrl:'./activity-editor.css',
  changeDetection:ChangeDetectionStrategy.OnPush
})
export class ActivityEditor {
  readonly design=input.required<ActivityDraft>()
  readonly cutName=input.required<string>()
  readonly commit=output<void>()
  readonly cancelled=output<void>()
  readonly colors=['var(--highlight)','var(--edge)','var(--accent)','var(--nav-text)','var(--tint)']
  readonly methods=[
    {key:'direct',name:'Nota directa',hint:'Una calificación'},
    {key:'equal',name:'Promedio simple',hint:'Trabajos con igual peso'},
    {key:'weighted',name:'Porcentajes internos',hint:'Define el peso de cada uno'}
  ]
  get subtotal(){
    return active(this.design().current?.subs??[]).reduce((n:number,s:{weight:number})=>n+(s.weight||0),0)
  }
  percent(n:number){return n.toLocaleString('es-CO',{maximumFractionDigits:4})+' %'}
  balance(n:number){
    const left=100-n
    return Math.abs(left)<1e-8?'Distribución completa':(left>0?'Falta asignar ':'Exceso de ')+this.percent(Math.abs(left))
  }
}
