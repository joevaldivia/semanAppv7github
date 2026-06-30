import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';

import { MatTableModule } from '@angular/material/table';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatBadgeModule } from '@angular/material/badge';

import { TrabajosMro } from '../../models/trabajos-mro';
import { TareasMro } from '../../models/tareas-mro';
import { TrabajosMroService } from '../../services/trabajos-mro.service';
import { GerenciaSemansac } from '../../models/gerencia-semansac';
import { GerenciaSemansacService } from '../../services/gerencia-semansac.service';
import { SeccionGerencia } from '../../models/seccion-gerencia';
import { SeccionGerenciaService } from '../../services/seccion-gerencia.service';
import { UserContextService } from '../../services/user-context.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-trabajos-mro-list',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    MatTableModule, MatCardModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatDividerModule, MatTooltipModule, MatProgressSpinnerModule,
    MatChipsModule, MatExpansionModule, MatBadgeModule,
  ],
  templateUrl: './trabajos-mro-list.component.html',
  styleUrl:    './trabajos-mro-list.component.css'
})
export class TrabajosMroListComponent implements OnInit {

  // ── Datos ───────────────────────────────────────────────────
  filteredTrabajos: TrabajosMro[] = [];
  private allTrabajos: TrabajosMro[] = [];
  tareasPorTrabajo = new Map<number, TareasMro[]>();
  gerencias: GerenciaSemansac[] = [];
  secciones: SeccionGerencia[] = [];

  displayedColumns = [
    'expand', 'codigoTrabajo', 'descripcionTrabajo',
    'aircraft', 'oem', 'tipoTrabajo', 'gerencia', 'unidadTrabajo',
    'tiempoTrabajo', 'acciones'
  ];
  displayedColumnsTareas = [
    'descripcionTarea', 'tipoTarea', 'workCode', 'tiempoTarea', 'accionesTarea'
  ];

  // ── Estado UI ───────────────────────────────────────────────
  loading = false;
  errorMessage = '';
  expandedId: number | null = null;
  loadingTareasId: number | null = null;

  // ── Formulario trabajo ──────────────────────────────────────
  mostrarFormTrabajo = false;
  editandoTrabajo = false;
  trabajoForm: TrabajosMro = new TrabajosMro();
  savingTrabajo = false;

  // ── Formulario tarea ────────────────────────────────────────
  tareaFormVisiblePara: number | null = null;
  editandoTareaId: number | null = null;
  tareaForm: TareasMro = new TareasMro();
  savingTarea = false;

  // ── Filtros ─────────────────────────────────────────────────
  filtroGerencia  = '';
  filtroAircraft  = '';
  filtroUnidad    = '';
  filtroWorkshop  = '';
  filtroEasa      = false;
  seccionesFiltro: SeccionGerencia[] = [];

  readonly tiposTrabajo = ['Operaciones', 'Administracion'];

  constructor(
    private service: TrabajosMroService,
    private gerenciaService: GerenciaSemansacService,
    private seccionService: SeccionGerenciaService,
    private userContextService: UserContextService,
    private authService: AuthService
  ) {}

  get isAdmin():   boolean { return this.authService.isAdmin(); }
  get isGerente(): boolean { return this.authService.isGerente(); }

  ngOnInit(): void {
    this.loading = true;
    forkJoin({
      trabajos:  this.service.getTrabajosMroList(),
      gerencias: this.gerenciaService.getAll()
    }).subscribe({
      next: ({ trabajos, gerencias }) => {
        this.gerencias = gerencias.filter(g => g.activo !== false);

        // Gerente: filtrar solo los trabajos de su gerencia
        if (this.isGerente) {
          const gerencia = this.authService.getGerenteGerencia();
          this.allTrabajos = gerencia
            ? trabajos.filter((t: TrabajosMro) => t.nombreGerencia === gerencia)
            : [];
        } else {
          this.allTrabajos = trabajos;
        }

        this.applyFilters();
        this.loading = false;
      },
      error: () => {
        this.errorMessage = 'Error al cargar los datos.';
        this.loading = false;
      }
    });
  }

