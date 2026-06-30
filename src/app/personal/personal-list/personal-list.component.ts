import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';

import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatDividerModule } from '@angular/material/divider';

import { Personal } from '../personal';
import { PersonalService } from '../personal.service';
import { AuthService } from '../../services/auth.service';
import { UserContextService } from '../../services/user-context.service';
import { UserService } from '../../services/user.service';
import { HorasHombre } from '../../models/horashombre';
import { HorashombreService } from '../../services/horashombre.service';
import { GerenciaSemansac } from '../../models/gerencia-semansac';
import { GerenciaSemansacService } from '../../services/gerencia-semansac.service';
import { SeccionGerencia } from '../../models/seccion-gerencia';
import { SeccionGerenciaService } from '../../services/seccion-gerencia.service';
import { catchError } from 'rxjs/operators';
import { of } from 'rxjs';

interface PersonaStats { hoy: number; semana: number; mes: number; }

@Component({
  selector: 'app-personal-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatTooltipModule,
    MatProgressSpinnerModule,
    MatFormFieldModule,
    MatSelectModule,
    MatInputModule,
    MatDividerModule,
  ],
  templateUrl: './personal-list.component.html',
  styleUrl: './personal-list.component.css'
})
export class PersonalListComponent implements OnInit {
  dataSource = new MatTableDataSource<Personal>([]);
  private allData: Personal[] = [];

  selectedWorkshop:  string | null = null;
  selectedGerencia:  string | null = null;
  selectedCargo:     string | null = null;
  filtroEasa         = false;
  selectedPersona:   number | null = null;
  gerencias:       GerenciaSemansac[] = [];
  workshopOptions: string[]           = [];

  get cargoOptions(): string[] {
    const base = this.selectedGerencia
      ? this.allData.filter(p => p.gerencia === this.selectedGerencia)
      : this.allData;
    return [...new Set(base.map(p => p.cargo).filter(c => !!c?.trim()))].sort();
  }

  readonly cargoEasaOpciones = [
    'Safety Manager',
    'Safety Supervisor',
    'Psychologist',
    'SMS Analyst',
    'Occupational Doctor',
  ];

  get cargoEasaOptions(): string[] {
    return [...new Set(this.allData.map(p => p.cargoEasa).filter(c => !!c?.trim()))].sort();
  }

  onGerenciaFilterChange(): void {
    this.selectedCargo = null;
    this.applyFilter();
  }

  displayedColumns = [
    'avatar', 'cargaHoras', 'dni', 'nsa', 'nombre', 'apellido',
    'cargo', 'cargoEasa', 'gerencia', 'workshop',
    'estado', 'acciones'
  ];

  // DNI → username para el indicador de usuario del sistema
  private usuariosPorDni = new Map<string, string>();

  private personaStatsMap = new Map<number, PersonaStats>();

  // ── Formulario inline de edición ─────────────────────────
  mostrarForm = false;
  personalForm: Personal = new Personal();
  secciones: SeccionGerencia[] = [];
  saving = false;
  errorMessage = '';

  constructor(
    private personalService: PersonalService,
    private horashombreService: HorashombreService,
    private gerenciaService: GerenciaSemansacService,
    private seccionService: SeccionGerenciaService,
    private authService: AuthService,
    private userContextService: UserContextService,
    private userService: UserService
  ) {}

  get isAdmin():   boolean { return this.authService.isAdmin(); }
  get isGerente(): boolean { return this.authService.isGerente(); }

  ngOnInit(): void {
    forkJoin({
      personal:  this.personalService.getPersonalList(),
      horas:     this.horashombreService.getHorasHombreList(),
      gerencias: this.gerenciaService.getAll(),
      secciones: this.seccionService.getAll()
    }).subscribe({
      next: ({ personal, horas, gerencias, secciones }) => {
        if (this.isAdmin) {
          this.allData = personal;
        } else if (this.isGerente) {
          // Gerente: todo el personal de su gerencia.
          // Fallback: si la gerencia aún no está cacheada, resolverla ahora.
          if (!this.authService.getGerenteGerencia()) {
            const storedUser = this.authService.getStoredUser();
            const yo = personal.find((p: Personal) => p.dni === storedUser?.dni);
            if (yo?.gerencia) this.authService.setGerenteGerencia(yo.gerencia);
          }
          const gerencia = this.authService.getGerenteGerencia();
          this.allData = gerencia
            ? personal.filter((p: Personal) => p.gerencia === gerencia)
            : [];
        } else {
          // Usuario normal: solo su propio registro
          const userDni = this.userContextService.getDniForQuery();
          this.allData = userDni
            ? personal.filter((p: Personal) => p.dni === userDni)
            : [];
        }
        this.gerencias     = gerencias.filter(g => g.activo !== false);
        this.workshopOptions = [
          ...new Set(
            secciones
              .map(s => s.workshop)
              .filter((w): w is string => !!w && w.trim() !== '')
          )
        ].sort();
        this.calcularStats(horas);
        this.applyFilter();
      },
      error: err => console.error(err)
    });

    // Carga independiente: indicador de usuario del sistema por DNI
    this.userService.getUsuariosList()
      .pipe(catchError(() => of([])))
      .subscribe(usuarios => {
        this.usuariosPorDni.clear();
        for (const u of usuarios) {
          if (u.dni) this.usuariosPorDni.set(u.dni.trim(), u.username);
        }
      });
  }

