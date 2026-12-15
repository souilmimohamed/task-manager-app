import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../auth/api-url';

export interface Project {
  id: string;
  name: string;
  color: string;
}

export type ProjectWriteRequest = Omit<Project, 'id'>;

@Injectable({ providedIn: 'root' })
export class ProjectsService {
  private readonly projectsUrl = `${API_BASE_URL}/projects`;

  constructor(private readonly http: HttpClient) {}

  getProjects(): Observable<Project[]> {
    return this.http.get<Project[]>(this.projectsUrl);
  }

  createProject(request: ProjectWriteRequest): Observable<Project> {
    return this.http.post<Project>(this.projectsUrl, request);
  }

  updateProject(id: string, request: ProjectWriteRequest): Observable<Project> {
    return this.http.put<Project>(`${this.projectsUrl}/${encodeURIComponent(id)}`, request);
  }

  deleteProject(id: string): Observable<void> {
    return this.http.delete<void>(`${this.projectsUrl}/${encodeURIComponent(id)}`);
  }
}
