import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-image-preview-dialog',
  standalone: true,
  imports: [MatDialogModule, MatIconModule, MatButtonModule],
  template: `
    <div class="relative bg-black/95 rounded-lg overflow-hidden flex items-center justify-center shadow-2xl" 
         style="max-height: 90vh; max-width: 90vw;">
      
      <button mat-icon-button 
              (click)="dialogRef.close()" 
              class="absolute top-2 right-2 text-white bg-black/40 hover:bg-black/80 z-10 transition-colors backdrop-blur-sm">
        <mat-icon>close</mat-icon>
      </button>
      
      <img [src]="data.url" 
           class="max-w-full max-h-[90vh] object-contain animate-fadeIn" 
           alt="Evidencia ampliada">
    </div>
  `,
  styles: [`
    .animate-fadeIn { animation: fadeIn 0.3s ease-in-out; }
    @keyframes fadeIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
  `]
})
export class ImagePreviewDialogComponent {
  constructor(
    public dialogRef: MatDialogRef<ImagePreviewDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { url: string }
  ) {}
}