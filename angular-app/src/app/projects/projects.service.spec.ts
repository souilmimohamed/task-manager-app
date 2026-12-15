import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { API_BASE_URL } from '../auth/api-url';
import { authInterceptor } from '../auth/auth.interceptor';
import { Project, ProjectsService, ProjectWriteRequest } from './projects.service';

describe('ProjectsService', () => {
  let service: ProjectsService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        ProjectsService,
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(ProjectsService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    localStorage.clear();
  });

  it('lists projects and creates a project with the authenticated API', () => {
    const project: Project = {
      id: 'website-redesign',
      name: 'Website Redesign',
      color: '#7057e8',
    };
    const payload: ProjectWriteRequest = { name: project.name, color: project.color };
    localStorage.setItem('token', 'signed-token');

    service.getProjects().subscribe((projects) => expect(projects).toEqual([project]));
    const listRequest = httpTesting.expectOne(`${API_BASE_URL}/projects`);
    expect(listRequest.request.method).toBe('GET');
    expect(listRequest.request.headers.get('Authorization')).toBe('Bearer signed-token');
    listRequest.flush([project]);

    service.createProject(payload).subscribe((createdProject) => expect(createdProject).toEqual(project));
    const createRequest = httpTesting.expectOne(`${API_BASE_URL}/projects`);
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.body).toEqual(payload);
    createRequest.flush(project);
  });

  it('updates and deletes projects by their encoded identifiers', () => {
    const project: Project = {
      id: 'team/operations',
      name: 'Team Operations',
      color: '#32a852',
    };
    const payload: ProjectWriteRequest = { name: project.name, color: project.color };

    service.updateProject(project.id, payload).subscribe((updatedProject) => {
      expect(updatedProject).toEqual(project);
    });
    const updateRequest = httpTesting.expectOne(`${API_BASE_URL}/projects/team%2Foperations`);
    expect(updateRequest.request.method).toBe('PUT');
    expect(updateRequest.request.body).toEqual(payload);
    updateRequest.flush(project);

    service.deleteProject(project.id).subscribe();
    const deleteRequest = httpTesting.expectOne(`${API_BASE_URL}/projects/team%2Foperations`);
    expect(deleteRequest.request.method).toBe('DELETE');
    deleteRequest.flush(null);
  });
});
