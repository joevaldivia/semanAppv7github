import { Component } from '@angular/core';
import { CommonModule } from '@angular/common'; 
import { UserService } from '../services/user.service';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms'; // <-- Importante

@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './change-password.component.html',
  styleUrl: './change-password.component.css'
})
export class ChangePasswordComponent {

  oldPassword = '';
  newPassword = '';
  confirmPassword = '';
  successMessage = '';
  errorMessage = '';

  constructor(private userService: UserService, private router: Router) {}

  onSubmit(): void {
    this.successMessage = '';
    this.errorMessage = '';
    this.userService.changePassword(this.oldPassword, this.newPassword).subscribe({
      next: (response) => {
        this.successMessage = 'Contraseña actualizada correctamente.';
        setTimeout(() => this.router.navigate(['/personal']), 2000);
      },
      error: (err) => {
        console.error(err);
        this.errorMessage = err.error?.message || 'Error al cambiar la contraseña. Verifique la contraseña actual.';
      }
    });
  }

}
