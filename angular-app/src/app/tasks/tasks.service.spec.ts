import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { API_BASE_URL } from '../auth/api-url';
import { authInterceptor } from '../auth/auth.interceptor';
import { TaskAssignee, TaskWriteRequest, TasksService, WorkspaceTask } from './tasks.service';

describe('TasksService', () => {
  let service: TasksService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        TasksService,
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(TasksService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    localStorage.clear();
  });

  it('loads tasks and assignees with the stored authorization token', () => {
    const task: WorkspaceTask = {
      id: 'task-1',
      title: 'Review release',
      description: '',
      status: 'To Do',
      labels: [],
      projectId: null,
      color: '#7057e8',
      dueDate: null,
      assigneeId: null,
      assignee: '',
      subtasks: [],
      createdAt: '2026-11-23T12:00:00Z',
    };
    const assignee: TaskAssignee = { id: 'user-1', name: 'Taylor Smith' };
    localStorage.setItem('token', 'signed-token');

    service.getTasks().subscribe((tasks) => expect(tasks).toEqual([task]));
    const tasksRequest = httpTesting.expectOne(`${API_BASE_URL}/tasks`);
    expect(tasksRequest.request.method).toBe('GET');
    expect(tasksRequest.request.headers.get('Authorization')).toBe('Bearer signed-token');
    tasksRequest.flush([task]);

    service.getAssignees().subscribe((assignees) => expect(assignees).toEqual([assignee]));
    const assigneesRequest = httpTesting.expectOne(`${API_BASE_URL}/tasks/assignees`);
    expect(assigneesRequest.request.method).toBe('GET');
    assigneesRequest.flush([assignee]);
  });

  it('creates, updates, and deletes tasks using their API routes', () => {
    const request: TaskWriteRequest = {
      title: 'Review release',
      description: '',
      status: 'To Do',
      labels: ['release'],
      projectId: null,
      color: '#7057e8',
      dueDate: null,
      assigneeId: 'user-1',
      subtasks: [{ title: 'Check build', done: false }],
    };
    const task: WorkspaceTask = {
      id: 'task/1',
      ...request,
      assignee: 'Taylor Smith',
      createdAt: '2026-11-23T12:00:00Z',
    };

    service.createTask(request).subscribe((created) => expect(created).toEqual(task));
    const createRequest = httpTesting.expectOne(`${API_BASE_URL}/tasks`);
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.body).toEqual(request);
    createRequest.flush(task);

    service.updateTask(task.id, request).subscribe((updated) => expect(updated).toEqual(task));
    const updateRequest = httpTesting.expectOne(`${API_BASE_URL}/tasks/task%2F1`);
    expect(updateRequest.request.method).toBe('PUT');
    expect(updateRequest.request.body).toEqual(request);
    updateRequest.flush(task);

    service.deleteTask(task.id).subscribe();
    const deleteRequest = httpTesting.expectOne(`${API_BASE_URL}/tasks/task%2F1`);
    expect(deleteRequest.request.method).toBe('DELETE');
    deleteRequest.flush(null);
  });
});
