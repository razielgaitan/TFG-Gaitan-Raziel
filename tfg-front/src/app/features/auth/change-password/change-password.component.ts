import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../../core/services/auth.service';
import { passwordsMatch } from '../validators';
import { AuthCardComponent } from '../auth-card/auth-card.component';
import { PasswordFieldComponent } from '../password-field/password-field.component';

@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterModule,
    MatProgressSpinnerModule,
    AuthCardComponent,
    PasswordFieldComponent,
  ],
  templateUrl: './change-password.component.html',
})
export class ChangePasswordComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);

  isLoading = signal(false);
  errorMessage = signal('');
  success = signal(false);

  form = this.fb.nonNullable.group(
    {
      currentPassword: ['', Validators.required],
      password: ['', [Validators.required, Validators.minLength(8), Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/)]],
      confirmPassword: ['', Validators.required],
    },
    { validators: passwordsMatch }
  );

  get pw() { return this.form.controls.password.value; }
  get pwDirty() { return this.form.controls.password.dirty; }
  get pwShort() { return this.pw.length < 8; }
  get pwNoUpper() { return !/[A-Z]/.test(this.pw); }
  get pwNoLower() { return !/[a-z]/.test(this.pw); }
  get pwNoNumber() { return !/\d/.test(this.pw); }
  get confirmDirty() { return this.form.controls.confirmPassword.dirty; }
  get passwordsMismatch() { return this.form.hasError('mismatch'); }

  onSubmit() {
    if (this.form.invalid || this.isLoading()) return;
    this.isLoading.set(true);
    this.errorMessage.set('');

    const { currentPassword, password } = this.form.getRawValue();

    this.authService.changePassword(currentPassword, password).subscribe({
      next: () => {
        this.success.set(true);
        this.isLoading.set(false);
        const destination = this.authService.getDefaultDestination();
        setTimeout(() => this.router.navigate([destination]), 2500);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(
          err.error?.message ?? 'Ocurrió un error al guardar la contraseña. Intentá nuevamente.'
        );
      },
    });
  }
}
