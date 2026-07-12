import { Component, inject, signal, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../../core/services/auth.service';
import { passwordsMatch } from '../validators';
import { AuthCardComponent } from '../auth-card/auth-card.component';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterModule,
    MatProgressSpinnerModule,
    AuthCardComponent,
  ],
  templateUrl: './reset-password.component.html',
})
export class ResetPasswordComponent implements OnInit {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  token = signal<string | null>(null);
  isLoading = signal(false);
  success = signal(false);
  errorMessage = signal('');
  hidePassword = signal(true);
  hideConfirm = signal(true);

  form = this.fb.nonNullable.group(
    {
      password: ['', [Validators.required, Validators.minLength(8), Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/)]],
      confirmPassword: ['', Validators.required],
    },
    { validators: passwordsMatch }
  );

  ngOnInit() {
    const t = this.route.snapshot.queryParamMap.get('token');
    if (!t) {
      this.errorMessage.set('El link no es válido. Solicitá uno nuevo.');
    } else {
      this.token.set(t);
    }
  }

  onSubmit() {
    if (this.form.invalid || !this.token() || this.isLoading()) return;
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.authService.resetPassword(this.token()!, this.form.getRawValue().password).subscribe({
      next: () => {
        this.success.set(true);
        this.isLoading.set(false);
        setTimeout(() => this.router.navigate(['/login']), 3000);
      },
      error: (err) => {
        this.isLoading.set(false);
        if (err.status === 400) {
          this.errorMessage.set('El link expiró o no es válido. Solicitá uno nuevo.');
        } else {
          this.errorMessage.set('Ocurrió un error inesperado. Intenta nuevamente.');
        }
      },
    });
  }
}
