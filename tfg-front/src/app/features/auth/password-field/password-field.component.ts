import { Component, ChangeDetectionStrategy, input, signal } from '@angular/core';
import { ReactiveFormsModule, FormControl } from '@angular/forms';

@Component({
  selector: 'app-password-field',
  standalone: true,
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './password-field.component.html',
  styleUrl: './password-field.component.scss',
})
export class PasswordFieldComponent {
  control = input.required<FormControl<any>>();
  label = input('Contraseña');
  placeholder = input('Contraseña');

  hide = signal(true);
}
