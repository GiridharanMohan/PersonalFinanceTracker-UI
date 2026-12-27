import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subject, catchError, exhaustMap, EMPTY, finalize, tap } from 'rxjs';
import { Api, Session, failure } from './api';
import { passwordPattern } from './contracts';
import { Icon } from './icon';

@Component({
  selector: 'app-auth',
  imports: [ReactiveFormsModule, RouterLink, Icon],
  templateUrl: './auth.html',
})
export class Auth {
  readonly registering = inject(ActivatedRoute).snapshot.routeConfig?.path === 'register';
  private api = inject(Api);
  readonly session = inject(Session);
  readonly message = signal('');
  readonly busy = signal(false);
  readonly registered = signal(false);
  readonly reveal = signal(false);
  readonly submit = new Subject<void>();
  readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.pattern(passwordPattern)]],
    confirm: [''],
  });
  constructor() {
    this.submit
      .pipe(
        exhaustMap(() => {
          this.message.set('');
          const { email, password, confirm } = this.form.getRawValue();
          if (this.form.invalid || (this.registering && password !== confirm)) {
            this.message.set(
              this.form.invalid
                ? 'Check your email and password requirements.'
                : 'Passwords do not match.',
            );
            return EMPTY;
          }
          this.busy.set(true);
          const request = this.registering
            ? this.api.register({ email, password, currency: 'INR' })
            : this.api.login({ email, password });
          return request.pipe(
            tap((data) => {
              if (this.registering) {
                this.form.reset();
                this.registered.set(true);
              } else this.session.start(data);
            }),
            catchError((e: unknown) => {
              this.message.set(
                failure(
                  e,
                  this.registering
                    ? 'Unable to register. Check your details or sign in if already registered.'
                    : 'Sign-in failed. Check your email and password.',
                ),
              );
              return EMPTY;
            }),
            finalize(() => this.busy.set(false)),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe();
  }
}
