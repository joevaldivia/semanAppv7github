import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';

import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatDividerModule } from '@angular/material/divider';
import { MatExpansionModule } from '@angular/material/expansion';

import { GerenciaSemansac } from '../../models/gerencia-semansac';
import { SeccionGerencia } from '../../models/seccion-gerencia';
import { GerenciaSemansacService } from '../../services/gerencia-semansac.service';
import { SeccionGerenciaService } from '../../services/seccion-gerencia.service';

@Component({
  selector: 'app-organizacion-list',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatTableModule, MatButtonModule, MatIconModule, MatCardModule,
    MatTooltipModule, MatProgressSpinnerModule, MatFormFieldModule,
    MatSelectModule, MatInputModule, MatDividerModule, MatExpansionModule,
  ],
  templateUrl: './organizacion-list.component.html',
  styleUrl: './organizacion-list.component.css'
})
export class OrganizacionListComponent implements OnInit {

  gerencias: GerenciaSemansac[] = [];
  private seccionesRaw: SeccionGerencia[] = [];
  seccionesMap = new Map<number, SeccionGerencia[]>();

  loading = false;
  saving = false;
  errorMessage = '';

  // ── Gerencia form ─────────────────────────────────────────
  showGerenciaForm = false;
  gerenciaForm: GerenciaSemansac = new GerenciaSemansac();
  editingGerenciaId: number | null = null;

  // ── Sección form ──────────────────────────────────────────
  showSeccionFormForGerencia: number | null = null;
  seccionForm: SeccionGerencia = new SeccionGerencia();
  editingSeccionId: number | null = null;

  readonly seccionColumns = [
    'codigo', 'nombre', 'responsable', 'workshop', 'capacidad', 'estado', 'acciones'
  ];

  constructor(
    private gerenciaService: GerenciaSemansacService,
    private seccionService: SeccionGerenciaService
  ) {}

  ngOnInit(): void {
    this.loadAll();
  }

  private loadAll(): void {
    this.loading = true;
    forkJoin({
      gerencias: this.gerenciaService.getAll(),
      secciones: this.seccionService.getAll()
    }).subscribe({
      next: ({ gerencias, secciones }) => {
        this.gerencias    = gerencias;
        this.seccionesRaw = secciones;
        this.buildSeccionesMap();
        this.loading = false;
      },
      error: err => { console.error(err); this.loading = false; }
    });
  }

  private buildSeccionesMap(): void {
    this.seccionesMap.clear();
    for (const g of this.gerencias) {
      this.seccionesMap.set(
        g.id!,
        this.seccionesRaw.filter(s => s.gerencia?.id === g.id)
      );
    }
  }

  getSecciones(gerenciaId: number): SeccionGerencia[] {
    return this.seccionesMap.get(gerenciaId) ?? [];
  }

  // ── Gerencia CRUD ─────────────────────────────────────────

  abrirNuevaGerencia(): void {
    this.gerenciaForm      = new GerenciaSemansac();
    this.editingGerenciaId = null;
    this.showGerenciaForm  = true;
    this.errorMessage      = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  abrirEditarGerencia(g: GerenciaSemansac): void {
    this.gerenciaForm      = { ...g };
    this.editingGerenciaId = g.id!;
    this.showGerenciaForm  = true;
    this.errorMessage      = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelarGerencia(): void {
    this.showGerenciaForm = false;
    this.errorMessage     = '';
  }

  guardarGerencia(): void {
    if (!this.gerenciaForm.codigoGerencia?.trim() || !this.gerenciaForm.nombreGerencia?.trim()) {
      this.errorMessage = 'Código y Nombre de gerencia son obligatorios.';
      return;
    }
    this.saving       = true;
    this.errorMessage = '';
    const obs$ = this.editingGerenciaId
      ? this.gerenciaService.update(this.editingGerenciaId, this.gerenciaForm)
      : this.gerenciaService.create(this.gerenciaForm);
    obs$.subscribe({
      next: () => { this.saving = false; this.showGerenciaForm = false; this.loadAll(); },
      error: err => {
        this.errorMessage = 'Error: ' + (err?.error?.message || err?.message || 'revise el backend');
        this.saving = false;
      }
    });
  }

  eliminarGerencia(id: number): void {
    if (!confirm('¿Eliminar esta gerencia? Se eliminarán también todas sus secciones.')) return;
    this.gerenciaService.delete(id).subscribe({
      next: () => this.loadAll(),
      error: err => console.error(err)
    });
  }

  // ── Sección CRUD ──────────────────────────────────────────

  abrirNuevaSeccion(gerenciaId: number): void {
    this.seccionForm               = new SeccionGerencia();
    this.editingSeccionId          = null;
    this.showSeccionFormForGerencia = gerenciaId;
    this.errorMessage              = '';
  }

  abrirEditarSeccion(s: SeccionGerencia): void {
    this.seccionForm               = { ...s };
    this.editingSeccionId          = s.id!;
    this.showSeccionFormForGerencia = s.gerencia?.id ?? null;
    this.errorMessage              = '';
  }

  cancelarSeccion(): void {
    this.showSeccionFormForGerencia = null;
    this.errorMessage               = '';
  }

  guardarSeccion(): void {
    if (!this.seccionForm.codigoSeccion?.trim() || !this.seccionForm.nombreSeccion?.trim()) {
      this.errorMessage = 'Código y Nombre de sección son obligatorios.';
      return;
    }
    this.saving       = true;
    this.errorMessage = '';
    const gerenciaId  = this.showSeccionFormForGerencia!;
    const obs$ = this.editingSeccionId
      ? this.seccionService.update(this.editingSeccionId, this.seccionForm)
      : this.seccionService.create(gerenciaId, this.seccionForm);
    obs$.subscribe({
      next: () => { this.saving = false; this.showSeccionFormForGerencia = null; this.loadAll(); },
      error: err => {
        this.errorMessage = 'Error: ' + (err?.error?.message || err?.message || 'revise el backend');
        this.saving = false;
      }
    });
  }

  eliminarSeccion(id: number): void {
    if (!confirm('¿Eliminar esta sección?')) return;
    this.seccionService.delete(id).subscribe({
      next: () => this.loadAll(),
      error: err => console.error(err)
    });
  }
}