  // ── Carga principal (solo trabajos, gerencias ya en memoria) ─
  loadTrabajos(): void {
    this.service.getTrabajosMroList().subscribe({
      next: (data: TrabajosMro[]) => {
        if (this.isGerente) {
          const gerencia = this.authService.getGerenteGerencia();
          this.allTrabajos = gerencia
            ? data.filter(t => t.nombreGerencia === gerencia)
            : [];
        } else {
          this.allTrabajos = data;
        }
        this.applyFilters();
      },
      error: () => { this.errorMessage = 'Error al cargar los trabajos MRO.'; }
    });
  }

  // ── Filtros dinámicos ───────────────────────────────────────
  get aircraftOptions(): string[] {
    return [...new Set(this.allTrabajos.map(t => t.aircraft).filter(Boolean))].sort();
  }
  get unidadOptions(): string[] {
    return [...new Set(this.allTrabajos.map(t => t.unidadTrabajo).filter(Boolean))].sort();
  }
  get filtroActivo(): boolean {
    return !!(this.filtroGerencia || this.filtroAircraft || this.filtroUnidad || this.filtroWorkshop || this.filtroEasa);
  }

  get workshopOptions(): string[] {
    return [...new Set(
      this.seccionesFiltro
        .map(s => s.workshop)
        .filter((w): w is string => !!w?.trim())
    )].sort();
  }

  get workshopFormOptions(): string[] {
    return [...new Set(
      this.secciones
        .map(s => s.workshop)
        .filter((w): w is string => !!w?.trim())
    )].sort();
  }

  get formGerenciaEsComponentes(): boolean {
    return (this.trabajoForm.nombreGerencia || '').toLowerCase().includes('componentes');
  }
  get gerenciaSeleccionada(): GerenciaSemansac | undefined {
    return this.gerencias.find(g => g.codigoGerencia === this.filtroGerencia);
  }
  get seccionFiltroSeleccionada(): SeccionGerencia | undefined {
    return this.seccionesFiltro.find(s => s.nombreSeccion === this.filtroUnidad);
  }

  onFiltroGerenciaChange(): void {
    this.filtroUnidad    = '';
    this.filtroWorkshop  = '';
    this.seccionesFiltro = [];
    if (this.filtroGerencia) {
      const g = this.gerencias.find(x => x.codigoGerencia === this.filtroGerencia);
      if (g?.id) {
        this.seccionService.getByGerenciaId(g.id).subscribe({
          next: s => { this.seccionesFiltro = s.filter(x => x.activo !== false); },
          error: err => console.error('Error secciones filtro:', err)
        });
      }
    }
    this.applyFilters();
  }

  applyFilters(): void {
    const gerencia = this.filtroGerencia.trim();
    const aircraft = this.filtroAircraft.trim();
    const unidad   = this.filtroUnidad.trim();
    const workshop = this.filtroWorkshop.trim();

    const unidadesDelWorkshop = workshop
      ? new Set(this.seccionesFiltro.filter(s => s.workshop === workshop).map(s => s.nombreSeccion))
      : null;

    this.filteredTrabajos = this.allTrabajos.filter(t =>
      (!gerencia          || (t.gerencia      ?? '').trim() === gerencia) &&
      (!aircraft          || (t.aircraft      ?? '').trim() === aircraft) &&
      (!unidad            || (t.unidadTrabajo ?? '').trim() === unidad)   &&
      (!workshop          || (unidadesDelWorkshop?.has((t.unidadTrabajo ?? '').trim()) ?? false)) &&
      (!this.filtroEasa   || (t.codigoTrabajo ?? '').toUpperCase().includes('EASA'))
    );
  }

  clearFilters(): void {
    this.filtroGerencia = this.filtroAircraft = this.filtroUnidad = this.filtroWorkshop = '';
    this.filtroEasa     = false;
    this.seccionesFiltro = [];
    this.applyFilters();
  }

  // ── Gerencia: auto-rellena nombreGerencia y carga secciones ─
  onGerenciaChange(codigo: string): void {
    const g = this.gerencias.find(x => x.codigoGerencia === codigo);
    this.trabajoForm.nombreGerencia = g ? g.nombreGerencia : '';
    this.trabajoForm.unidadTrabajo  = '';
    this.trabajoForm.workshop       = '';
    this.secciones = [];
    if (g?.id) { this.cargarSecciones(g.id); }
  }

