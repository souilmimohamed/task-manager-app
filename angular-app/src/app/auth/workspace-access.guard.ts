import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const workspaceAccessGuard: CanActivateFn = (route) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const page = route.paramMap.get('page');
  const canAccessPage = page === 'access'
    ? authService.hasPermission('manage-users')
    : page === 'settings'
      ? authService.hasPermission('view-settings') || authService.hasPermission('manage-settings')
      : ['dashboard', 'board', 'filters', 'notifications'].includes(page ?? '')
        ? authService.hasPermission('view-tasks')
        : true;

  return canAccessPage || router.parseUrl(authService.getHomeUrl());
};
