import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { API_BASE_URL } from '../auth/api-url';
import { authInterceptor } from '../auth/auth.interceptor';
import { UsersService, WorkspaceUser, UserWriteRequest } from './users.service';

describe('UsersService', () => {
  let service: UsersService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        UsersService,
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(UsersService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    localStorage.clear();
  });

  it('uses the authenticated users API for list and create requests', () => {
    const user: WorkspaceUser = {
      id: 'user-id',
      name: 'Taylor Smith',
      username: 'taylor',
      profileId: 'administrator',
      status: 'Active',
    };
    const payload: UserWriteRequest = {
      name: user.name,
      username: user.username,
      password: 'a-long-enough-password',
      profileId: user.profileId,
      status: user.status,
    };
    localStorage.setItem('token', 'signed-token');

    service.getUsers().subscribe((users) => expect(users).toEqual([user]));
    const listRequest = httpTesting.expectOne(`${API_BASE_URL}/users`);
    expect(listRequest.request.method).toBe('GET');
    expect(listRequest.request.headers.get('Authorization')).toBe('Bearer signed-token');
    listRequest.flush([user]);

    service.createUser(payload).subscribe((createdUser) => expect(createdUser).toEqual(user));
    const createRequest = httpTesting.expectOne(`${API_BASE_URL}/users`);
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.body).toEqual(payload);
    createRequest.flush(user);
  });

  it('updates and deletes users by their encoded identifiers', () => {
    const user: WorkspaceUser = {
      id: 'user/id',
      name: 'Taylor Smith',
      username: 'taylor',
      profileId: '',
      status: 'Invited',
    };
    const payload: UserWriteRequest = {
      name: user.name,
      username: user.username,
      profileId: null,
      status: user.status,
    };

    service.updateUser(user.id, payload).subscribe((updatedUser) => expect(updatedUser).toEqual(user));
    const updateRequest = httpTesting.expectOne(`${API_BASE_URL}/users/user%2Fid`);
    expect(updateRequest.request.method).toBe('PUT');
    expect(updateRequest.request.body).toEqual(payload);
    updateRequest.flush(user);

    service.deleteUser(user.id).subscribe();
    const deleteRequest = httpTesting.expectOne(`${API_BASE_URL}/users/user%2Fid`);
    expect(deleteRequest.request.method).toBe('DELETE');
    deleteRequest.flush(null);
  });
});
