import {
  Component,
  computed,
  inject,
  signal,
  viewChild,
  ElementRef,
  DestroyRef,
} from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { rxResource, toSignal, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink, RouterLinkActive, ActivatedRoute } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { map, Observable, finalize, catchError, of, throwError } from 'rxjs';
import { Api, Session, failure } from './api';
import {
  TransactionType,
  TransactionResponseDto,
  Category,
  amountPattern,
  categoriesFor,
  categoryLabel,
  summarize,
} from './contracts';
import { Icon } from './icon';
import { Spending } from './spending';

function currentMonth() {
  const date = new Date();
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0');
}
type Action = 'add' | 'rename' | 'removeAccount' | 'removeTransaction';

@Component({
  selector: 'app-workspace',
  imports: [
    CurrencyPipe,
    DatePipe,
    RouterLink,
    RouterLinkActive,
    ReactiveFormsModule,
    Icon,
    Spending,
  ],
  templateUrl: './workspace.html',
})
export class Workspace {
  private api = inject(Api);
  private destroy = inject(DestroyRef);
  private fb = inject(FormBuilder).nonNullable;
  readonly session = inject(Session);
  readonly nav = [
    { id: 'dashboard', title: 'Dashboard' },
    { id: 'transactions', title: 'Transactions' },
    { id: 'analytics', title: 'Analytics' },
    { id: 'account', title: 'My account' },
  ] as const;
  private route = toSignal(inject(ActivatedRoute).paramMap, { requireSync: true });
  readonly section = computed(() => this.route().get('section'));
  readonly title = computed(() => this.nav.find((n) => n.id === this.section())?.title);
  readonly dark = signal(document.body.classList.contains('dark'));
  readonly period = signal(currentMonth());
  readonly all = signal(false);
  readonly page = signal(1);
  readonly size = signal(10);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly notice = signal('');
  readonly account = rxResource({
    stream: () =>
      this.api
        .account()
        .pipe(
          catchError((e: unknown) =>
            e instanceof HttpErrorResponse &&
            e.status === 404 &&
            e.error?.error === 'No account is linked with the user'
              ? of(null)
              : throwError(() => e),
          ),
        ),
  });
  readonly expenses = rxResource({
    params: () =>
      this.account.hasValue() &&
      this.account.value() &&
      ['dashboard', 'analytics'].includes(this.section() ?? '')
        ? this.period()
        : undefined,
    stream: ({ params }) => this.api.breakdown(params).pipe(map(summarize)),
  });
  readonly history = rxResource({
    params: () => {
      if (!this.account.hasValue() || !this.account.value()) return undefined;
      if (this.section() === 'dashboard') return { month: this.period(), page: 1, size: 4 };
      if (this.section() === 'transactions')
        return { month: this.all() ? null : this.period(), page: this.page(), size: this.size() };
      return undefined;
    },
    stream: ({ params: p }) => this.api.history(p.month, p.page, p.size),
  });

  readonly label = categoryLabel;
  readonly name = this.fb.control('', [Validators.required, Validators.pattern(/\S/)]);
  readonly transaction = this.fb.group({
    transactionName: ['', [Validators.required, Validators.pattern(/\S/)]],
    transactionType: this.fb.control<TransactionType>('EXPENSE'),
    transactionCategory: this.fb.control<Category>('FOOD'),
    amount: ['', [Validators.required, Validators.pattern(amountPattern), Validators.min(0.01)]],
  });
  get categories() {
    return categoriesFor(this.transaction.controls.transactionType.value);
  }

  constructor() {
    const { transactionType, transactionCategory } = this.transaction.controls;
    transactionType.valueChanges.pipe(takeUntilDestroyed()).subscribe((type) => {
      if (!categoriesFor(type).includes(transactionCategory.value)) {
        transactionCategory.setValue(type === 'INCOME' ? 'INCOME' : 'FOOD');
      }
    });
  }

  readonly modal = viewChild.required<ElementRef<HTMLDialogElement>>('modal');
  readonly action = signal<Action>('add');
  readonly selected = signal<TransactionResponseDto | null>(null);
  readonly confirmation = this.fb.control('');
  toggleTheme() {
    this.dark.set(document.body.classList.toggle('dark'));
    localStorage.setItem('pft.theme', this.dark() ? 'dark' : 'light');
  }
  setMonth(value: string) {
    if (
      !/^\d{4}-(0[1-9]|1[0-2])$/.test(value) ||
      +value.slice(0, 4) < 1 ||
      +value.slice(0, 4) > 3000
    )
      return;
    this.period.set(value);
    this.page.set(1);
    this.all.set(false);
  }
  open(action: Action, row: TransactionResponseDto | null = null) {
    this.error.set('');
    this.notice.set('');
    this.action.set(action);
    this.selected.set(row);
    this.confirmation.reset();
    this.transaction.reset();
    this.name.reset(action === 'rename' ? this.account.value()?.name : '');
    this.modal().nativeElement.showModal();
  }
  private save(request: Observable<string>, message: string, done: () => void) {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.notice.set('');
    request
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          this.modal().nativeElement.close();
          this.notice.set(message);
          done();
        },
        error: (e: unknown) =>
          this.error.set(
            failure(e, 'Could not save the change. Check your details and try again.'),
          ),
      });
  }
  saveName(create = false) {
    if (this.name.invalid) return;
    const body = { name: this.name.value.trim() };
    this.save(
      create ? this.api.create(body) : this.api.rename(body),
      create ? 'Account created.' : 'Account updated.',
      () => this.account.reload(),
    );
  }
  saveTransaction() {
    if (this.transaction.invalid) return;
    const raw = this.transaction.getRawValue();
    this.save(
      this.api.add({
        ...raw,
        transactionName: raw.transactionName.trim(),
        amount: Number(raw.amount),
      }),
      'Transaction added.',
      () => {
        this.setMonth(currentMonth());
        this.refresh();
      },
    );
  }
  remove() {
    if (this.action() === 'removeAccount' && this.confirmation.value === 'DELETE') {
      this.save(this.api.removeAccount(), 'Account and transactions deleted.', () => {
        this.name.reset();
        this.account.reload();
      });
    } else if (this.action() === 'removeTransaction') {
      const row = this.selected();
      if (row)
        this.save(this.api.remove(row.id), 'Transaction deleted.', () => {
          this.page.set(1);
          this.refresh();
        });
    }
  }
  private refresh() {
    this.expenses.reload();
    this.history.reload();
  }
}