  tieneUsuario(dni: string): boolean {
    return this.usuariosPorDni.has((dni ?? '').trim());
  }

  getUsernameByDni(dni: string): string {
    return this.usuariosPorDni.get((dni ?? '').trim()) ?? '';
  }

  get filtroActivo(): boolean {
    return this.selectedWorkshop !== null || this.selectedGerencia !== null ||
           this.selectedCargo    !== null || this.filtroEasa       ||
           this.selectedPersona  !== null;
  }

  get personasOptions(): Personal[] {
    return [...this.allData].sort((a, b) =>
      (a.apellido + ' ' + a.nombre).localeCompare(b.apellido + ' ' + b.nombre)
    );
  }

  private calcularStats(horas: HorasHombre[]): void {
    const now    = new Date();
    const hoy    = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const lunes  = new Date(hoy);
    lunes.setDate(hoy.getDate() - ((hoy.getDay() + 6) % 7));   // lunes de la semana actual
    const mesInicio = new Date(now.getFullYear(), now.getMonth(), 1);

    this.personaStatsMap.clear();

    for (const h of horas) {
      const personaId = parseInt(String(h.personaMro), 10);
      if (isNaN(personaId)) continue;

      const ft = new Date(h.fechaTrabajo);
      const dia = new Date(ft.getFullYear(), ft.getMonth(), ft.getDate());
      const hr  = Number(h.horasReales) || 0;

      const s = this.personaStatsMap.get(personaId) ?? { hoy: 0, semana: 0, mes: 0 };
      if (dia >= mesInicio) { s.mes    += hr; }
      if (dia >= lunes)     { s.semana += hr; }
      if (dia.getTime() === hoy.getTime()) { s.hoy += hr; }
      this.personaStatsMap.set(personaId, s);
    }
  }

  getStats(personalId: number): PersonaStats {
    return this.personaStatsMap.get(personalId) ?? { hoy: 0, semana: 0, mes: 0 };
  }

  // Niveles: 'ok' | 'warn' | 'critical'
  alertLevel(horas: number, limite: number, umbral: number): string {
    if (horas > limite)  return 'critical';
    if (horas >= umbral) return 'warn';
    return 'ok';
  }

  alertIcon(nivel: string): string {
    if (nivel === 'critical') return 'error';
    if (nivel === 'warn')     return 'warning_amber';
    return 'check_circle';
  }

  alertClass(nivel: string): string {
    if (nivel === 'critical') return 'carga-critical';
    if (nivel === 'warn')     return 'carga-warn';
    return 'carga-ok';
  }

  reloadData(): void {
    this.personalService.getPersonalList().subscribe({
      next: (data: Personal[]) => {
        if (this.isAdmin) {
          this.allData = data;
        } else if (this.isGerente) {
          const gerencia = this.authService.getGerenteGerencia();
          this.allData = gerencia ? data.filter(p => p.gerencia === gerencia) : [];
        } else {
          const userDni = this.userContextService.getDniForQuery();
          this.allData = userDni ? data.filter(p => p.dni === userDni) : [];
        }
        this.applyFilter();
      },
      error: err => console.error(err)
    });
  }

  applyFilter(): void {
    let result = [...this.allData];
    if (this.selectedWorkshop) {
      result = result.filter(p => p.workshop === this.selectedWorkshop);
    }
    if (this.selectedGerencia) {
      result = result.filter(p => p.gerencia === this.selectedGerencia);
    }
    if (this.selectedCargo) {
      result = result.filter(p => p.cargo === this.selectedCargo);
    }
    if (this.filtroEasa) {
      result = result.filter(p => !!p.cargoEasa?.trim());
    }
    if (this.selectedPersona) {
      result = result.filter(p => p.id === this.selectedPersona);
    }
    this.dataSource.data = result;
  }

