import {ChangeDetectionStrategy, Component, ElementRef, inject, input, signal, viewChild} from '@angular/core'

@Component({
  selector:'signa-action-group',
  templateUrl:'./action-group.html',
  styleUrl:'./action-group.css',
  changeDetection:ChangeDetectionStrategy.OnPush,
  host:{
    '(document:pointerdown)':'outside($event)',
    '(document:focusin)':'outside($event)',
    '(keydown.escape)':'escape($event)'
  }
})
export class ActionGroup {
  readonly label=input.required<string>()
  readonly icon=input.required<string>()
  readonly expanded=signal(false)
  private readonly host=inject<ElementRef<HTMLElement>>(ElementRef)
  private readonly trigger=viewChild.required<ElementRef<HTMLButtonElement>>('trigger')

  toggle(){this.expanded.update(open=>!open)}
  close(){this.expanded.set(false)}
  outside(event:Event){
    if(this.expanded()&&!this.host.nativeElement.contains(event.target as Node))this.close()
  }
  escape(event:Event){
    if(!this.expanded())return
    event.stopPropagation()
    this.close()
    this.trigger().nativeElement.focus()
  }
}
