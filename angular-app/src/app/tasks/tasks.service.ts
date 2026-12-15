import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../auth/api-url';

export type TaskStatus = 'To Do' | 'In Progress' | 'Review' | 'Done';

export interface TaskSubtask {
  id?: string;
  title: string;
  done: boolean;
}

export interface WorkspaceTask {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  labels: string[];
  projectId: string | null;
  color: string;
  dueDate: string | null;
  assigneeId: string | null;
  assignee: string;
  subtasks: TaskSubtask[];
  createdAt: string;
}

export interface TaskWriteRequest {
  title: string;
  description: string;
  status: TaskStatus;
  labels: string[];
  projectId: string | null;
  color: string;
  dueDate: string | null;
  assigneeId: string | null;
  subtasks: Array<Pick<TaskSubtask, 'title' | 'done'>>;
}

export interface TaskAssignee {
  id: string;
  name: string;
}

@Injectable({ providedIn: 'root' })
export class TasksService {
  private readonly tasksUrl = `${API_BASE_URL}/tasks`;

  constructor(private readonly http: HttpClient) {}

  getTasks(): Observable<WorkspaceTask[]> {
    return this.http.get<WorkspaceTask[]>(this.tasksUrl);
  }

  getAssignees(): Observable<TaskAssignee[]> {
    return this.http.get<TaskAssignee[]>(`${this.tasksUrl}/assignees`);
  }

  createTask(request: TaskWriteRequest): Observable<WorkspaceTask> {
    return this.http.post<WorkspaceTask>(this.tasksUrl, request);
  }

  updateTask(id: string, request: TaskWriteRequest): Observable<WorkspaceTask> {
    return this.http.put<WorkspaceTask>(`${this.tasksUrl}/${encodeURIComponent(id)}`, request);
  }

  deleteTask(id: string): Observable<void> {
    return this.http.delete<void>(`${this.tasksUrl}/${encodeURIComponent(id)}`);
  }
}
