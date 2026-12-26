import { Component, inject } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import india from '@angular/common/locales/en-IN';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { Router, RouterOutlet, provideRouter, CanActivateFn } from '@angular/router';
import { authorize, Session } from './app/api';
import { Auth } from './app/auth';
import { Workspace } from './app/workspace';
registerLocaleData(india);
@Component({ selector: 'finance-app', imports: [RouterOutlet], template: '<router-outlet />' })
class App {}
const authenticated: CanActivateFn = (route) => {
  const router = inject(Router);
  if (!inject(Session).token) return router.parseUrl('/login');
  return (
    ['dashboard', 'transactions', 'analytics', 'account'].includes(route.params['section']) ||
    router.parseUrl('/dashboard')
  );
};
const guest: CanActivateFn = () => !inject(Session).token || inject(Router).parseUrl('/dashboard');
document.body.classList.toggle('dark', localStorage.getItem('pft.theme') === 'dark');
bootstrapApplication(App, {
  providers: [
    provideHttpClient(withInterceptors([authorize])),
    provideRouter([
      { path: 'login', component: Auth, canActivate: [guest] },
      { path: 'register', component: Auth, canActivate: [guest] },
      { path: ':section', component: Workspace, canActivate: [authenticated] },
      { path: '**', redirectTo: 'dashboard' },
    ]),
  ],
});
