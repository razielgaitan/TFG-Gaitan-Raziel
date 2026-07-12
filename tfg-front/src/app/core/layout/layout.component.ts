import { Component, computed, inject, PLATFORM_ID, signal } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { RouterModule, RouterOutlet } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { UserRole } from '../enums/user-role.enum';
import { NavGroup, NAV_GROUPS, STORAGE_KEYS } from '../constants';

import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    RouterOutlet,
    MatSidenavModule,
    MatToolbarModule,
    MatIconModule,
    MatButtonModule,
  ],
  templateUrl: './layout.component.html',
  styleUrls: ['./layout.component.scss'],
})
export class LayoutComponent {
  private authService = inject(AuthService);
  private platformId = inject(PLATFORM_ID);

  userFullName = '';
  readonly UserRole = UserRole;
  userRole = signal<string | null>(null);

  readonly navItems = computed<NavGroup[]>(() => {
    const role = this.userRole();
    return role ? (NAV_GROUPS[role] ?? []) : [];
  });

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      const user = localStorage.getItem(STORAGE_KEYS.USER);
      if (user) {
        try { this.userFullName = JSON.parse(user).nombre_completo ?? ''; } catch {}
      }
      this.userRole.set(this.authService.getRole());
    }
  }

  logout() {
    this.authService.logout();
  }
}
