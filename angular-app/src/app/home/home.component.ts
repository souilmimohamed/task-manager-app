import { ChangeDetectorRef, Component } from '@angular/core';
import { CdkDragDrop } from '@angular/cdk/drag-drop';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { defer, finalize, TimeoutError, timeout } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../auth/auth.service';
import {
  AccessProfile,
  AccessProfileWriteRequest,
  AccessProfilesService,
} from '../access-profiles/access-profiles.service';
import { LabelWriteRequest, LabelsService, TaskLabel } from '../labels/labels.service';
import { Project, ProjectsService, ProjectWriteRequest } from '../projects/projects.service';
import {
  TaskAssignee,
  TaskStatus,
  TaskSubtask,
  TaskWriteRequest,
  TasksService,
  WorkspaceTask,
} from '../tasks/tasks.service';
import { UserWriteRequest, UsersService, WorkspaceUser } from '../users/users.service';

type WorkspacePage = 'dashboard' | 'board' | 'filters' | 'notifications' | 'settings' | 'access';
type MainView = 'board' | 'table' | 'calendar';
type CalendarView = 'month' | 'week';

interface ActivityEntry {
  id: string;
  taskId: string;
  action: string;
  actor: string;
  createdAt: string;
}

interface TaskComment {
  id: string;
  taskId: string;
  author: string;
  message: string;
  createdAt: string;
}

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  taskId: string;
  createdAt: string;
  read: boolean;
}

interface DeleteConfirmation {
  title: string;
  message: string;
  action: () => void;
}

type Task = WorkspaceTask;
type Subtask = TaskSubtask;

interface TaskDraft {
  title: string;
  description: string;
  status: TaskStatus;
  labels: string[];
  projectId: string;
  color: string;
  dueDate: string;
  assigneeId: string;
  subtasks: Subtask[];
}

interface CalendarDay {
  date: Date;
  inMonth: boolean;
}

@Component({
  selector: 'app-home',
  standalone: false,
  templateUrl: './home.component.html',
})
export class HomeComponent {
  readonly statuses: TaskStatus[] = ['To Do', 'In Progress', 'Review', 'Done'];
  readonly statusListIds = ['to-do', 'in-progress', 'review', 'done'];
  assignees: TaskAssignee[] = [];
  readonly labelColors = ['#7057e8', '#ff8b38', '#3980f6', '#32a852', '#ef5962', '#19a6ad'];
  readonly weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  labels: TaskLabel[] = [];
  projects: Project[] = [];
  tasksLoading = false;
  tasksSaving = false;
  deletingTaskId: string | null = null;
  tasksError: string | null = null;
  taskError: string | null = null;
  assigneesError: string | null = null;
  readonly permissionOptions = [
    { id: 'view-tasks', name: 'View tasks' },
    { id: 'create-tasks', name: 'Create tasks' },
    { id: 'edit-tasks', name: 'Edit tasks' },
    { id: 'delete-tasks', name: 'Delete tasks' },
    { id: 'manage-users', name: 'Manage users' },
    { id: 'view-settings', name: 'Access Settings module' },
    { id: 'manage-settings', name: 'Manage workspace settings' },
  ];
  accessProfiles: AccessProfile[] = [];
  users: WorkspaceUser[] = [];
  tasks: Task[] = [];
  readonly activityLog: ActivityEntry[] = [];
  readonly comments: TaskComment[] = [];
  readonly notifications: NotificationItem[] = [];

  page: WorkspacePage = 'board';
  mainView: MainView = 'board';
  calendarView: CalendarView = 'month';
  settingsTab: 'general' | 'labels' | 'projects' = 'general';
  accessTab: 'users' | 'profiles' = 'users';
  calendarMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  calendarFocusDate = new Date();
  searchText = '';
  filterStatus = '';
  filterLabel = '';
  filterAssignee = '';
  dueDateFilter = '';
  quickFilter = '';
  taskFormOpen = false;
  detailsOpen = false;
  filtersVisible = false;
  labelEditorOpen = false;
  projectEditorOpen = false;
  userEditorOpen = false;
  profileEditorOpen = false;
  usersLoading = false;
  userSaving = false;
  deletingUserId: string | null = null;
  usersError: string | null = null;
  userError: string | null = null;
  userPassword = '';
  accessProfilesLoading = false;
  profileSaving = false;
  deletingProfileId: string | null = null;
  accessProfilesError: string | null = null;
  profileError: string | null = null;
  labelsLoading = false;
  projectsLoading = false;
  labelSaving = false;
  projectSaving = false;
  deletingLabelId: string | null = null;
  deletingProjectId: string | null = null;
  labelsError: string | null = null;
  projectsError: string | null = null;
  labelError: string | null = null;
  projectError: string | null = null;
  editingTaskId: string | null = null;
  selectedTaskId: string | null = null;
  editingLabelId: string | null = null;
  editingProjectId: string | null = null;
  editingUserId: string | null = null;
  editingProfileId: string | null = null;
  labelDraft = { name: '', color: '#7057e8' };
  projectDraft = { name: '', color: '#7057e8' };
  deleteConfirmation: DeleteConfirmation | null = null;
  userDraft: Omit<WorkspaceUser, 'id'> = this.createUserDraft();
  profileDraft: Omit<AccessProfile, 'id'> = this.createProfileDraft();
  taskDraft: TaskDraft = this.createTaskDraft();
  commentDraft = '';

