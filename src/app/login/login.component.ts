import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { UserService } from '../services/user.service';
import { ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule
  ],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit {
  loginForm: FormGroup;
  isLoading = false;
  errorMessage = '';
  showPassword = false;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private userService: UserService,
    private router: Router
  ) {
    this.loginForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(3)]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      rememberMe: [false]
    });
  }

  ngOnInit(): void {
    // Verificar si hay credenciales guardadas
    const savedUser = localStorage.getItem('rememberedUser');
    if (savedUser) {
      const user = JSON.parse(savedUser);
      this.loginForm.patchValue({
        username: user.username,
        rememberMe: true
      });
    }
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.markFormGroupTouched(this.loginForm);
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    const { username, password, rememberMe } = this.loginForm.value;

    this.authService.login(username, password).subscribe({
      next: (response) => {
        if (response.success) {
          // Guardar usuario en el servicio
          this.userService.setCurrentUser(response.user);
          
          // Guardar token si existe
          if (response.token) {
            this.authService.saveToken(response.token);
          }
          
          // Guardar credenciales si "Recuérdame" está activado
          if (rememberMe) {
            localStorage.setItem('rememberedUser', JSON.stringify({ username }));
          } else {
            localStorage.removeItem('rememberedUser');
          }
          
          // Redirigir al dashboard
          this.router.navigate(['/home']);
        } else {
          this.errorMessage = response.message || 'Credenciales incorrectas';
        }
        this.isLoading = false;
      },
      error: (error) => {
        this.errorMessage = 'Error de conexión con el servidor';
        this.isLoading = false;
        console.error('Login error:', error);
      }
    });
  }

  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.values(formGroup.controls).forEach(control => {
      control.markAsTouched();
      if (control instanceof FormGroup) {
        this.markFormGroupTouched(control);
      }
    });
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  get username() { return this.loginForm.get('username'); }
  get password() { return this.loginForm.get('password'); }
}