  cargarSecciones(gerenciaId: number): void {
    this.seccionService.getByGerenciaId(gerenciaId).subscribe({
      next: secciones => { this.secciones = secciones.filter(s => s.activo !== false); },
      error: err => console.error('Error secciones:', err)
    });
  }

  // ── Expansión de filas (tareas) ─────────────────────────────
  toggleExpand(trabajo: TrabajosMro): void {
    if (this.expandedId === trabajo.id) {
      this.expandedId = null;
      this.tareaFormVisiblePara = null;
      return;
    }
    this.expandedId = trabajo.id;
    this.tareaFormVisiblePara = null;
    if (!this.tareasPorTrabajo.has(trabajo.id)) {
      this.loadTareas(trabajo.id);
    }
  }

  loadTareas(idTrabajo: number): void {
    this.loadingTareasId = idTrabajo;
    this.service.getTareasByTrabajoId(idTrabajo).subscribe({
      next: data => {
        this.tareasPorTrabajo.set(idTrabajo, data);
        this.loadingTareasId = null;
      },
      error: () => { this.loadingTareasId = null; }
    });
  }

  getTareas(idTrabajo: number): TareasMro[] {
    return this.tareasPorTrabajo.get(idTrabajo) ?? [];
  }

  // ── CRUD Trabajo ────────────────────────────────────────────
  abrirNuevoTrabajo(): void {
    this.trabajoForm        = new TrabajosMro();
    this.secciones          = [];
    this.editandoTrabajo    = false;
    this.mostrarFormTrabajo = true;
    this.errorMessage       = '';

    // Pre-rellenar desde filtros activos
    if (this.filtroGerencia) {
      const g = this.gerencias.find(x => x.codigoGerencia === this.filtroGerencia);
      this.trabajoForm.gerencia       = this.filtroGerencia;
      this.trabajoForm.nombreGerencia = g?.nombreGerencia || '';
      // Tipo según gerencia: Componentes → Operaciones, resto → Administracion
      this.trabajoForm.tipoTrabajo = (g?.nombreGerencia || '').toLowerCase().includes('componentes')
        ? 'Operaciones'
        : 'Administracion';
      // Cargar secciones y luego pre-llenar Unidad de Trabajo y Workshop
      if (g?.id) {
        this.seccionService.getByGerenciaId(g.id).subscribe({
          next: secciones => {
            this.secciones = secciones.filter(s => s.activo !== false);
            if (this.filtroUnidad) {
              this.trabajoForm.unidadTrabajo = this.filtroUnidad;
            }
            if (this.filtroWorkshop && this.formGerenciaEsComponentes) {
              this.trabajoForm.workshop = this.filtroWorkshop;
            }
          },
          error: err => console.error('Error secciones:', err)
        });
      }
    }
  }

  abrirEditarTrabajo(t: TrabajosMro): void {
    this.trabajoForm = { ...t };
    this.secciones = [];
    this.editandoTrabajo = true;
    this.mostrarFormTrabajo = true;
    this.errorMessage = '';
    // Pre-carga secciones si el trabajo ya tiene gerencia
    if (t.gerencia) {
      const g = this.gerencias.find(x => x.codigoGerencia === t.gerencia);
      if (g?.id) { this.cargarSecciones(g.id); }
    }
  }

  cancelarFormTrabajo(): void {
    this.mostrarFormTrabajo = false;
    this.errorMessage = '';
  }

  get aircraftRequerido(): boolean {
    return this.trabajoForm.tipoTrabajo === 'Operaciones';
  }