  constructor(
    private readonly router: Router,
    private readonly route: ActivatedRoute,
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
    private readonly accessProfilesService: AccessProfilesService,
    private readonly labelsService: LabelsService,
    private readonly projectsService: ProjectsService,
    private readonly tasksService: TasksService,
    private readonly changeDetector: ChangeDetectorRef,
  ) {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const routePage = params.get('page');
      if (routePage === null) return;
      if (!this.isWorkspacePage(routePage)) {
        void this.router.navigateByUrl('/home/board', { replaceUrl: true });
        return;
      }
      if (!this.canVisitPage(routePage)) {
        void this.router.navigateByUrl(this.authService.getHomeUrl(), { replaceUrl: true });
        return;
      }

      if (this.page !== routePage) {
        this.page = routePage;
        if (routePage === 'access') this.loadAccessManagementData();
      }
    });
    if (this.hasPermission('view-tasks')) {
      this.loadTasks();
      this.loadAssignees();
    }
    if (this.hasPermission('view-tasks') || this.canAccessSettings) {
      this.loadLabels();
      this.loadProjects();
    }
  }

  hasPermission(permission: string): boolean {
    return this.authService.hasPermission(permission);
  }

  get canAccessSettings(): boolean {
    return this.hasPermission('view-settings') || this.hasPermission('manage-settings');
  }

  get canReadSettingsResources(): boolean {
    return this.hasPermission('view-tasks') || this.canAccessSettings;
  }

  get homeRoute(): string {
    return this.authService.getHomeUrl();
  }

  get currentUserName(): string {
    return this.authService.getAccess()?.name ?? 'User';
  }

  get currentUserInitials(): string {
    return this.currentUserName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('');
  }

  get filteredTasks(): Task[] {
    const query = this.searchText.trim().toLowerCase();
    return this.tasks.filter((task) => {
      const matchesQuery =
        !query ||
        task.title.toLowerCase().includes(query) ||
        task.description.toLowerCase().includes(query) ||
        task.assignee.toLowerCase().includes(query) ||
        (this.projectFor(task)?.name.toLowerCase().includes(query) ?? false) ||
        this.labelsFor(task).some((label) => label.name.toLowerCase().includes(query));
      const matchesStatus = !this.filterStatus || task.status === this.filterStatus;
      const matchesLabel = !this.filterLabel || task.labels.includes(this.filterLabel);
      const matchesAssignee = !this.filterAssignee || task.assigneeId === this.filterAssignee;
      const matchesDueDate = this.matchesDueDate(task);
      const matchesQuickFilter =
        !this.quickFilter ||
        (this.quickFilter === 'overdue' && task.status !== 'Done' && !!task.dueDate && task.dueDate < this.todayKey) ||
        (this.quickFilter === 'my-tasks' && task.assigneeId === this.authService.getAccess()?.id) ||
        (this.quickFilter === 'high-priority' && task.labels.includes('high-priority'));
      return matchesQuery && matchesStatus && matchesLabel && matchesAssignee && matchesDueDate && matchesQuickFilter;
    });
  }

  get calendarTitle(): string {
    return new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' }).format(this.calendarMonth);
  }

  get calendarDays(): CalendarDay[] {
    const firstDate = this.calendarView === 'week'
      ? this.calendarFocusDate
      : new Date(this.calendarMonth.getFullYear(), this.calendarMonth.getMonth(), 1);
    const offset = (firstDate.getDay() + 6) % 7;
    const gridStart = new Date(firstDate);
    gridStart.setDate(firstDate.getDate() - offset);
    return Array.from({ length: this.calendarView === 'week' ? 7 : 42 }, (_, index) => {
      const date = new Date(gridStart);
      date.setDate(gridStart.getDate() + index);
      return { date, inMonth: date.getMonth() === this.calendarMonth.getMonth() };
    });
  }

  get progress(): number {
    return this.tasks.length ? Math.round((this.tasks.filter((task) => task.status === 'Done').length / this.tasks.length) * 100) : 0;
  }

  get overdueCount(): number {
    return this.tasks.filter(
      (task) => task.status !== 'Done' && !!task.dueDate && task.dueDate < this.todayKey,
    ).length;
  }

  get myTaskCount(): number {
    const userId = this.authService.getAccess()?.id;
    return this.tasks.filter((task) => task.assigneeId === userId && task.status !== 'Done').length;
  }

  get highPriorityCount(): number {
    return this.tasks.filter((task) => task.labels.includes('high-priority') && task.status !== 'Done').length;
  }

  get completedTaskCount(): number {
    return this.tasks.filter((task) => task.status === 'Done').length;
  }

  get openTaskCount(): number {
    return this.tasks.length - this.completedTaskCount;
  }

  get unreadNotificationCount(): number {
    return this.notifications.filter((notification) => !notification.read).length;
  }

  get activeFilterCount(): number {
    return [this.filterStatus, this.filterLabel, this.filterAssignee, this.dueDateFilter, this.quickFilter]
      .filter((filter) => Boolean(filter)).length;
  }

  get recentActivity(): ActivityEntry[] {
    return [...this.activityLog]
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .slice(0, 6);
  }

  activityTaskTitle(entry: ActivityEntry): string {
    return this.tasks.find((task) => task.id === entry.taskId)?.title ?? 'Task removed';
  }

  get todayKey(): string {
    return this.dateKey(new Date());
  }

  tasksForStatus(status: TaskStatus): Task[] {
    return this.filteredTasks.filter((task) => task.status === status);
  }

  labelsFor(task: Task): TaskLabel[] {
    return task.labels
      .map((id) => this.labels.find((label) => label.id === id))
      .filter((label): label is TaskLabel => Boolean(label));
  }

  projectFor(task: Task): Project | undefined {
    return this.projects.find((project) => project.id === task.projectId);
  }

  projectTaskCount(project: Project): number {
    return this.tasks.filter((task) => task.projectId === project.id).length;
  }

  projectCompletion(project: Project): number {
    const projectTasks = this.tasks.filter((task) => task.projectId === project.id);
    if (!projectTasks.length) return 0;
    return Math.round((projectTasks.filter((task) => task.status === 'Done').length / projectTasks.length) * 100);
  }

  statusTaskCount(status: TaskStatus): number {
    return this.tasks.filter((task) => task.status === status).length;
  }

  labelTaskCount(label: TaskLabel): number {
    return this.tasks.filter((task) => task.labels.includes(label.id)).length;
  }

  completedSubtasks(task: Task): number {
    return task.subtasks.filter((subtask) => subtask.done).length;
  }

  isToday(date: Date): boolean {
    return this.dateKey(date) === this.todayKey;
  }

  goToToday(): void {
    const now = new Date();
    this.calendarMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    this.calendarFocusDate = now;
  }

  get selectedTask(): Task | undefined {
    return this.tasks.find((task) => task.id === this.selectedTaskId);
  }

  statusClass(status: TaskStatus): string {
    return status.toLowerCase().replace(' ', '-');
  }

  statusColor(status: TaskStatus): string {
    const colors: Record<TaskStatus, string> = {
      'To Do': '#3980f6',
      'In Progress': '#7057e8',
      Review: '#ff8b38',
      Done: '#32a852',
    };
    return colors[status];
  }

  dropTask(event: CdkDragDrop<Task[], Task[], Task>, status: TaskStatus): void {
    this.moveTask(event.item.data, status);
  }

  moveTask(task: Task, status: TaskStatus): void {
    if (!this.hasPermission('edit-tasks')) return;
    if (task.status === status || this.tasksSaving) return;
    const previousStatus = task.status;
    task.status = status;
    this.tasksService.updateTask(task.id, this.taskRequestFromTask(task)).pipe(
      timeout({ first: 15000 }),
    ).subscribe({
      next: (updatedTask) => {
        Object.assign(task, updatedTask);
        this.logActivity(task, `moved this task from ${previousStatus} to ${status}`);
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        task.status = previousStatus;
        this.tasksError = this.getApiErrorMessage(error, 'Could not update the task status.');
        this.changeDetector.markForCheck();
      },
    });
  }

  openTaskDetails(task: Task): void {
    if (!this.hasPermission('view-tasks')) return;
    this.selectedTaskId = task.id;
    this.detailsOpen = true;
    this.commentDraft = '';
  }

  openTaskEditor(task?: Task): void {
    if (task ? !this.hasPermission('edit-tasks') : !this.hasPermission('create-tasks')) return;
    this.editingTaskId = task?.id ?? null;
    this.taskDraft = task
      ? {
          title: task.title,
          description: task.description,
          status: task.status,
          labels: [...task.labels],
          projectId: task.projectId ?? '',
          color: task.color,
          dueDate: task.dueDate ?? '',
          assigneeId: task.assigneeId ?? '',
          subtasks: task.subtasks.map((subtask) => ({ ...subtask })),
        }
      : this.createTaskDraft();
    if (!task) this.taskDraft.assigneeId = this.authService.getAccess()?.id ?? '';
    this.taskFormOpen = true;
    this.detailsOpen = false;
  }

  saveTask(): void {
    if (this.editingTaskId
      ? !this.hasPermission('edit-tasks')
      : !this.hasPermission('create-tasks')) return;
    const title = this.taskDraft.title.trim();
    if (!title || this.tasksSaving) return;

    const request = this.taskValues(title);
    const editingId = this.editingTaskId;
    const previousAssigneeId = this.tasks.find((task) => task.id === editingId)?.assigneeId;
    const save = editingId
      ? this.tasksService.updateTask(editingId, request)
      : this.tasksService.createTask(request);

    this.taskError = null;
    this.tasksSaving = true;
    defer(() => save).pipe(
      timeout({ first: 15000 }),
      finalize(() => {
        this.tasksSaving = false;
        this.changeDetector.markForCheck();
      }),
    ).subscribe({
      next: (savedTask) => {
        const index = this.tasks.findIndex((task) => task.id === savedTask.id);
        if (index >= 0) this.tasks[index] = savedTask;
        else this.tasks = [savedTask, ...this.tasks];

        this.logActivity(savedTask, editingId ? 'updated this task' : 'created this task');
        if (
          savedTask.assigneeId === this.authService.getAccess()?.id &&
          previousAssigneeId !== savedTask.assigneeId
        ) {
          this.addNotification('Task assigned to you', `${savedTask.title} was assigned to you.`, savedTask.id);
        }
        this.taskFormOpen = false;
        this.editingTaskId = null;
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.taskError = this.getApiErrorMessage(error, 'Could not save this task.');
        this.changeDetector.markForCheck();
      },
    });
  }

  toggleDraftLabel(labelId: string): void {
    this.taskDraft.labels = this.taskDraft.labels.includes(labelId)
      ? this.taskDraft.labels.filter((id) => id !== labelId)
      : [...this.taskDraft.labels, labelId];
  }

  addDraftSubtask(): void {
    if (!this.hasPermission(this.editingTaskId ? 'edit-tasks' : 'create-tasks')) return;
    this.taskDraft.subtasks.push({ title: '', done: false });
  }

  removeDraftSubtask(index: number): void {
    if (!this.hasPermission(this.editingTaskId ? 'edit-tasks' : 'create-tasks')) return;
    const subtask = this.taskDraft.subtasks[index];
    if (!subtask) return;
    this.requestDeleteConfirmation(
      'Remove subtask?',
      subtask.title ? `Remove "${subtask.title}" from this task?` : 'Remove this subtask?',
      () => this.taskDraft.subtasks.splice(index, 1),
    );
  }

  addLabel(): void {
    if (!this.hasPermission('manage-settings')) return;
    const name = this.labelDraft.name.trim();
    if (!name || name.length > 80) {
      this.labelError = 'Enter a label name with at most 80 characters.';
      return;
    }

    const request: LabelWriteRequest = { name, color: this.labelDraft.color };
    const save = this.editingLabelId
      ? this.labelsService.updateLabel(this.editingLabelId, request)
      : this.labelsService.createLabel(request);

    this.labelError = null;
    this.labelSaving = true;
    save.subscribe({
      next: (savedLabel) => {
        const index = this.labels.findIndex((label) => label.id === savedLabel.id);
        if (index >= 0) {
          this.labels[index] = savedLabel;
        } else {
          this.labels = [...this.labels, savedLabel];
        }
        this.labelSaving = false;
        this.cancelLabelEditor();
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.labelSaving = false;
        this.labelError = this.getApiErrorMessage(error, 'Could not save this label.');
        this.changeDetector.markForCheck();
      },
    });
  }

  editLabel(label: TaskLabel): void {
    if (!this.hasPermission('manage-settings')) return;
    this.editingLabelId = label.id;
    this.labelDraft = { name: label.name, color: label.color };
    this.labelError = null;
    this.labelEditorOpen = true;
  }

  openLabelEditor(): void {
    if (!this.hasPermission('manage-settings')) return;
    this.editingLabelId = null;
    this.labelDraft = { name: '', color: '#7057e8' };
    this.labelError = null;
    this.labelEditorOpen = true;
  }

  deleteLabel(label: TaskLabel): void {
    if (!this.hasPermission('manage-settings')) return;
    this.requestDeleteConfirmation(
      'Delete label?',
      `Delete "${label.name}"? It will be removed from all tasks.`,
      () => this.performDeleteLabel(label),
    );
  }

  private performDeleteLabel(label: TaskLabel): void {
    this.labelError = null;
    this.deletingLabelId = label.id;
    this.labelsService.deleteLabel(label.id).subscribe({
      next: () => {
        this.labels = this.labels.filter((item) => item.id !== label.id);
        for (const task of this.tasks) {
          task.labels = task.labels.filter((id) => id !== label.id);
        }
        this.deletingLabelId = null;
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.deletingLabelId = null;
        this.labelError = this.getApiErrorMessage(error, 'Could not delete this label.');
        this.changeDetector.markForCheck();
      },
    });
  }

  cancelLabelEditor(): void {
    this.labelEditorOpen = false;
    this.editingLabelId = null;
    this.labelDraft = { name: '', color: '#7057e8' };
    this.labelError = null;
  }

  addProject(): void {
    if (!this.hasPermission('manage-settings')) return;
    const name = this.projectDraft.name.trim();
    if (!name || name.length > 120) {
      this.projectError = 'Enter a project name with at most 120 characters.';
      return;
    }

    const request: ProjectWriteRequest = { name, color: this.projectDraft.color };
    const save = this.editingProjectId
      ? this.projectsService.updateProject(this.editingProjectId, request)
      : this.projectsService.createProject(request);

    this.projectError = null;
    this.projectSaving = true;
    save.subscribe({
      next: (savedProject) => {
        const index = this.projects.findIndex((project) => project.id === savedProject.id);
        if (index >= 0) {
          this.projects[index] = savedProject;
        } else {
          this.projects = [...this.projects, savedProject];
        }
        this.projectSaving = false;
        this.cancelProjectEditor();
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.projectSaving = false;
        this.projectError = this.getApiErrorMessage(error, 'Could not save this project.');
        this.changeDetector.markForCheck();
      },
    });
  }

  editProject(project: Project): void {
    if (!this.hasPermission('manage-settings')) return;
    this.editingProjectId = project.id;
    this.projectDraft = { name: project.name, color: project.color };
    this.projectError = null;
    this.projectEditorOpen = true;
  }

  openProjectEditor(): void {
    if (!this.hasPermission('manage-settings')) return;
    this.editingProjectId = null;
    this.projectDraft = { name: '', color: '#7057e8' };
    this.projectError = null;
    this.projectEditorOpen = true;
  }

  deleteProject(project: Project): void {
    if (!this.hasPermission('manage-settings')) return;
    this.requestDeleteConfirmation(
      'Delete project?',
      `Delete "${project.name}"? Tasks in this project will become unassigned.`,
      () => this.performDeleteProject(project),
    );
  }

  private performDeleteProject(project: Project): void {
    this.projectError = null;
    this.deletingProjectId = project.id;
    this.projectsService.deleteProject(project.id).subscribe({
      next: () => {
        this.projects = this.projects.filter((item) => item.id !== project.id);
        for (const task of this.tasks) {
          if (task.projectId === project.id) task.projectId = '';
        }
        this.deletingProjectId = null;
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.deletingProjectId = null;
        this.projectError = this.getApiErrorMessage(error, 'Could not delete this project.');
        this.changeDetector.markForCheck();
      },
    });
  }

  cancelProjectEditor(): void {
    this.projectEditorOpen = false;
    this.editingProjectId = null;
    this.projectDraft = { name: '', color: '#7057e8' };
    this.projectError = null;
  }

  loadLabels(): void {
    if (!this.canReadSettingsResources) return;
    this.labels = [];
    this.labelsError = null;
    this.labelsLoading = true;
    defer(() => this.labelsService.getLabels()).pipe(
      timeout({ first: 15000 }),
      finalize(() => {
        this.labelsLoading = false;
        this.changeDetector.markForCheck();
      }),
    ).subscribe({
      next: (labels) => {
        this.labels = labels;
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.labelsError = this.getApiErrorMessage(error, 'Could not load labels.');
        this.changeDetector.markForCheck();
      },
    });
  }

  loadTasks(): void {
    if (!this.hasPermission('view-tasks')) return;
    this.tasks = [];
    this.tasksError = null;
    this.tasksLoading = true;
    defer(() => this.tasksService.getTasks()).pipe(
      timeout({ first: 15000 }),
      finalize(() => {
        this.tasksLoading = false;
        this.changeDetector.markForCheck();
      }),
    ).subscribe({
      next: (tasks) => {
        this.tasks = tasks;
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.tasksError = this.getApiErrorMessage(error, 'Could not load tasks.');
        this.changeDetector.markForCheck();
      },
    });
  }

  loadAssignees(): void {
    if (!this.hasPermission('view-tasks')) return;
    this.assigneesError = null;
    defer(() => this.tasksService.getAssignees()).pipe(
      timeout({ first: 15000 }),
    ).subscribe({
      next: (assignees) => {
        this.assignees = assignees;
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.assigneesError = this.getApiErrorMessage(error, 'Could not load task assignees.');
        this.changeDetector.markForCheck();
      },
    });
  }

  loadProjects(): void {
    if (!this.canReadSettingsResources) return;
    this.projects = [];
    this.projectsError = null;
    this.projectsLoading = true;
    defer(() => this.projectsService.getProjects()).pipe(
      timeout({ first: 15000 }),
      finalize(() => {
        this.projectsLoading = false;
        this.changeDetector.markForCheck();
      }),
    ).subscribe({
      next: (projects) => {
        this.projects = projects;
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.projectsError = this.getApiErrorMessage(error, 'Could not load projects.');
        this.changeDetector.markForCheck();
      },
    });
  }

  userProfileName(user: WorkspaceUser): string {
    return this.accessProfiles.find((profile) => profile.id === user.profileId)?.name ?? 'No profile';
  }

  usersInProfile(profile: AccessProfile): number {
    return this.users.filter((user) => user.profileId === profile.id).length;
  }

  get assignableProfiles(): AccessProfile[] {
    return this.accessProfiles;
  }

  get requiresUserPassword(): boolean {
    if (this.userDraft.status !== 'Active') return false;
    if (!this.editingUserId) return true;
    return this.users.find((user) => user.id === this.editingUserId)?.status === 'Invited';
  }

  openAccessManagement(): void {
    if (!this.hasPermission('manage-users')) return;
    if (this.page === 'access') {
      this.loadAccessManagementData();
      return;
    }
    this.navigateTo('access');
  }

  navigateTo(page: WorkspacePage): void {
    if (!this.canVisitPage(page)) {
      void this.router.navigateByUrl(this.authService.getHomeUrl());
      return;
    }
    const enteringAccess = page === 'access' && this.page !== 'access';
    this.page = page;
    if (enteringAccess) this.loadAccessManagementData();
    if (this.route.snapshot.paramMap.has('page')) {
      void this.router.navigateByUrl(`/home/${page}`);
    }
  }

  openSettingsTab(tab: 'general' | 'labels' | 'projects'): void {
    if (!this.canAccessSettings) return;
    this.selectSettingsTab(tab);
    this.navigateTo('settings');
  }

  selectSettingsTab(tab: 'general' | 'labels' | 'projects'): void {
    this.settingsTab = tab;
    if (tab === 'labels' && this.labelsError) this.loadLabels();
    if (tab === 'projects' && this.projectsError) this.loadProjects();
  }

  selectAccessTab(tab: 'users' | 'profiles'): void {
    this.accessTab = tab;
    if (tab === 'users' && this.usersError) this.loadUsers();
    if (tab === 'profiles' && this.accessProfilesError) this.loadProfiles();
  }

  openUserEditor(): void {
    if (!this.hasPermission('manage-users')) return;
    this.editingUserId = null;
    this.userDraft = this.createUserDraft();
    this.userPassword = '';
    this.userError = null;
    this.userEditorOpen = true;
  }

  loadUsers(): void {
    if (!this.hasPermission('manage-users')) return;
    this.users = [];
    this.usersError = null;
    this.usersLoading = true;
    defer(() => this.usersService.getUsers()).pipe(
      timeout({ first: 15000 }),
      finalize(() => {
        this.usersLoading = false;
        this.changeDetector.markForCheck();
      }),
    ).subscribe({
      next: (users) => {
        this.users = users;
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.usersError = this.getApiErrorMessage(error, 'Could not load workspace users.');
        this.changeDetector.markForCheck();
      },
    });
  }

  loadProfiles(): void {
    if (!this.hasPermission('manage-users')) return;
    this.accessProfiles = [];
    this.accessProfilesError = null;
    this.accessProfilesLoading = true;
    defer(() => this.accessProfilesService.getProfiles()).pipe(
      timeout({ first: 15000 }),
      finalize(() => {
        this.accessProfilesLoading = false;
        this.changeDetector.markForCheck();
      }),
    ).subscribe({
      next: (profiles) => {
        this.accessProfiles = profiles;
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.accessProfilesError = this.getApiErrorMessage(error, 'Could not load access profiles.');
        this.changeDetector.markForCheck();
      },
    });
  }

  private loadAccessManagementData(): void {
    if (!this.hasPermission('manage-users')) return;
    this.loadUsers();
    this.loadProfiles();
  }

  addUser(): void {
    if (!this.hasPermission('manage-users')) return;
    const name = this.userDraft.name.trim();
    const username = this.userDraft.username.trim();
    const password = this.userPassword.trim();
    const editedUser = this.users.find((user) => user.id === this.editingUserId);
    const requiresPassword = this.userDraft.status === 'Active' &&
      (!this.editingUserId || editedUser?.status === 'Invited');

    this.userError = null;
    if (!name || username.length < 3 || username.length > 64) {
      this.userError = 'Enter a name and a username between 3 and 64 characters.';
      return;
    }
    if ((requiresPassword && password.length < 12) || (password && password.length < 12)) {
      this.userError = 'Passwords must be at least 12 characters; active accounts require one.';
      return;
    }

    const request: UserWriteRequest = {
      name,
      username: username.toLowerCase(),
      profileId: this.userDraft.profileId || null,
      status: this.userDraft.status,
      ...(password ? { password } : {}),
    };
    const save = this.editingUserId
      ? this.usersService.updateUser(this.editingUserId, request)
      : this.usersService.createUser(request);

    this.userSaving = true;
    save.subscribe({
      next: (savedUser) => {
        const index = this.users.findIndex((user) => user.id === savedUser.id);
        if (index >= 0) {
          this.users[index] = savedUser;
        } else {
          this.users = [...this.users, savedUser];
        }
        this.userSaving = false;
        this.cancelUserEditor();
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.userSaving = false;
        this.userError = this.getApiErrorMessage(error, 'Could not save this user.');
        this.changeDetector.markForCheck();
      },
    });
  }

  editUser(user: WorkspaceUser): void {
    if (!this.hasPermission('manage-users')) return;
    this.editingUserId = user.id;
    this.userDraft = {
      name: user.name,
      username: user.username,
      profileId: user.profileId,
      status: user.status,
    };
    this.userPassword = '';
    this.userError = null;
    this.userEditorOpen = true;
  }

  deleteUser(user: WorkspaceUser): void {
    if (!this.hasPermission('manage-users')) return;
    this.requestDeleteConfirmation(
      'Delete user?',
      `Delete ${user.name} (@${user.username})? This action cannot be undone.`,
      () => this.performDeleteUser(user),
    );
  }

  private performDeleteUser(user: WorkspaceUser): void {
    this.usersError = null;
    this.deletingUserId = user.id;
    this.usersService.deleteUser(user.id).subscribe({
      next: () => {
        this.users = this.users.filter((item) => item.id !== user.id);
        this.deletingUserId = null;
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.deletingUserId = null;
        this.usersError = this.getApiErrorMessage(error, 'Could not delete this user.');
        this.changeDetector.markForCheck();
      },
    });
  }

  cancelUserEditor(): void {
    this.userEditorOpen = false;
    this.editingUserId = null;
    this.userDraft = this.createUserDraft();
    this.userPassword = '';
    this.userError = null;
  }

  addProfile(): void {
    if (!this.hasPermission('manage-users')) return;
    const name = this.profileDraft.name.trim();
    if (!name) {
      this.profileError = 'A profile name is required.';
      return;
    }

    const request: AccessProfileWriteRequest = {
      name,
      description: this.profileDraft.description.trim(),
      permissions: [...new Set(this.profileDraft.permissions)],
    };
    const save = this.editingProfileId
      ? this.accessProfilesService.updateProfile(this.editingProfileId, request)
      : this.accessProfilesService.createProfile(request);

    this.profileError = null;
    this.profileSaving = true;
    save.subscribe({
      next: (savedProfile) => {
        const index = this.accessProfiles.findIndex((profile) => profile.id === savedProfile.id);
        if (index >= 0) {
          this.accessProfiles[index] = savedProfile;
        } else {
          this.accessProfiles = [...this.accessProfiles, savedProfile];
        }
        this.profileSaving = false;
        this.cancelProfileEditor();
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.profileSaving = false;
        this.profileError = this.getApiErrorMessage(error, 'Could not save this access profile.');
        this.changeDetector.markForCheck();
      },
    });
  }

  editProfile(profile: AccessProfile): void {
    if (!this.hasPermission('manage-users')) return;
    this.editingProfileId = profile.id;
    this.profileDraft = {
      name: profile.name,
      description: profile.description,
      permissions: [...profile.permissions],
    };
    this.profileError = null;
    this.profileEditorOpen = true;
  }

  openProfileEditor(): void {
    if (!this.hasPermission('manage-users')) return;
    this.editingProfileId = null;
    this.profileDraft = this.createProfileDraft();
    this.profileError = null;
    this.profileEditorOpen = true;
  }

  toggleProfilePermission(permissionId: string): void {
    if (!this.hasPermission('manage-users')) return;
    this.profileDraft.permissions = this.profileDraft.permissions.includes(permissionId)
      ? this.profileDraft.permissions.filter((id) => id !== permissionId)
      : [...this.profileDraft.permissions, permissionId];
  }

  deleteProfile(profile: AccessProfile): void {
    if (!this.hasPermission('manage-users')) return;
    this.requestDeleteConfirmation(
      'Delete access profile?',
      `Delete "${profile.name}"? Users assigned to it will have no access profile.`,
      () => this.performDeleteProfile(profile),
    );
  }

  private performDeleteProfile(profile: AccessProfile): void {
    this.profileError = null;
    this.deletingProfileId = profile.id;
    this.accessProfilesService.deleteProfile(profile.id).subscribe({
      next: () => {
        this.accessProfiles = this.accessProfiles.filter((item) => item.id !== profile.id);
        for (const user of this.users) {
          if (user.profileId === profile.id) user.profileId = '';
        }
        this.deletingProfileId = null;
        this.loadUsers();
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.deletingProfileId = null;
        this.profileError = this.getApiErrorMessage(error, 'Could not delete this access profile.');
        this.changeDetector.markForCheck();
      },
    });
  }

  cancelProfileEditor(): void {
    this.profileEditorOpen = false;
    this.editingProfileId = null;
    this.profileDraft = this.createProfileDraft();
    this.profileError = null;
  }

  setQuickFilter(filter: string): void {
    this.selectQuickFilter(filter);
    this.navigateTo('filters');
  }

  selectQuickFilter(filter: string): void {
    this.quickFilter = this.quickFilter === filter ? '' : filter;
  }

  clearFilters(): void {
    this.searchText = '';
    this.filterStatus = '';
    this.filterLabel = '';
    this.filterAssignee = '';
    this.dueDateFilter = '';
    this.quickFilter = '';
  }

  changeMonth(amount: number): void {
    const nextMonth = new Date(this.calendarMonth.getFullYear(), this.calendarMonth.getMonth() + amount, 1);
    const day = Math.min(this.calendarFocusDate.getDate(), new Date(nextMonth.getFullYear(), nextMonth.getMonth() + 1, 0).getDate());
    this.calendarMonth = nextMonth;
    this.calendarFocusDate = new Date(nextMonth.getFullYear(), nextMonth.getMonth(), day);
  }

  changeCalendarPeriod(amount: number): void {
    if (this.calendarView === 'week') {
      this.calendarFocusDate = new Date(this.calendarFocusDate);
      this.calendarFocusDate.setDate(this.calendarFocusDate.getDate() + amount * 7);
      this.calendarMonth = new Date(this.calendarFocusDate.getFullYear(), this.calendarFocusDate.getMonth(), 1);
      return;
    }
    this.changeMonth(amount);
  }

  tasksOnDate(date: Date): Task[] {
    const key = this.dateKey(date);
    return this.filteredTasks.filter((task) => task.dueDate === key);
  }

  changeTaskStatus(task: Task, status: TaskStatus): void {
    this.moveTask(task, status);
  }

  toggleSubtask(task: Task, subtask: Subtask): void {
    if (!this.hasPermission('edit-tasks')) return;
    subtask.done = !subtask.done;
    this.logActivity(task, `${subtask.done ? 'completed' : 'reopened'} subtask: ${subtask.title}`);
  }

  markSubtasksDone(task: Task): void {
    if (!this.hasPermission('edit-tasks')) return;
    const changed = task.subtasks.some((subtask) => !subtask.done);
    task.subtasks.forEach((subtask) => (subtask.done = true));
    if (changed) this.logActivity(task, 'completed all subtasks');
  }

  deleteTask(task: Task): void {
    if (!this.hasPermission('delete-tasks')) return;
    this.requestDeleteConfirmation(
      'Delete task?',
      `Delete "${task.title}"? This action cannot be undone.`,
      () => this.performDeleteTask(task),
    );
  }

  private performDeleteTask(task: Task): void {
    this.tasksError = null;
    this.deletingTaskId = task.id;
    this.tasksService.deleteTask(task.id).pipe(
      timeout({ first: 15000 }),
      finalize(() => {
        this.deletingTaskId = null;
        this.changeDetector.markForCheck();
      }),
    ).subscribe({
      next: () => {
        this.tasks = this.tasks.filter((item) => item.id !== task.id);
        this.detailsOpen = false;
        this.taskFormOpen = false;
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        this.tasksError = this.getApiErrorMessage(error, 'Could not delete this task.');
        this.changeDetector.markForCheck();
      },
    });
  }

  confirmDelete(): void {
    const confirmation = this.deleteConfirmation;
    if (!confirmation) return;
    this.deleteConfirmation = null;
    confirmation.action();
  }

  cancelDeleteConfirmation(): void {
    this.deleteConfirmation = null;
  }

  private requestDeleteConfirmation(
    title: string,
    message: string,
    action: () => void,
  ): void {
    this.deleteConfirmation = { title, message, action };
  }

  commentsFor(task: Task): TaskComment[] {
    return this.comments
      .filter((comment) => comment.taskId === task.id)
      .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
  }

  activityFor(task: Task): ActivityEntry[] {
    return this.activityLog
      .filter((entry) => entry.taskId === task.id)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }

  addComment(task: Task): void {
    if (!this.hasPermission('edit-tasks')) return;
    const message = this.commentDraft.trim();
    if (!message) return;
    this.comments.push({
      id: `comment-${Date.now()}`,
      taskId: task.id,
      author: this.currentUserName,
      message,
      createdAt: new Date().toISOString(),
    });
    this.commentDraft = '';
    this.logActivity(task, 'added a comment');
    this.addNotification('New comment', `A comment was added to ${task.title}.`, task.id);
  }

  markNotificationRead(notification: NotificationItem): void {
    notification.read = true;
  }

  markAllNotificationsRead(): void {
    this.notifications.forEach((notification) => (notification.read = true));
  }

  openNotification(notification: NotificationItem): void {
    this.markNotificationRead(notification);
    const task = this.tasks.find((item) => item.id === notification.taskId);
    if (!task) return;
    this.navigateTo('board');
    this.mainView = 'board';
    this.openTaskDetails(task);
  }

  openActivity(entry: ActivityEntry): void {
    const task = this.tasks.find((item) => item.id === entry.taskId);
    if (!task) return;
    this.navigateTo('board');
    this.mainView = 'board';
    this.openTaskDetails(task);
  }

  logout(): void {
    this.authService.logout();
    void this.router.navigateByUrl('/login');
  }

  private createTaskDraft(): TaskDraft {
    return {
      title: '',
      description: '',
      status: 'To Do',
      labels: [],
      projectId: this.projects[0]?.id ?? '',
      color: '#7057e8',
      dueDate: this.todayKey,
      assigneeId: '',
      subtasks: [],
    };
  }

  private isWorkspacePage(value: string): value is WorkspacePage {
    return ['dashboard', 'board', 'filters', 'notifications', 'settings', 'access'].includes(value);
  }

  private canVisitPage(page: WorkspacePage): boolean {
    if (page === 'access') return this.hasPermission('manage-users');
    if (page === 'settings') return this.canAccessSettings;
    return this.hasPermission('view-tasks');
  }

  private createUserDraft(): Omit<WorkspaceUser, 'id'> {
    return {
      name: '',
      username: '',
      profileId: '',
      status: 'Active',
    };
  }

  private getApiErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof TimeoutError) {
      return 'The API did not respond within 15 seconds. Check that the backend is running.';
    }
    if (!(error instanceof HttpErrorResponse)) {
      return error instanceof Error && error.message ? error.message : fallback;
    }
    if (error.status === 0) return 'Cannot reach the API. Check that the backend is running.';
    if (error.status === 401) return 'Your session has expired. Sign in again.';
    if (error.status === 403) return 'You do not have permission to perform this action.';

    const body: unknown = error.error;
    if (typeof body === 'object' && body !== null) {
      if ('detail' in body && typeof body.detail === 'string') return body.detail;
      if ('errors' in body && typeof body.errors === 'object' && body.errors !== null) {
        for (const messages of Object.values(body.errors)) {
          if (Array.isArray(messages)) {
            const message = messages.find((item): item is string => typeof item === 'string');
            if (message) return message;
          }
        }
      }
      if ('title' in body && typeof body.title === 'string') return body.title;
    }
    return fallback;
  }

  private createProfileDraft(): Omit<AccessProfile, 'id'> {
    return {
      name: '',
      description: '',
      permissions: ['view-tasks'],
    };
  }

  private logActivity(task: Task, action: string): void {
    this.activityLog.unshift({
      id: `activity-${Date.now()}-${this.activityLog.length}`,
      taskId: task.id,
      action,
      actor: this.currentUserName,
      createdAt: new Date().toISOString(),
    });
  }

  private addNotification(title: string, message: string, taskId: string): void {
    this.notifications.unshift({
      id: `notification-${Date.now()}-${this.notifications.length}`,
      title,
      message,
      taskId,
      createdAt: new Date().toISOString(),
      read: false,
    });
  }

  private taskValues(title: string): TaskWriteRequest {
    return {
      title,
      description: this.taskDraft.description.trim(),
      status: this.taskDraft.status,
      labels: [...this.taskDraft.labels],
      projectId: this.taskDraft.projectId || null,
      color: this.taskDraft.color,
      dueDate: this.taskDraft.dueDate || null,
      assigneeId: this.taskDraft.assigneeId || null,
      subtasks: this.taskDraft.subtasks
        .map((subtask) => ({ title: subtask.title.trim(), done: subtask.done }))
        .filter((subtask) => subtask.title.length > 0),
    };
  }

  private taskRequestFromTask(task: Task): TaskWriteRequest {
    return {
      title: task.title,
      description: task.description,
      status: task.status,
      labels: [...task.labels],
      projectId: task.projectId,
      color: task.color,
      dueDate: task.dueDate,
      assigneeId: task.assigneeId,
      subtasks: task.subtasks.map(({ title, done }) => ({ title, done })),
    };
  }

  private matchesDueDate(task: Task): boolean {
    if (!this.dueDateFilter) return true;
    if (this.dueDateFilter === 'overdue')
      return task.status !== 'Done' && !!task.dueDate && task.dueDate < this.todayKey;
    if (!task.dueDate) return false;
    const taskDate = new Date(`${task.dueDate}T00:00:00`);
    const today = new Date();
    if (this.dueDateFilter === 'today') return task.dueDate === this.todayKey;
    const weekAhead = new Date(today);
    weekAhead.setDate(today.getDate() + 7);
    return taskDate >= new Date(`${this.todayKey}T00:00:00`) && taskDate <= weekAhead;
  }

  private dateKey(date: Date): string {
    const year = date.getFullYear();
    const month = `${date.getMonth() + 1}`.padStart(2, '0');
    const day = `${date.getDate()}`.padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
