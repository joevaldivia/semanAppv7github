import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { PersonalService } from '../personal.service';
import { Personal } from '../personal';

import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-edit-personal',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    MatCardModule, MatFormFieldModule, MatInputModule,
    MatButtonModule, MatIconModule, MatSelectModule,
    MatDividerModule, MatProgressSpinnerModule,
  ],
  templateUrl: './edit-personal.component.html',
  styleUrl: './edit-personal.component.css'
})
export class EditPersonalComponent {
  id!: number;
  personal: Personal = new Personal();
   submitted = false;
  loading = false;
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private personalService: PersonalService
  ) { }

  ngOnInit(): void {
    this.id = this.route.snapshot.params['id'];
    this.loadPersonal(this.id);
  }

 loadPersonal(id: number): void {
  this.loading = true;
  this.personalService.getPersonalById(id).subscribe({
    next: (data) => {
      this.personal = data;
      this.loading = false;
    },
    error: (error) => {
      console.error('Error al cargar:', error);
      this.loading = false;
    }
  });
}
  onSubmit(): void {
    this.personalService.updatePersonal(this.id, this.personal)
      .subscribe({
        next: () => {
          this.router.navigate(['/personal']);
        },
        error: (error) => {
          console.error('Error al actualizar:', error);
        }
      });
  }

}
function next(value: Object): void {
  throw new Error('Function not implemented.');
}

