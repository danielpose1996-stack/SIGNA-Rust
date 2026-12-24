import {ChangeDetectionStrategy, Component, computed, input, model, output} from '@angular/core'
import {bonusHierarchy, findBonusTarget} from './core.mjs'

export interface BonusRow {
  id:string
  name:string
  original:string
  points:string
  result:string
  invalid:boolean
}

@Component({
  selector:'signa-bonus-editor',
  templateUrl:'./bonus-editor.html',
  styleUrl:'./bonus-editor.css',
  changeDetection:ChangeDetectionStrategy.OnPush
})
export class BonusEditor {
  readonly cutName=input.required<string>()
  readonly activities=input.required<ReturnType<typeof bonusHierarchy>>()
  readonly selectedId=input.required<string>()
  readonly rows=input.required<BonusRow[]>()
  readonly points=model('')
  readonly chosen=output<string>()
  readonly changed=output<{id:string;value:string}>()
  readonly fill=output<void>()
  readonly commit=output<void>()
  readonly discarded=output<void>()
  readonly current=computed(()=>findBonusTarget(this.activities(),this.selectedId()))
  readonly hasErrors=computed(()=>this.rows().some(row=>row.invalid))
  private readonly number=new Intl.NumberFormat('es-CO',{maximumFractionDigits:2})
  percent(value:number){return this.number.format(value)+' %'}
}
