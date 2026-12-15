import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { AuthService } from './auth.service';
import { authInterceptor } from './auth.interceptor';
import { API_BASE_URL } from './api-url';
import { AuthResponse } from './auth.models';

describe('AuthService', () => {
  let service: AuthService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        AuthService,
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(AuthService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    localStorage.clear();
  });

  it('stores the returned token and access profile after a successful login', () => {
    const response: AuthResponse = {
      accessToken: 'signed-token',
      expiresAtUtc: '2026-11-23T12:00:00Z',
      access: {
        id: 'user-id',
        name: 'Taylor',
        username: 'taylor',
        profileId: 'member',
        profileName: 'Member',
        permissions: ['view-tasks'],
      },
    };

    service.login('taylor', 'long-password').subscribe();
    const request = httpTesting.expectOne(`${API_BASE_URL}/auth/login`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      username: 'taylor',
      password: 'long-password',
    });
    request.flush(response);

    expect(service.getToken()).toBe('signed-token');
    expect(service.getAccess()).toEqual(response.access);
    expect(localStorage.getItem('token')).toBe('signed-token');
    expect(JSON.parse(localStorage.getItem('access') ?? 'null')).toEqual(response.access);
  });

  it('requires both a token and valid access data for an authenticated session', () => {
    localStorage.setItem('token', 'signed-token');
    expect(service.isAuthenticated()).toBe(false);

    localStorage.setItem('access', JSON.stringify({
      id: 'user-id',
      name: 'Taylor',
      username: 'taylor',
      profileId: 'member',
      profileName: 'Member',
      permissions: ['view-tasks'],
    }));

    expect(service.isAuthenticated()).toBe(true);
    expect(service.hasPermission('view-tasks')).toBe(true);
    expect(service.hasPermission('manage-users')).toBe(false);
  });

  it('clears malformed access data instead of treating it as an authenticated session', () => {
    localStorage.setItem('token', 'signed-token');
    localStorage.setItem('access', JSON.stringify({ username: 'taylor', permissions: 'view-tasks' }));

    expect(service.isAuthenticated()).toBe(false);
    expect(localStorage.getItem('access')).toBeNull();
  });

  it('attaches the stored token to API requests and clears it on logout', () => {
    localStorage.setItem('token', 'signed-token');

    service.login('taylor', 'long-password').subscribe();
    const request = httpTesting.expectOne(`${API_BASE_URL}/auth/login`);
    expect(request.request.headers.get('Authorization')).toBe('Bearer signed-token');
    request.flush({
      accessToken: 'fresh-token',
      expiresAtUtc: '2026-11-23T12:00:00Z',
      access: {
        id: 'user-id',
        name: 'Taylor',
        username: 'taylor',
        profileId: null,
        profileName: null,
        permissions: [],
      },
    } satisfies AuthResponse);

    service.logout();
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('access')).toBeNull();
    expect(service.isAuthenticated()).toBe(false);
  });
});
