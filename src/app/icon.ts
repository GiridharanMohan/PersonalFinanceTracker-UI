import { Component, input } from '@angular/core';
@Component({
  selector: 'app-icon',
  template:
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path [attr.d]="paths[name()]"/></svg>',
})
export class Icon {
  readonly paths = {
    dashboard: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    transactions: 'M3 7h18l-5-5 M21 17H3l5 5',
    analytics: 'M10 3a9 9 0 1 0 11 11H10z M14 2v8h8a9 9 0 0 0-8-8',
    account: 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21v-2a8 5 0 0 1 16 0v2',
    wallet: 'M3 18V6h18v14H3z M3 6l14-4v4 M21 11h-7v4h7',
    moon: 'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12',
    sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',
    plus: 'M12 4v16M4 12h16',
    outgoing: 'M5 19 19 5M7 5h12v12',
    incoming: 'M19 5 5 19m12 0H5V7',
  };
  readonly name = input.required<keyof typeof this.paths>();
}
