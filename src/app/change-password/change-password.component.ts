import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';

import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';

import { UserService } from '../services/user.service';

@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    MatCardModule, MatFormFieldModule, MatInputModule,
    MatButtonModule, MatIconModule, MatProgressSpinnerModule,
    MatDividerModule, MatTooltipModule,
  ],
  templateUrl: './change-password.component.html',
  styleUrl: './change-password.component.css'
})
export class ChangePasswordComponent {

  oldPassword     = '';
  newPassword     = '';
  confirmPassword = '';
  successMessage  = '';
  errorMessage    = '';
  saving          = false;

  showOld     = false;
  showNew     = false;
  showConfirm = false;

  constructor(
    private userService: UserService,
    private router: Router
  ) {}

  get passwordsMatch(): boolean {
    return !this.confirmPassword || this.newPassword === this.confirmPassword;
  }

  get passwordStrength(): 'weak' | 'medium' | 'strong' {
    const p = this.newPassword;
    if (!p || p.length < 6) return 'weak';
    const hasNum = /\d/.test(p);
    const hasSpe = /[^a-zA-Z0-9]/.test(p);
    if (p.length >= 10 && hasNum && hasSpe) return 'strong';
    if (p.length >= 6 && (hasNum || hasSpe)) return 'medium';
    return 'weak';
  }

  get strengthLabel(): string {
    return { weak: 'Débil', medium: 'Media', strong: 'Fuerte' }[this.passwordStrength];
  }

  get formValid(): boolean {
    return !!(this.oldPassword && this.newPassword && this.confirmPassword &&
              this.newPassword.length >= 6 && this.passwordsMatch);
  }

  onSubmit(): void {
    if (!this.passwordsMatch) {
      this.errorMessage = 'Las contraseñas nuevas no coinciden.';
      return;
    }
    if (this.newPassword.length < 6) {
      this.errorMessage = 'La nueva contraseña debe tener al menos 6 caracteres.';
      return;
    }

    this.successMessage = '';
    this.errorMessage   = '';
    this.saving         = true;

    this.userService.changePassword(this.oldPassword, this.newPassword).subscribe({
      next: () => {
        this.saving = false;
        this.successMessage = '¡Contraseña actualizada correctamente!';
        setTimeout(() => this.router.navigate(['/home']), 2500);
      },
      error: (err) => {
        this.saving = false;
        this.errorMessage = err.error?.message
          || 'Error al cambiar la contraseña. Verifique la contraseña actual.';
      }
    });
  }
}
