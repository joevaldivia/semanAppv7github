import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';

import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { Personal } from '../personal';
import { PersonalService } from '../personal.service';
import { GerenciaSemansac } from '../../models/gerencia-semansac';
import { GerenciaSemansacService } from '../../services/gerencia-semansac.service';
import { SeccionGerencia } from '../../models/seccion-gerencia';
import { SeccionGerenciaService } from '../../services/seccion-gerencia.service';

@Component({
  selector: 'app-create-personal',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    MatCardModule, MatFormFieldModule, MatInputModule,
    MatButtonModule, MatIconModule, MatSelectModule,
    MatDividerModule, MatProgressSpinnerModule,
  ],
  templateUrl: './create-personal.component.html',
  styleUrl: './create-personal.component.css'
})
export class CreatePersonalComponent implements OnInit {
  personal: Personal = Object.assign(new Personal(), {
    fecha_nacimiento: '1950-01-01',
    fecha_ingreso:    '2000-01-01'
  });
  gerencias:       GerenciaSemansac[] = [];
  workshopOptions: string[]           = [];
  secciones:       SeccionGerencia[]  = [];
  saving          = false;

  readonly cargoEasaOpciones = [
    'Safety Manager',
    'Safety Supervisor',
    'Psychologist',
    'SMS Analyst',
    'Occupational Doctor',
  ];
  errorMessage    = '';
  prefillBanner   = '';

  constructor(
    private personalService: PersonalService,
    private gerenciaService: GerenciaSemansacService,
    private seccionService: SeccionGerenciaService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParamMap;
    const gerenciaParam = qp.get('gerencia');
    const workshopParam = qp.get('workshop');

    // Pre-llenar workshop directamente (no depende de carga asíncrona)
    if (workshopParam) {
      this.personal.workshop = workshopParam;
    }

    // Cargar gerencias y luego pre-llenar si viene del filtro
    this.gerenciaService.getAll().subscribe({
      next: gerencias => {
        this.gerencias = gerencias.filter(g => g.activo !== false);

        if (gerenciaParam) {
          this.personal.gerencia = gerenciaParam;
          this.onGerenciaChange(); // carga secciones para la gerencia pre-llenada
        }

        if (gerenciaParam || workshopParam) {
          const partes: string[] = [];
          if (gerenciaParam) partes.push(`Gerencia: ${gerenciaParam}`);
          if (workshopParam) partes.push(`Workshop: ${workshopParam}`);
          this.prefillBanner = 'Campos pre-llenados desde el filtro activo — ' + partes.join(' · ');
        }
      },
      error: err => {
        this.errorMessage = 'No se pudo cargar la lista de gerencias.';
        console.error(err);
      }
    });

    // Cargar workshops únicos desde secciones_gerencia
    this.seccionService.getAll().subscribe({
      next: (secciones: SeccionGerencia[]) => {
        this.workshopOptions = [
          ...new Set(
            secciones
              .map(s => s.workshop)
              .filter((w): w is string => !!w && w.trim() !== '')
          )
        ].sort();
      },
      error: (err: any) => console.error('Error workshops:', err)
    });
  }

  get workshopEnabled(): boolean {
    return (this.personal.gerencia || '').toLowerCase().includes('componentes');
  }

  onGerenciaChange(): void {
    this.personal.cargo  = '';
    this.secciones = [];
    // Limpiar workshop si la gerencia seleccionada no es Componentes
    if (!this.workshopEnabled) {
      this.personal.workshop = '';
    }
    const gerencia = this.gerencias.find(g => g.nombreGerencia === this.personal.gerencia);
    if (gerencia?.id) {
      this.seccionService.getByGerenciaId(gerencia.id).subscribe({
        next: secciones => {
          this.secciones = secciones.filter(s => s.activo !== false);
        },
        error: err => console.error('Error secciones:', err)
      });
    }
  }

  onSubmit(): void {
    if (!this.personal.nombre?.trim() || !this.personal.apellido?.trim()) {
      this.errorMessage = 'Nombre y Apellido son obligatorios.'; return;
    }
    if (!this.personal.dni?.trim()) {
      this.errorMessage = 'El DNI es obligatorio.'; return;
    }
    this.saving = true;
    this.errorMessage = '';
    this.personalService.createPersonal(this.personal).subscribe({
      next: () => {
        this.saving = false;
        this.router.navigate(['/personal']);
      },
      error: (err) => {
        this.errorMessage = 'Error al guardar: ' + (err?.error?.message || err?.message || 'revise el backend');
        this.saving = false;
      }
    });
  }
}
