import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { HorasHombre } from '../../models/horashombre';
import { HorashombreService } from '../../services/horashombre.service';

import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-edit-horas-hombre',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    MatCardModule, MatFormFieldModule, MatInputModule,
    MatButtonModule, MatIconModule, MatSelectModule,
    MatDividerModule, MatProgressSpinnerModule,
  ],
  templateUrl: './edit-horas-hombre.component.html',
  styleUrl: './edit-horas-hombre.component.css'
})
export class EditHorasHombreComponent {
  id!: number;
  horashombres: HorasHombre = new HorasHombre();
  submitted = false;
  loading = false;
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private horashombreService: HorashombreService
  ) { }

  ngOnInit(): void {
    this.id = this.route.snapshot.params['id'];
    this.loadHorasHombre(this.id);
  }

  loadHorasHombre(id: number): void {
  this.loading = true;
  this.horashombreService.getHorasHombreById(id).subscribe({
    next: (data) => {
      this.horashombres = data;
      this.loading = false;
    },
    error: (error) => {
      console.error('Error al cargar:', error);
      this.loading = false;
    }
  });
}
  onSubmit(): void {
    this.horashombreService.updateHorasHombre(this.id, this.horashombres)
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


