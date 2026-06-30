import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';

import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { AuthService } from '../services/auth.service';
import { UserService } from '../services/user.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatCheckboxModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit {
  loginForm: FormGroup;
  isLoading = false;
  errorMessage = '';
  showPassword = false;
  readonly currentYear = new Date().getFullYear();

  // Step 2: cargo selection
  showCargoSelector = false;
  cargoOptions: string[] = [];
  selectedCargo = '';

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
    if (this.authService.isLoggedIn() && this.userService.getCurrentUser()) {
      this.router.navigate(['/home']);
      return;
    }

    const savedUser = localStorage.getItem('rememberedUser');
    if (savedUser) {
      const user = JSON.parse(savedUser);
      this.loginForm.patchValue({ username: user.username, rememberMe: true });
    }
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    const { username, password, rememberMe } = this.loginForm.value;

    this.authService.login(username, password).subscribe({
      next: (response) => {
        if (response.success) {
          this.userService.setCurrentUser(response.user);
          if (response.token) this.authService.saveToken(response.token);
          if (rememberMe) {
            localStorage.setItem('rememberedUser', JSON.stringify({ username }));
          } else {
            localStorage.removeItem('rememberedUser');
          }

          if (response.workshop) {
            this.authService.setWorkshop(response.workshop);
            this.authService.setWorkshopType('workshop');
            this.router.navigate(['/home']);
          } else {
            const opts: string[] = [];
            if (response.cargo)  opts.push(response.cargo);
            if (response.cargo2) opts.push(response.cargo2);

            if (opts.length > 0) {
              this.cargoOptions  = opts;
              this.selectedCargo = opts[0];
              this.showCargoSelector = true;
            } else {
              this.authService.setWorkshop('');
              this.router.navigate(['/home']);
            }
          }
        } else {
          this.errorMessage = response.message || 'Credenciales incorrectas';
        }
        this.isLoading = false;
      },
      error: () => {
        this.errorMessage = 'Error de conexión con el servidor';
        this.isLoading = false;
      }
    });
  }

  confirmarCargo(): void {
    this.authService.setWorkshop(this.selectedCargo);
    this.authService.setWorkshopType('cargo');
    this.router.navigate(['/home']);
  }

  togglePasswordVisibility(): void { this.showPassword = !this.showPassword; }

  get username() { return this.loginForm.get('username'); }
  get password() { return this.loginForm.get('password'); }
}
