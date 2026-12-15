import { CommonModule } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  it('clears the submitting state and shows an error when credentials are rejected', async () => {
    await TestBed.configureTestingModule({
      imports: [CommonModule, FormsModule, RouterModule.forRoot([])],
      declarations: [LoginComponent],
      providers: [
        {
          provide: AuthService,
          useValue: {
            login: () => throwError(() => new Error('Unauthorized')),
            isAuthenticated: () => false,
            getHomeUrl: () => '/home/board',
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(LoginComponent);
    const component = fixture.componentInstance;
    component.username = 'wrong-user';
    component.password = 'wrong-password';

    component.login();

    expect(component.isSubmitting).toBe(false);
    expect(component.errorMessage).toBe(
      'Unable to sign in. Check your username and password, then try again.',
    );
  });

  it('redirects an existing session to its accessible home page', async () => {
    const navigationCalls: string[] = [];
    await TestBed.configureTestingModule({
      imports: [CommonModule, FormsModule, RouterModule.forRoot([])],
      declarations: [LoginComponent],
      providers: [
        {
          provide: AuthService,
          useValue: {
            isAuthenticated: () => true,
            getHomeUrl: () => '/home/access',
          },
        },
        { provide: Router, useValue: { navigateByUrl: (url: string) => navigationCalls.push(url) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(LoginComponent);
    fixture.componentInstance.ngOnInit();

    expect(navigationCalls).toEqual(['/home/access']);
  });
});
