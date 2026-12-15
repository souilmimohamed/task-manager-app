import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { API_BASE_URL } from '../auth/api-url';
import { authInterceptor } from '../auth/auth.interceptor';
import { AccessProfile, AccessProfilesService, AccessProfileWriteRequest } from './access-profiles.service';

describe('AccessProfilesService', () => {
  let service: AccessProfilesService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        AccessProfilesService,
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(AccessProfilesService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    localStorage.clear();
  });

  it('lists profiles and creates profiles with the API permission model', () => {
    const profile: AccessProfile = {
      id: 'custom-profile',
      name: 'Project Lead',
      description: 'Coordinates project work.',
      permissions: ['view-tasks', 'edit-tasks'],
    };
    const payload: AccessProfileWriteRequest = {
      name: profile.name,
      description: profile.description,
      permissions: profile.permissions,
    };
    localStorage.setItem('token', 'signed-token');

    service.getProfiles().subscribe((profiles) => expect(profiles).toEqual([profile]));
    const listRequest = httpTesting.expectOne(`${API_BASE_URL}/access-profiles`);
    expect(listRequest.request.method).toBe('GET');
    expect(listRequest.request.headers.get('Authorization')).toBe('Bearer signed-token');
    listRequest.flush([profile]);

    service.createProfile(payload).subscribe((createdProfile) => expect(createdProfile).toEqual(profile));
    const createRequest = httpTesting.expectOne(`${API_BASE_URL}/access-profiles`);
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.body).toEqual(payload);
    createRequest.flush(profile);
  });

  it('updates and deletes profiles by their encoded identifiers', () => {
    const profile: AccessProfile = {
      id: 'custom/profile',
      name: 'Project Lead',
      description: 'Updated description.',
      permissions: ['view-tasks'],
    };
    const payload: AccessProfileWriteRequest = {
      name: profile.name,
      description: profile.description,
      permissions: profile.permissions,
    };

    service.updateProfile(profile.id, payload).subscribe((updatedProfile) => {
      expect(updatedProfile).toEqual(profile);
    });
    const updateRequest = httpTesting.expectOne(`${API_BASE_URL}/access-profiles/custom%2Fprofile`);
    expect(updateRequest.request.method).toBe('PUT');
    expect(updateRequest.request.body).toEqual(payload);
    updateRequest.flush(profile);

    service.deleteProfile(profile.id).subscribe();
    const deleteRequest = httpTesting.expectOne(`${API_BASE_URL}/access-profiles/custom%2Fprofile`);
    expect(deleteRequest.request.method).toBe('DELETE');
    deleteRequest.flush(null);
  });
});