  clearFilter(): void {
    this.selectedWorkshop = null;
    this.selectedGerencia = null;
    this.selectedCargo    = null;
    this.filtroEasa       = false;
    this.selectedPersona  = null;
    this.dataSource.data  = [...this.allData];
  }

  abrirEditar(p: Personal): void {
    this.personalForm = { ...p };
    this.secciones = [];
    this.mostrarForm = true;
    this.errorMessage = '';
    // Pre-carga secciones si la persona ya tiene gerencia asignada
    if (p.gerencia) {
      const g = this.gerencias.find(x => x.nombreGerencia === p.gerencia);
      if (g?.id) { this.cargarSecciones(g.id); }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cargarSecciones(gerenciaId: number): void {
    this.seccionService.getByGerenciaId(gerenciaId).subscribe({
      next: secciones => { this.secciones = secciones.filter(s => s.activo !== false); },
      error: err => console.error('Error secciones:', err)
    });
  }

  onGerenciaChangeForm(): void {
    this.personalForm.cargo  = '';
    this.personalForm.cargo2 = '';
    this.secciones = [];
    const g = this.gerencias.find(x => x.nombreGerencia === this.personalForm.gerencia);
    if (g?.id) { this.cargarSecciones(g.id); }
  }

  cancelarForm(): void {
    this.mostrarForm = false;
    this.errorMessage = '';
  }

  guardarPersonal(): void {
    if (!this.personalForm.nombre?.trim() || !this.personalForm.apellido?.trim()) {
      this.errorMessage = 'Nombre y Apellido son obligatorios.'; return;
    }
    this.saving = true;
    this.errorMessage = '';
    this.personalService.updatePersonal(this.personalForm.id, this.personalForm).subscribe({
      next: () => {
        this.saving = false;
        this.mostrarForm = false;
        this.reloadData();
      },
      error: (err) => {
        this.errorMessage = 'Error al guardar: ' + (err?.error?.message || err?.message || 'revise el backend');
        this.saving = false;
      }
    });
  }

  getAddParams(): Record<string, string> {
    const params: Record<string, string> = {};
    if (this.selectedGerencia) params['gerencia'] = this.selectedGerencia;
    if (this.selectedWorkshop) params['workshop']  = this.selectedWorkshop;
    return params;
  }

  deletePersonal(id: number): void {
    if (!confirm('¿Eliminar este registro de personal? Esta acción no se puede deshacer.')) return;
    this.personalService.deletePersonal(id).subscribe({
      next: () => this.reloadData(),
      error: err => console.error(err)
    });
  }

  getStatusClass(estado: string): string {
    const e = (estado || '').toLowerCase();
    if (e === 'activo')   return 'chip-active';
    if (e === 'inactivo') return 'chip-inactive';
    return 'chip-default';
  }

  // ── Colores por gerencia ──────────────────────────────────
  private readonly GERENCIA_PALETTE = [
    { bg: '#8e0000', text: '#fff' },
    { bg: '#1565c0', text: '#fff' },
    { bg: '#2e7d32', text: '#fff' },
    { bg: '#e65100', text: '#fff' },
    { bg: '#4527a0', text: '#fff' },
    { bg: '#00695c', text: '#fff' },
    { bg: '#c62828', text: '#fff' },
    { bg: '#283593', text: '#fff' },
  ];

  getGerenciaStyle(codigoGerencia: string): { [k: string]: string } {
    const idx = this.gerencias.findIndex(g => g.codigoGerencia === codigoGerencia);
    const color = this.GERENCIA_PALETTE[idx % this.GERENCIA_PALETTE.length]
                  ?? this.GERENCIA_PALETTE[0];
    return { 'background': color.bg, 'color': color.text };
  }

  getGerenciaStyleByNombre(nombreGerencia: string): { [k: string]: string } {
    const g = this.gerencias.find(x => x.nombreGerencia === nombreGerencia);
    return g ? this.getGerenciaStyle(g.codigoGerencia) : {};
  }

  getCodigoByNombre(nombreGerencia: string): string {
    return this.gerencias.find(g => g.nombreGerencia === nombreGerencia)?.codigoGerencia || '';
  }
}
