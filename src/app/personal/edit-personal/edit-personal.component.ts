import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';

import { PersonalService } from '../personal.service';
import { Personal } from '../personal';
import { GerenciaSemansac } from '../../models/gerencia-semansac';
import { GerenciaSemansacService } from '../../services/gerencia-semansac.service';
import { SeccionGerencia } from '../../models/seccion-gerencia';
import { SeccionGerenciaService } from '../../services/seccion-gerencia.service';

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
export class EditPersonalComponent implements OnInit {
  id!: number;
  personal: Personal = new Personal();
  gerencias: GerenciaSemansac[] = [];
  secciones: SeccionGerencia[] = [];
  submitted = false;

  readonly cargoEasaOpciones = [
    'Safety Manager',
    'Safety Supervisor',
    'Psychologist',
    'SMS Analyst',
    'Occupational Doctor',
  ];
  loading = false;
  errorMessage = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private personalService: PersonalService,
    private gerenciaService: GerenciaSemansacService,
    private seccionService: SeccionGerenciaService
  ) {}

  ngOnInit(): void {
    this.id = this.route.snapshot.params['id'];
    this.loading = true;

    forkJoin({
      personal:  this.personalService.getPersonalById(this.id),
      gerencias: this.gerenciaService.getAll()
    }).subscribe({
      next: ({ personal, gerencias }) => {
        this.personal  = personal;
        this.gerencias = gerencias.filter(g => g.activo !== false);

        const g = personal.gerencia
          ? this.gerencias.find(x => x.nombreGerencia === personal.gerencia)
          : null;

        if (g?.id) {
          // Cargar secciones antes de mostrar el formulario para que
          // mat-select pueda hacer el match de cargo/cargo2 correctamente
          this.seccionService.getByGerenciaId(g.id).subscribe({
            next: secciones => {
              this.secciones = secciones.filter(s => s.activo !== false);
              this.loading = false;
            },
            error: err => {
              console.error('Error secciones:', err);
              this.loading = false;
            }
          });
        } else {
          this.loading = false;
        }
      },
      error: (err) => {
        console.error('Error al cargar:', err);
        this.loading = false;
      }
    });
  }

  cargarSecciones(gerenciaId: number): void {
    this.seccionService.getByGerenciaId(gerenciaId).subscribe({
      next: secciones => {
        this.secciones = secciones.filter(s => s.activo !== false);
      },
      error: err => console.error('Error secciones:', err)
    });
  }

  onGerenciaChange(): void {
    this.personal.cargo  = '';
    this.personal.cargo2 = '';
    this.secciones = [];
    const g = this.gerencias.find(x => x.nombreGerencia === this.personal.gerencia);
    if (g?.id) { this.cargarSecciones(g.id); }
  }

  onSubmit(): void {
    this.errorMessage = '';
    this.personalService.updatePersonal(this.id, this.personal).subscribe({
      next: () => {
        this.router.navigate(['/personal']);
      },
      error: (err) => {
        this.errorMessage = 'Error al actualizar: ' + (err?.error?.message || err?.message || 'revise el backend');
        console.error(err);
      }
    });
  }
}
