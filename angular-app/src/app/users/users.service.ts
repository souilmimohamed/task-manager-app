import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../auth/api-url';

export type UserStatus = 'Active' | 'Invited';

export interface WorkspaceUser {
  id: string;
  name: string;
  username: string;
  profileId: string;
  status: UserStatus;
}

export interface UserWriteRequest {
  name: string;
  username: string;
  password?: string;
  profileId: string | null;
  status: UserStatus;
}

@Injectable({ providedIn: 'root' })
export class UsersService {
  private readonly usersUrl = `${API_BASE_URL}/users`;

  constructor(private readonly http: HttpClient) {}

  getUsers(): Observable<WorkspaceUser[]> {
    return this.http.get<WorkspaceUser[]>(this.usersUrl);
  }

  createUser(request: UserWriteRequest): Observable<WorkspaceUser> {
    return this.http.post<WorkspaceUser>(this.usersUrl, request);
  }

  updateUser(id: string, request: UserWriteRequest): Observable<WorkspaceUser> {
    return this.http.put<WorkspaceUser>(`${this.usersUrl}/${encodeURIComponent(id)}`, request);
  }

  deleteUser(id: string): Observable<void> {
    return this.http.delete<void>(`${this.usersUrl}/${encodeURIComponent(id)}`);
  }
}
