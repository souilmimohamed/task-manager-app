import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../auth/api-url';

export interface TaskLabel {
  id: string;
  name: string;
  color: string;
}

export type LabelWriteRequest = Omit<TaskLabel, 'id'>;

@Injectable({ providedIn: 'root' })
export class LabelsService {
  private readonly labelsUrl = `${API_BASE_URL}/labels`;

  constructor(private readonly http: HttpClient) {}

  getLabels(): Observable<TaskLabel[]> {
    return this.http.get<TaskLabel[]>(this.labelsUrl);
  }

  createLabel(request: LabelWriteRequest): Observable<TaskLabel> {
    return this.http.post<TaskLabel>(this.labelsUrl, request);
  }

  updateLabel(id: string, request: LabelWriteRequest): Observable<TaskLabel> {
    return this.http.put<TaskLabel>(`${this.labelsUrl}/${encodeURIComponent(id)}`, request);
  }

  deleteLabel(id: string): Observable<void> {
    return this.http.delete<void>(`${this.labelsUrl}/${encodeURIComponent(id)}`);
  }
}
