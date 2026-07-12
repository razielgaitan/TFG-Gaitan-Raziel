import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-unauthorized',
  standalone: true,
  imports: [MatIconModule],
  template: `
    <div class="flex flex-col items-center justify-center h-screen gap-4 p-10 text-center text-gray-500">
      <div class="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mb-2">
        <mat-icon class="scale-150 text-red-400">lock</mat-icon>
      </div>
      <h2 class="text-xl font-bold text-gray-700">Acceso restringido</h2>
      <p>No tienes permisos para acceder a esta sección.</p>
    </div>
  `,
})
export class UnauthorizedComponent {}
