import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, map, throwError } from 'rxjs';
import {
  AccountRequestDto,
  AccountResponseDto,
  Breakdown,
  Page,
  ResponseDto,
  TransactionRequestDto,
  TransactionResponseDto,
  UserRequestDto,
  monthParams,
} from './contracts';

const base = 'http://localhost:8080';
const accounts = base + '/api/v1/accounts/';
const transactions = base + '/transactions/';
const key = 'pft.session';

@Injectable({ providedIn: 'root' })
export class Session {
  private router = inject(Router);
  readonly expired = signal(false);
  get token() {
    return sessionStorage.getItem(key);
  }
  start(token: string) {
    if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) throw Error('Invalid login response');
    sessionStorage.setItem(key, token);
    this.expired.set(false);
    void this.router.navigateByUrl('/dashboard', { replaceUrl: true });
  }
  end(expired = false) {
    sessionStorage.removeItem(key);
    this.expired.set(expired);
    void this.router.navigateByUrl('/login', { replaceUrl: true });
  }
}

export const authorize: HttpInterceptorFn = (req, next) => {
  const session = inject(Session);
  const token = session.token;
  if (!token || !req.url.startsWith(base + '/') || req.url.startsWith(base + '/users/'))
    return next(req);
  return next(
    req.clone({ setHeaders: { Authorization: 'Bearer ' + token }, redirect: 'error' }),
  ).pipe(
    catchError((e: unknown) => {
      if (
        e instanceof HttpErrorResponse &&
        [401, 403].includes(e.status) &&
        session.token === token
      )
        session.end(true);
      return throwError(() => e);
    }),
  );
};

function unwrap<T>(response: ResponseDto<T>): T {
  if (!response.success || response.data === null) throw Error('Unexpected response');
  return response.data;
}

export function failure(e: unknown, fallback: string) {
  if (e instanceof HttpErrorResponse) {
    if (e.status === 0)
      return 'Cannot reach the finance server. Check your connection and try again.';
    if (e.status >= 500) return 'The finance server is unavailable. Please try again later.';
  }
  return fallback;
}

@Injectable({ providedIn: 'root' })
export class Api {
  private http = inject(HttpClient);
  login(dto: UserRequestDto) {
    return this.http.post<ResponseDto<string>>(base + '/users/login', dto).pipe(map(unwrap));
  }
  register(dto: UserRequestDto) {
    return this.http.post<ResponseDto<string>>(base + '/users/sign-up', dto).pipe(map(unwrap));
  }
  account() {
    return this.http.get<ResponseDto<AccountResponseDto>>(accounts + 'myAccount').pipe(map(unwrap));
  }
  create(dto: AccountRequestDto) {
    return this.http.post<ResponseDto<string>>(accounts + 'create-account', dto).pipe(map(unwrap));
  }
  rename(dto: AccountRequestDto) {
    return this.http.put<ResponseDto<string>>(accounts + 'edit-account', dto).pipe(map(unwrap));
  }
  removeAccount() {
    return this.http.delete<ResponseDto<string>>(accounts + 'delete-account').pipe(map(unwrap));
  }
  add(dto: TransactionRequestDto) {
    return this.http
      .post<ResponseDto<string>>(transactions + 'add-transaction', dto)
      .pipe(map(unwrap));
  }
  remove(id: number) {
    if (!Number.isSafeInteger(id) || id <= 0)
      return throwError(() => Error('Invalid transaction ID'));
    return this.http
      .delete<ResponseDto<string>>(transactions + 'delete-transaction/' + id)
      .pipe(map(unwrap));
  }
  history(period: string | null, page: number, size: number) {
    const params = period ? { ...monthParams(period), page, size } : { page, size };
    return this.http.get<Page<TransactionResponseDto>>(
      period ? base + '/analytics/summary' : transactions + 'fetch-transactions',
      { params },
    );
  }
  breakdown(period: string) {
    return this.http
      .get<ResponseDto<Breakdown>>(base + '/analytics/break-down', { params: monthParams(period) })
      .pipe(map(unwrap));
  }
}
