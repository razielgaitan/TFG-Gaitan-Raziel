import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Repuesto } from '../../models/repuesto.model';

@Component({
  selector: 'app-delete-repuesto-modal',
  standalone: true,
  imports: [CommonModule, MatProgressSpinnerModule],
  templateUrl: './delete-repuesto-modal.component.html',
  styleUrl: './delete-repuesto-modal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeleteRepuestoModalComponent {
  repuesto = input.required<Repuesto>();
  isDeleting = input.required<boolean>();
  deleteError = input<string | null>(null);

  cancel = output<void>();
  confirm = output<void>();
}