  guardarTrabajo(): void {
    if (!this.trabajoForm.descripcionTrabajo?.trim()) {
      this.errorMessage = 'La descripción del trabajo es obligatoria.';
      return;
    }
    if (this.aircraftRequerido && !this.trabajoForm.aircraft?.trim()) {
      this.errorMessage = 'El campo Aircraft es obligatorio para trabajos de Operaciones.';
      return;
    }

    this.trabajoForm.aircraft       = this.trabajoForm.aircraft       || '';
    this.trabajoForm.oem            = this.trabajoForm.oem            || '';
    this.trabajoForm.codigoTrabajo  = this.trabajoForm.codigoTrabajo  || '';
    this.trabajoForm.unidadTrabajo  = this.trabajoForm.unidadTrabajo  || '';
    this.trabajoForm.workshop       = this.formGerenciaEsComponentes ? (this.trabajoForm.workshop || '') : '';
    this.trabajoForm.tipoTrabajo    = this.trabajoForm.tipoTrabajo    || 'Operaciones';
    this.trabajoForm.gerencia       = this.trabajoForm.gerencia       || '';
    this.trabajoForm.nombreGerencia = this.trabajoForm.nombreGerencia || '';
    this.trabajoForm.observaciones  = this.trabajoForm.observaciones  || '';

    // Solo al crear: capturar fecha y usuario de registro
    if (!this.editandoTrabajo) {
      this.trabajoForm.fechaRegistro    = new Date();
      this.trabajoForm.usernameRegistro = this.userContextService.getUserCache()?.username || '';
    }

    this.savingTrabajo = true;
    this.errorMessage  = '';

    console.log('[DEBUG] trabajoForm antes de guardar:', JSON.stringify(this.trabajoForm));

    const op$ = this.editandoTrabajo
      ? this.service.updateTrabajo(this.trabajoForm.id, this.trabajoForm)
      : this.service.createTrabajo(this.trabajoForm);

    op$.subscribe({
      next: () => {
        this.savingTrabajo = false;
        this.mostrarFormTrabajo = false;
        this.loadTrabajos();
      },
      error: (err) => {
        this.errorMessage = 'Error al guardar el trabajo: ' + (err?.error?.message || err?.message || 'revise el backend');
        this.savingTrabajo = false;
      }
    });
  }

  eliminarTrabajo(id: number): void {
    if (!confirm('¿Eliminar este trabajo MRO y todas sus tareas?')) return;
    this.service.deleteTrabajo(id).subscribe({
      next: () => {
        this.tareasPorTrabajo.delete(id);
        if (this.expandedId === id) this.expandedId = null;
        this.loadTrabajos();
      },
      error: () => { this.errorMessage = 'Error al eliminar el trabajo.'; }
    });
  }

  // ── CRUD Tarea ──────────────────────────────────────────────
  abrirNuevaTarea(idTrabajo: number): void {
    this.tareaForm = new TareasMro();
    this.tareaForm.idTrabajoMro = idTrabajo;
    this.editandoTareaId = null;
    this.tareaFormVisiblePara = idTrabajo;
  }

  abrirEditarTarea(tarea: TareasMro): void {
    this.tareaForm = { ...tarea };
    this.editandoTareaId = tarea.id;
    this.tareaFormVisiblePara = tarea.idTrabajoMro;
  }

  cancelarFormTarea(): void {
    this.tareaFormVisiblePara = null;
    this.editandoTareaId = null;
  }

  guardarTarea(): void {
    this.savingTarea = true;
    const idTrabajo = this.tareaForm.idTrabajoMro;
    const op$ = this.editandoTareaId
      ? this.service.updateTarea(idTrabajo, this.editandoTareaId, this.tareaForm)
      : this.service.createTarea(idTrabajo, this.tareaForm);

    op$.subscribe({
      next: () => {
        this.savingTarea = false;
        this.tareaFormVisiblePara = null;
        this.editandoTareaId = null;
        this.tareasPorTrabajo.delete(idTrabajo);
        this.loadTareas(idTrabajo);
      },
      error: () => {
        this.errorMessage = 'Error al guardar la tarea.';
        this.savingTarea = false;
      }
    });
  }

  eliminarTarea(tarea: TareasMro): void {
    if (!confirm(`¿Eliminar la tarea "${tarea.descripcionTarea}"?`)) return;
    this.service.deleteTarea(tarea.idTrabajoMro, tarea.id).subscribe({
      next: () => {
        this.tareasPorTrabajo.delete(tarea.idTrabajoMro);
        this.loadTareas(tarea.idTrabajoMro);
      },
      error: () => { this.errorMessage = 'Error al eliminar la tarea.'; }
    });
  }

  // ── Helpers UI ──────────────────────────────────────────────
  getTipoClass(tipo: string): string {
    return tipo === 'Operaciones' ? 'chip-ops' : 'chip-admin';
  }

  formatTiempo(valor: number): string {
    if (!valor && valor !== 0) return '—';
    const h = Math.floor(valor);
    const m = Math.round((valor - h) * 100);
    return `${h}h ${m.toString().padStart(2, '0')}min`;
  }
}
