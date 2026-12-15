import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { defer, finalize, TimeoutError, timeout } from 'rxjs';
import { AuthService } from '../auth/auth.service';

@Component({
  selector: 'app-login',
  standalone: false,
  styleUrl: './login.component.scss',
  templateUrl: './login.component.html',
})
export class LoginComponent implements OnInit {
  username = '';
  password = '';
  errorMessage = '';
  isSubmitting = false;

  constructor(
    private readonly authService: AuthService,
    private readonly router: Router,
    private readonly changeDetector: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      void this.router.navigateByUrl(this.authService.getHomeUrl());
    }
  }

  login(): void {
    if (this.isSubmitting) return;
    this.errorMessage = '';
    this.isSubmitting = true;

    defer(() => this.authService.login(this.username, this.password)).pipe(
      timeout({ first: 15000 }),
      finalize(() => {
        this.isSubmitting = false;
        this.changeDetector.markForCheck();
      }),
    ).subscribe({
      next: () => {
        void this.router.navigateByUrl('/home/board');
      },
      error: (error: unknown) => {
        this.errorMessage = error instanceof TimeoutError
          ? 'The sign-in request timed out. Check that the API is running and try again.'
          : 'Unable to sign in. Check your username and password, then try again.';
        this.changeDetector.markForCheck();
      },
    });
  }
}
