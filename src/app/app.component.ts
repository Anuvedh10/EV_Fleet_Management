import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  private auth = inject(AuthService);
  mode: 'login' | 'register' = 'login';
  showPassword = false;
  loading = false;
  message = '';

  form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    rememberMe: [false]
  });

  setMode(mode: 'login' | 'register') {
    this.mode = mode;
    this.message = '';
  }

  forgot() {
    this.message = 'Password reset is not available yet.';
  }

  invalid(name: 'email' | 'password') {
    const c = this.form.controls[name];
    return c.touched && c.invalid;
  }

  submit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading = true;
    this.message = '';
    this.auth.submit(this.mode, this.form.getRawValue()).subscribe({
      next: res => { this.loading = false; this.message = `Signed in as ${res.email} (${res.role})`; },
      error: (e: HttpErrorResponse) => {
        this.loading = false;
        this.message = e.status === 401 ? 'Incorrect email or password.'
          : e.status === 409 ? 'That email is already registered.'
          : 'Something went wrong. Please try again.';
      }
    });
  }
}
