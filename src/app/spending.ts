import { Component, computed, input } from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { categoryLabel, summarize } from './contracts';

@Component({
  selector: 'app-spending',
  imports: [CurrencyPipe, DecimalPipe, RouterLink],
  templateUrl: './spending.html',
})
export class Spending {
  readonly summary = input.required<ReturnType<typeof summarize>>();
  readonly compact = input(false);
  readonly label = categoryLabel;
  readonly colors = [
    '#07966c',
    '#55c4a1',
    '#6694cb',
    '#f3bc60',
    '#a69acb',
    '#d98e99',
    '#849f63',
    '#b57146',
    '#097a86',
    '#c691d8',
    '#6791ac',
    '#dca627',
    '#49966d',
    '#98758f',
    '#747bd0',
    '#ec8e49',
    '#248da2',
    '#e68281',
  ];
  readonly chart = computed(() => {
    let start = 0;
    const stops = this.summary().rows.map(({ percent }, i) => {
      const end = start + percent;
      const edge = end - Math.min(0.25, percent / 8);
      const stop =
        this.colors[i] + ' ' + start + '% ' + edge + '%,var(--panel) ' + edge + '% ' + end + '%';
      start = end;
      return stop;
    });
    return 'conic-gradient(' + stops.join(',') + ')';
  });
}
