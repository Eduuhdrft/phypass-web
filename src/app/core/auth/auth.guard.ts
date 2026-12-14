import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from './auth.service';

/** Bloqueia rotas internas para quem não está autenticado ou precisa cadastrar senha definitiva. */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isAuthenticated()) {
    return router.createUrlTree(['/entrar'], { queryParams: { redirect: state.url } });
  }

  if (auth.mustChangePassword() && !state.url.startsWith('/primeiro-acesso')) {
    return router.createUrlTree(['/primeiro-acesso']);
  }

  return true;
};

/** Rota exclusiva para quem acabou de entrar com senha temporária e precisa escolher a definitiva. */
export const firstPasswordGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isAuthenticated()) {
    return router.createUrlTree(['/entrar'], { queryParams: { redirect: state.url } });
  }

  if (!auth.mustChangePassword()) {
    if (auth.hasWorkshop()) {
      return router.createUrlTree(['/painel']);
    }
    return router.createUrlTree([auth.workshops().length > 0 ? '/escolher-oficina' : '/nova-oficina']);
  }

  return true;
};

/** Mantém quem já entrou fora das telas de login e cadastro. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isAuthenticated()) {
    return true;
  }

  return router.createUrlTree([auth.mustChangePassword() ? '/primeiro-acesso' : '/painel']);
};

/**
 * Exige que a sessão esteja dentro de uma oficina e com senha definitiva cadastrada.
 */
export const workshopGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.mustChangePassword()) {
    return router.createUrlTree(['/primeiro-acesso']);
  }

  if (auth.hasWorkshop()) {
    return true;
  }

  return router.createUrlTree([auth.workshops().length > 0 ? '/escolher-oficina' : '/nova-oficina']);
};
