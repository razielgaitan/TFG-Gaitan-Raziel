import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({ providedIn: 'root' })
export class SnackbarService {
  private snackBar = inject(MatSnackBar);

  success(message: string, duration = 3000): void {
    this.snackBar.open(message, 'Cerrar', { duration, panelClass: ['success-snackbar'] });
  }

  error(message: string, duration = 4000): void {
    this.snackBar.open(message, 'Cerrar', { duration, panelClass: ['error-snackbar'] });
  }

  info(message: string, duration = 3000): void {
    this.snackBar.open(message, 'Cerrar', { duration });
  }
}
