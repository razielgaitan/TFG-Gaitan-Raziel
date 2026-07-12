import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Repuesto } from '../../models/repuesto.model';

@Component({
  selector: 'app-note-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './note-modal.component.html',
  styleUrl: './note-modal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NoteModalComponent {
  repuesto = input.required<Repuesto>();
  closed = output<void>();
}
