import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { API_BASE_URL } from '../auth/api-url';
import { authInterceptor } from '../auth/auth.interceptor';
import { LabelWriteRequest, LabelsService, TaskLabel } from './labels.service';

describe('LabelsService', () => {
  let service: LabelsService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        LabelsService,
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(LabelsService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    localStorage.clear();
  });

  it('lists labels and creates a label with the authenticated API', () => {
    const label: TaskLabel = { id: 'bug', name: 'Bug', color: '#ff8b38' };
    const payload: LabelWriteRequest = { name: label.name, color: label.color };
    localStorage.setItem('token', 'signed-token');

    service.getLabels().subscribe((labels) => expect(labels).toEqual([label]));
    const listRequest = httpTesting.expectOne(`${API_BASE_URL}/labels`);
    expect(listRequest.request.method).toBe('GET');
    expect(listRequest.request.headers.get('Authorization')).toBe('Bearer signed-token');
    listRequest.flush([label]);

    service.createLabel(payload).subscribe((createdLabel) => expect(createdLabel).toEqual(label));
    const createRequest = httpTesting.expectOne(`${API_BASE_URL}/labels`);
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.body).toEqual(payload);
    createRequest.flush(label);
  });

  it('updates and deletes labels by their encoded identifiers', () => {
    const label: TaskLabel = { id: 'priority/urgent', name: 'Urgent', color: '#ef5962' };
    const payload: LabelWriteRequest = { name: label.name, color: label.color };

    service.updateLabel(label.id, payload).subscribe((updatedLabel) => {
      expect(updatedLabel).toEqual(label);
    });
    const updateRequest = httpTesting.expectOne(`${API_BASE_URL}/labels/priority%2Furgent`);
    expect(updateRequest.request.method).toBe('PUT');
    expect(updateRequest.request.body).toEqual(payload);
    updateRequest.flush(label);

    service.deleteLabel(label.id).subscribe();
    const deleteRequest = httpTesting.expectOne(`${API_BASE_URL}/labels/priority%2Furgent`);
    expect(deleteRequest.request.method).toBe('DELETE');
    deleteRequest.flush(null);
  });
});
