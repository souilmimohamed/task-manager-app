import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../auth/api-url';

export interface AccessProfile {
  id: string;
  name: string;
  description: string;
  permissions: string[];
}

export type AccessProfileWriteRequest = Omit<AccessProfile, 'id'>;

@Injectable({ providedIn: 'root' })
export class AccessProfilesService {
  private readonly profilesUrl = `${API_BASE_URL}/access-profiles`;

  constructor(private readonly http: HttpClient) {}

  getProfiles(): Observable<AccessProfile[]> {
    return this.http.get<AccessProfile[]>(this.profilesUrl);
  }

  createProfile(request: AccessProfileWriteRequest): Observable<AccessProfile> {
    return this.http.post<AccessProfile>(this.profilesUrl, request);
  }

  updateProfile(id: string, request: AccessProfileWriteRequest): Observable<AccessProfile> {
    return this.http.put<AccessProfile>(
      `${this.profilesUrl}/${encodeURIComponent(id)}`,
      request,
    );
  }

  deleteProfile(id: string): Observable<void> {
    return this.http.delete<void>(`${this.profilesUrl}/${encodeURIComponent(id)}`);
  }
}
