import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, convertToParamMap, Router, RouterModule, RouterStateSnapshot, UrlTree } from '@angular/router';
import { AuthService } from './auth.service';
import { workspaceAccessGuard } from './workspace-access.guard';

describe('workspaceAccessGuard', () => {
  let permissions: string[];

  beforeEach(() => {
    permissions = [];
    TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([])],
      providers: [{
        provide: AuthService,
        useValue: {
          hasPermission: (permission: string) => permissions.includes(permission),
          getHomeUrl: () => permissions.includes('view-tasks')
            ? '/home/board'
            : permissions.includes('manage-users')
              ? '/home/access'
              : '/home/settings',
        },
      }],
    });
  });

  function canActivate(page: string): boolean | UrlTree {
    const route = {
      paramMap: convertToParamMap({ page }),
    } as ActivatedRouteSnapshot;
    const result = TestBed.runInInjectionContext(() =>
      workspaceAccessGuard(route, { url: `/home/${page}` } as RouterStateSnapshot),
    );
    if (typeof result === 'boolean' || result instanceof UrlTree) return result;
    throw new Error('Expected the workspace guard to return synchronously.');
  }

  it('allows only users with the required management permission into Access', () => {
    permissions = ['view-tasks'];
    const denied = canActivate('access');
    expect(denied instanceof UrlTree).toBe(true);

    permissions = ['manage-users'];
    expect(canActivate('access')).toBe(true);
  });

  it('requires Settings access or management permission for the settings module', () => {
    permissions = ['view-tasks'];
    expect(canActivate('settings') instanceof UrlTree).toBe(true);

    permissions = ['view-settings'];
    expect(canActivate('settings')).toBe(true);

    permissions = ['manage-settings'];
    expect(canActivate('settings')).toBe(true);
  });

  it('redirects task pages when the user cannot view tasks', () => {
    permissions = ['manage-users'];
    const result = canActivate('board');

    expect(result instanceof UrlTree).toBe(true);
    if (result instanceof UrlTree) {
      expect(TestBed.inject(Router).serializeUrl(result)).toBe('/home/access');
    }
  });
});
