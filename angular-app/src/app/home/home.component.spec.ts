import { CommonModule } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import {
  AccessProfile,
  AccessProfileWriteRequest,
  AccessProfilesService,
} from '../access-profiles/access-profiles.service';
import { LabelWriteRequest, LabelsService, TaskLabel } from '../labels/labels.service';
import { Project, ProjectsService, ProjectWriteRequest } from '../projects/projects.service';
import { TaskAssignee, TaskWriteRequest, TasksService, WorkspaceTask } from '../tasks/tasks.service';
import { UsersService, UserWriteRequest } from '../users/users.service';
import { HomeComponent } from './home.component';

describe('HomeComponent', () => {
  beforeEach(async () => {
    const initialProfiles: AccessProfile[] = [
      {
        id: 'administrator',
        name: 'Administrator',
        description: 'Full access.',
        permissions: ['view-tasks', 'manage-users'],
      },
      {
        id: 'viewer',
        name: 'Viewer',
        description: 'Read-only access.',
        permissions: ['view-tasks'],
      },
    ];
    const initialLabels: TaskLabel[] = [
      { id: 'feature', name: 'Feature', color: '#7057e8' },
      { id: 'bug', name: 'Bug', color: '#ff8b38' },
      { id: 'work', name: 'Work', color: '#3980f6' },
      { id: 'personal', name: 'Personal', color: '#32a852' },
      { id: 'high-priority', name: 'High Priority', color: '#ef5962' },
      { id: 'ui', name: 'UI', color: '#19a6ad' },
    ];
    const initialProjects: Project[] = [
      { id: 'website-redesign', name: 'Website Redesign', color: '#7057e8' },
      { id: 'mobile-app', name: 'Mobile App', color: '#3980f6' },
      { id: 'data-platform', name: 'Data Platform', color: '#ff8b38' },
      { id: 'team-operations', name: 'Team Operations', color: '#32a852' },
    ];
    const initialAssignees: TaskAssignee[] = [
      { id: 'test-user', name: 'Mohamed Souilmi' },
      { id: 'john-doe', name: 'John Doe' },
      { id: 'sarah-lee', name: 'Sarah Lee' },
      { id: 'alex-morgan', name: 'Alex Morgan' },
    ];
    const initialTasks: WorkspaceTask[] = [
      { id: 'task-1', title: 'Prepare project documentation', description: 'Gather the key project decisions and prepare the onboarding guide.', status: 'To Do', labels: ['work'], projectId: 'team-operations', color: '#3980f6', dueDate: '2026-11-22', assigneeId: 'test-user', assignee: 'Mohamed Souilmi', subtasks: [], createdAt: '2026-11-17' },
      { id: 'task-2', title: 'Fix login issue on mobile', description: 'Resolve the layout and sign-in issue on smaller screens.', status: 'To Do', labels: ['bug'], projectId: 'mobile-app', color: '#ff8b38', dueDate: '2026-11-23', assigneeId: 'john-doe', assignee: 'John Doe', subtasks: [], createdAt: '2026-11-18' },
      { id: 'task-3', title: 'Plan next sprint', description: 'Collect priorities and prepare the next sprint backlog.', status: 'To Do', labels: ['work'], projectId: 'team-operations', color: '#3980f6', dueDate: '2026-11-24', assigneeId: 'test-user', assignee: 'Mohamed Souilmi', subtasks: [], createdAt: '2026-11-19' },
      { id: 'task-4', title: 'Implement export feature', description: 'Add export to Excel and PDF for reports.', status: 'In Progress', labels: ['feature', 'high-priority'], projectId: 'data-platform', color: '#7057e8', dueDate: '2026-11-21', assigneeId: 'john-doe', assignee: 'John Doe', subtasks: [{ title: 'Prepare export logic', done: true }, { title: 'Add tests', done: true }, { title: 'Update documentation', done: false }], createdAt: '2026-11-16' },
      { id: 'task-5', title: 'Update user profile page', description: 'Improve the user profile page with new settings and a better layout.', status: 'In Progress', labels: ['feature', 'personal'], projectId: 'website-redesign', color: '#7057e8', dueDate: '2026-11-20', assigneeId: 'test-user', assignee: 'Mohamed Souilmi', subtasks: [{ title: 'Design UI updates', done: true }, { title: 'Implement changes', done: true }, { title: 'Run tests', done: false }], createdAt: '2026-11-17' },
      { id: 'task-6', title: 'Optimize database queries', description: 'Review slow queries and improve response times.', status: 'Review', labels: ['work'], projectId: 'data-platform', color: '#3980f6', dueDate: '2026-11-21', assigneeId: 'sarah-lee', assignee: 'Sarah Lee', subtasks: [], createdAt: '2026-11-18' },
      { id: 'task-7', title: 'Design new dashboard', description: 'Create a clear dashboard layout for the workspace.', status: 'Done', labels: ['feature', 'ui'], projectId: 'website-redesign', color: '#7057e8', dueDate: '2026-11-18', assigneeId: 'test-user', assignee: 'Mohamed Souilmi', subtasks: [], createdAt: '2026-11-14' },
      { id: 'task-8', title: 'Update dependencies', description: 'Update project dependencies and verify compatibility.', status: 'Done', labels: ['bug'], projectId: 'data-platform', color: '#ff8b38', dueDate: '2026-11-17', assigneeId: 'alex-morgan', assignee: 'Alex Morgan', subtasks: [], createdAt: '2026-11-13' },
    ];
    const taskResponse = (request: TaskWriteRequest, id: string): WorkspaceTask => ({
      id,
      ...request,
      assignee: initialAssignees.find((assignee) => assignee.id === request.assigneeId)?.name ?? '',
      createdAt: initialTasks.find((task) => task.id === id)?.createdAt ?? '2026-11-23',
    });
    const profileResponse = (request: AccessProfileWriteRequest, id: string) => ({
      id,
      ...request,
    });
    const userResponse = (request: UserWriteRequest, id: string) => ({
      id,
      name: request.name,
      username: request.username,
      profileId: request.profileId ?? '',
      status: request.status,
    });
    await TestBed.configureTestingModule({
      imports: [CommonModule, DragDropModule, FormsModule, RouterModule.forRoot([])],
      declarations: [HomeComponent],
      providers: [
        {
          provide: AuthService,
          useValue: {
            logout: () => undefined,
            hasPermission: () => true,
            getAccess: () => ({
              id: 'test-user',
              name: 'Test User',
              username: 'test-user',
              profileId: 'administrator',
              profileName: 'Administrator',
              permissions: [
                'view-tasks',
                'create-tasks',
                'edit-tasks',
                'delete-tasks',
                'manage-users',
                'view-settings',
                'manage-settings',
              ],
            }),
            getHomeUrl: () => '/home/board',
          },
        },
        {
          provide: UsersService,
          useValue: {
            getUsers: () => of([]),
            createUser: (request: UserWriteRequest) => of(userResponse(request, 'created-user')),
            updateUser: (id: string, request: UserWriteRequest) => of(userResponse(request, id)),
            deleteUser: () => of(undefined),
          },
        },
        {
          provide: AccessProfilesService,
          useValue: {
            getProfiles: () => of(initialProfiles),
            createProfile: (request: AccessProfileWriteRequest) =>
              of(profileResponse(request, 'project-lead')),
            updateProfile: (id: string, request: AccessProfileWriteRequest) =>
              of(profileResponse(request, id)),
            deleteProfile: () => of(undefined),
          },
        },
        {
          provide: LabelsService,
          useValue: {
            getLabels: () => of(initialLabels),
            createLabel: (request: LabelWriteRequest) =>
              of({ id: request.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), ...request }),
            updateLabel: (id: string, request: LabelWriteRequest) => of({ id, ...request }),
            deleteLabel: () => of(undefined),
          },
        },
        {
          provide: ProjectsService,
          useValue: {
            getProjects: () => of(initialProjects),
            createProject: (request: ProjectWriteRequest) =>
              of({ id: request.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), ...request }),
            updateProject: (id: string, request: ProjectWriteRequest) => of({ id, ...request }),
            deleteProject: () => of(undefined),
          },
        },
        {
          provide: TasksService,
          useValue: {
            getTasks: () => of(initialTasks.map((task) => ({
              ...task,
              labels: [...task.labels],
              subtasks: task.subtasks.map((subtask) => ({ ...subtask })),
            }))),
            getAssignees: () => of(initialAssignees),
            createTask: (request: TaskWriteRequest) => of(taskResponse(request, 'created-task')),
            updateTask: (id: string, request: TaskWriteRequest) => of(taskResponse(request, id)),
            deleteTask: () => of(undefined),
          },
        },
      ],
    }).compileComponents();
  });

  it('creates a task with the selected status and labels', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    const component = fixture.componentInstance;

    component.openTaskEditor();
    component.taskDraft.title = 'Ship task manager';
    component.taskDraft.status = 'In Progress';
    component.taskDraft.labels = ['feature'];
    component.saveTask();

    expect(component.tasks[0]).toMatchObject({
      title: 'Ship task manager',
      status: 'In Progress',
      labels: ['feature'],
      projectId: 'website-redesign',
    });
    expect(component.taskFormOpen).toBe(false);
  });

  it('filters tasks by search text and quick filter', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    const component = fixture.componentInstance;

    component.searchText = 'export';
    expect(component.filteredTasks.map((task) => task.title)).toEqual(['Implement export feature']);

    component.searchText = '';
    component.quickFilter = 'high-priority';
    expect(component.filteredTasks.length).toBeGreaterThan(0);
    expect(component.filteredTasks.every((task) => task.labels.includes('high-priority'))).toBe(true);
  });

  it('switches between a seven-day week and the full month grid', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    const component = fixture.componentInstance;

    component.calendarView = 'week';
    expect(component.calendarDays).toHaveLength(7);

    component.calendarView = 'month';
    expect(component.calendarDays).toHaveLength(42);
  });

  it('moves a task into the dropped status column', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    const component = fixture.componentInstance;
    const task = component.tasks[0];

    component.moveTask(task, 'Done');

    expect(task.status).toBe('Done');
    expect(component.statusColor(task.status)).toBe('#32a852');
  });

  it('manages projects and clears task references when one is deleted', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    const component = fixture.componentInstance;
    const task = component.tasks[0];
    const project = component.projects[0];

    expect(component.projectFor(task)?.name).toBe('Team Operations');

    component.editProject(project);
    component.projectDraft.name = 'Web Refresh';
    component.addProject();
    expect(component.projectFor(component.tasks[6])?.name).toBe('Web Refresh');

    component.deleteProject(project);
    expect(component.tasks[6].projectId).toBe(project.id);
    expect(component.deleteConfirmation?.title).toBe('Delete project?');
    component.confirmDelete();
    expect(component.tasks[6].projectId).toBe('');
    expect(component.projectFor(component.tasks[6])).toBeUndefined();
  });

  it('updates and deletes labels through the settings API', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    const component = fixture.componentInstance;
    const label = component.labels.find((item) => item.id === 'bug');
    expect(label).toBeDefined();
    if (!label) return;

    component.editLabel(label);
    component.labelDraft.name = 'Defect';
    component.addLabel();

    expect(component.labels.find((item) => item.id === label.id)?.name).toBe('Defect');
    component.deleteLabel(label);

    expect(component.labels.some((item) => item.id === label.id)).toBe(true);
    component.confirmDelete();
    expect(component.labels.some((item) => item.id === label.id)).toBe(false);
    expect(component.tasks.some((task) => task.labels.includes(label.id))).toBe(false);
  });

  it('manages workspace users and access profiles', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    const component = fixture.componentInstance;
    component.loadProfiles();

    component.userDraft = {
      name: 'Taylor Smith',
      username: 'Taylor',
      profileId: 'viewer',
      status: 'Invited',
    };
    component.addUser();
    const user = component.users[component.users.length - 1];
    expect(user.username).toBe('taylor');
    expect(component.userProfileName(user)).toBe('Viewer');

    const viewerProfile = component.accessProfiles.find((profile) => profile.id === 'viewer');
    expect(viewerProfile).toBeDefined();
    if (!viewerProfile) return;
    component.deleteProfile(viewerProfile);
    expect(user.profileId).toBe('viewer');
    component.confirmDelete();
    expect(user.profileId).toBe('');

    component.profileDraft = {
      name: 'Project Lead',
      description: 'Coordinates project work.',
      permissions: ['view-tasks'],
    };
    component.addProfile();
    const customProfile = component.accessProfiles[component.accessProfiles.length - 1];
    component.editProfile(customProfile);
    component.toggleProfilePermission('edit-tasks');
    component.addProfile();
    expect(
      component.accessProfiles.find((profile) => profile.id === customProfile.id)?.permissions,
    ).toContain('edit-tasks');
  });

  it('only deletes a task after the confirmation is accepted', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    const component = fixture.componentInstance;
    const task = component.tasks[0];

    component.deleteTask(task);
    expect(component.tasks).toContain(task);
    component.cancelDeleteConfirmation();
    expect(component.tasks).toContain(task);

    component.deleteTask(task);
    component.confirmDelete();
    expect(component.tasks).not.toContain(task);
  });

  it('requires a valid password when creating an active user', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    const component = fixture.componentInstance;

    component.userDraft = {
      name: 'Taylor Smith',
      username: 'taylor',
      profileId: '',
      status: 'Active',
    };
    component.addUser();

    expect(component.users).toHaveLength(0);
    expect(component.userError).toContain('at least 12 characters');
  });

  it('clears the loading state and reports synchronous user API errors', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    const component = fixture.componentInstance;
    const usersService = TestBed.inject(UsersService);
    usersService.getUsers = () => {
      throw new Error('Missing local auth key');
    };

    component.openAccessManagement();

    expect(component.usersLoading).toBe(false);
    expect(component.usersError).toBe('Missing local auth key');
  });

  it('adds task comments to activity and raises a notification', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    const component = fixture.componentInstance;
    const task = component.tasks[3];
    const unreadBefore = component.unreadNotificationCount;

    component.commentDraft = 'The export preview is ready.';
    component.addComment(task);

    expect(component.commentsFor(task).at(-1)?.message).toBe('The export preview is ready.');
    expect(component.activityFor(task)[0].action).toBe('added a comment');
    expect(component.unreadNotificationCount).toBe(unreadBefore + 1);
    expect(component.commentDraft).toBe('');
  });

  it('marks notifications as read and opens their related task', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    const component = fixture.componentInstance;
    const notification = {
      id: 'notification-test',
      title: 'Task update',
      message: 'A task has changed.',
      taskId: component.tasks[0].id,
      createdAt: new Date().toISOString(),
      read: false,
    };
    component.notifications.push(notification);

    component.openNotification(notification);

    expect(notification.read).toBe(true);
    expect(component.page).toBe('board');
    expect(component.selectedTaskId).toBe(notification.taskId);
    expect(component.detailsOpen).toBe(true);
  });

  it('shows and hides filters on the board without clearing them', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.board-filter-panel')).toBeNull();
    const toggle = fixture.nativeElement.querySelector('button[aria-expanded]') as HTMLButtonElement;
    toggle.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.board-filter-panel')).toBeTruthy();

    component.filterStatus = 'Done';
    toggle.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.board-filter-panel')).toBeNull();
    expect(component.tasksForStatus('Done')).toHaveLength(2);
  });
});
