import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogRef, MatDialogModule, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { SnackbarService } from '../../../../../core/services/snackbar.service';
import { TeamService } from '../../../services/team.service';
import { Employee } from '../../../models/team.model';
import { UserRole, ROLE_LABELS } from '../../../../../core/constants';

@Component({
  selector: 'app-create-employee-dialog',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule, MatProgressSpinnerModule],
  templateUrl: './create-employee-dialog.component.html',
  styleUrls: ['./create-employee-dialog.component.scss'],
})
export class CreateEmployeeDialogComponent implements OnInit {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<CreateEmployeeDialogComponent>);
  private teamService = inject(TeamService);
  private notify = inject(SnackbarService);
  public data = inject<Employee>(MAT_DIALOG_DATA, { optional: true });

  readonly roles = [
    { value: UserRole.OPERARIO, label: ROLE_LABELS[UserRole.OPERARIO] },
    { value: UserRole.ENCARGADO_AREA, label: ROLE_LABELS[UserRole.ENCARGADO_AREA] },
    { value: UserRole.JEFE_TALLER, label: ROLE_LABELS[UserRole.JEFE_TALLER] },
    { value: UserRole.ADMINISTRADOR, label: ROLE_LABELS[UserRole.ADMINISTRADOR] },
    { value: UserRole.DUENO, label: ROLE_LABELS[UserRole.DUENO] },
  ];

  isEditMode = signal(false);
  isSubmitting = signal(false);
  showPassword = signal(false);
  showRoleDropdown = signal(false);
  selectedRole = signal<string>('operario');

  form = this.fb.group({
    fullName: ['', [Validators.required, Validators.minLength(3)]],
    email: ['', [Validators.required, Validators.email]],
    username: ['', [Validators.required, Validators.minLength(3)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/)]],
    role: [UserRole.OPERARIO, Validators.required],
  });

  ngOnInit() {
    if (this.data) {
      this.isEditMode.set(true);
      this.selectedRole.set(this.data.rol);
      this.form.patchValue({ fullName: this.data.nombre_completo, email: this.data.correo, username: this.data.nombre_usuario ?? '', role: this.data.rol as UserRole });
      this.form.get('username')?.setValidators([Validators.required, Validators.minLength(3)]);
      this.form.get('username')?.updateValueAndValidity();
      this.form.get('password')?.clearValidators();
      this.form.get('password')?.updateValueAndValidity();
    }
  }

  selectRole(value: string) {
    this.selectedRole.set(value);
    this.form.patchValue({ role: value as UserRole });
    this.showRoleDropdown.set(false);
  }

  roleLabelFor(value: string): string {
    return this.roles.find(r => r.value === value)?.label ?? value;
  }

  toggleRoleDropdown() { this.showRoleDropdown.update(v => !v); }
  togglePassword() { this.showPassword.update(v => !v); }

  closeRoleDropdownDelayed() { setTimeout(() => this.showRoleDropdown.set(false), 150); }

  onSubmit() {
    if (this.form.invalid) return;
    this.isSubmitting.set(true);

    const val = this.form.getRawValue();

    if (this.isEditMode() && this.data) {
      const payload: Record<string, unknown> = {
        nombreCompleto: val.fullName,
        correo: val.email,
        rol: val.role,
        nombreUsuario: val.username,
      };

      this.teamService.updateEmployee(this.data.id, payload as never).subscribe({
        next: () => {
          this.notify.success('Empleado actualizado');
          this.dialogRef.close(true);
        },
        error: (err) => {
          const msg = err.error?.message || 'Error al actualizar el empleado.';
          this.notify.error(Array.isArray(msg) ? msg.join(' ') : msg);
          this.isSubmitting.set(false);
        },
      });
    } else {
      this.teamService.createEmployee({ nombreCompleto: val.fullName!, correo: val.email!, nombreUsuario: val.username!, contrasena: val.password!, rol: val.role! }).subscribe({
        next: () => {
          this.notify.success('Empleado creado');
          this.dialogRef.close(true);
        },
        error: (err) => {
          const msg = err.error?.message || 'Error al crear el empleado.';
          this.notify.error(Array.isArray(msg) ? msg.join(' ') : msg);
          this.isSubmitting.set(false);
        },
      });
    }
  }

  close() { this.dialogRef.close(); }
}
