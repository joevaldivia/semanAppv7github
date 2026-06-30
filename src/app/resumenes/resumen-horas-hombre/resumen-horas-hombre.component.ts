import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { forkJoin } from 'rxjs';
import { ResumenHorasHombre } from '../../models/resumenhorashombre';
import { ResumenhorashombreService } from '../../services/resumenhorashombre.service';
import { AuthService } from '../../services/auth.service';
import { SeccionGerencia } from '../../models/seccion-gerencia';
import { SeccionGerenciaService } from '../../services/seccion-gerencia.service';
import { Personal } from '../../personal/personal';
import { PersonalService } from '../../personal/personal.service';

@Component({
  selector: 'app-resumen-horas-hombre',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    MatTableModule, MatButtonModule, MatIconModule, MatCardModule,
    MatTooltipModule, MatFormFieldModule, MatSelectModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './resumen-horas-hombre.component.html',
  styleUrl: './resumen-horas-hombre.component.css'
})
export class ResumenHorasHombreComponent implements OnInit {

  private allData: ResumenHorasHombre[] = [];
  dataSource:      ResumenHorasHombre[] = [];
  loading = false;

  private readonly defaultAnio = String(new Date().getFullYear());
  private readonly defaultMes  = String(new Date().getMonth() + 1).padStart(2, '0');

  filtroWorkshop  = '';
  filtroGerencia  = '';
  filtroAnio      = this.defaultAnio;
  filtroMes       = this.defaultMes;

  workshopOptions:  string[] = [];
  anioOptions:      string[] = [];
  mesOptions:       string[] = [];
  gerenciaOptions:  { codigo: string; nombre: string }[] = [];

  // mapa workshop → { codigo, nombre } de gerencia
  private workshopGerMap = new Map<string, { codigo: string; nombre: string }>();
  // mapa workshop → personal activo con ese workshop
  private workshopMecMap = new Map<string, Personal[]>();

  displayedColumns = [
    'workshop', 'mes', 'num_mecanicos',
    'h_available', 'h_estimated', 'h_real',
    'porcentaje_ocupacion', 'porcentaje_desviacion', 'total_ordenes'
  ];

  private readonly MESES = [
    'Enero','Febrero','Marzo','Abril','Mayo','Junio',
    'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'
  ];

  // ── Recalcular (solo admin) ───────────────────────────────
  mostrarRecalc  = false;
  recalcAnio     = String(new Date().getFullYear());
  recalcMes      = '01';
  recalculando   = false;
  recalcMensaje  = '';
  recalcError    = false;

  readonly aniosRecalc: string[] = (() => {
    const y = new Date().getFullYear();
    return [String(y - 2), String(y - 1), String(y)];
  })();

  readonly mesesRecalc = [
    { val: '01', label: 'Enero' },    { val: '02', label: 'Febrero' },
    { val: '03', label: 'Marzo' },    { val: '04', label: 'Abril' },
    { val: '05', label: 'Mayo' },     { val: '06', label: 'Junio' },
    { val: '07', label: 'Julio' },    { val: '08', label: 'Agosto' },
    { val: '09', label: 'Septiembre'},{ val: '10', label: 'Octubre' },
    { val: '11', label: 'Noviembre' },{ val: '12', label: 'Diciembre' },
  ];

  constructor(
    private resumenService: ResumenhorashombreService,
    private seccionService: SeccionGerenciaService,
    private personalService: PersonalService,
    private authService: AuthService
  ) {}

  get isAdmin(): boolean { return this.authService.isAdmin(); }

  ngOnInit(): void { this.reloadData(); }

  reloadData(): void {
    this.loading = true;
    forkJoin({
      resumen:   this.resumenService.getResumenHorasHombreMesList(),
      secciones: this.seccionService.getAll(),
      personal:  this.personalService.getPersonalList()
    }).subscribe({
      next: ({ resumen, secciones, personal }) => {
        this.allData = (resumen as ResumenHorasHombre[]).filter((r: ResumenHorasHombre) => !!r.workshop && !!r.mes);
        this.buildWorkshopGerMap(secciones);
        this.buildWorkshopMecMap(personal as Personal[]);
        this.buildOptions();
        this.applyFilter();
        this.loading = false;
      },
      error: err => { console.error(err); this.loading = false; }
    });
  }

  private buildWorkshopMecMap(personal: Personal[]): void {
    this.workshopMecMap.clear();
    for (const p of personal) {
      const ws = (p.workshop ?? '').trim();
      if (!ws || (p.estado ?? '').toUpperCase() === 'INACTIVO') continue;
      if (!this.workshopMecMap.has(ws)) this.workshopMecMap.set(ws, []);
      this.workshopMecMap.get(ws)!.push(p);
    }
  }

  getMecanicosTooltip(workshop: string): string {
    const lista = this.workshopMecMap.get(workshop) ?? [];
    if (!lista.length) return 'Sin mecánicos activos registrados';
    return lista
      .map(p => `${p.nombre} ${p.apellido}  ·  ${p.workshop}`)
      .join('\n');
  }

  getHRealTooltip(row: ResumenHorasHombre): string {
    const mes     = this.getNombreMes(row.mes);
    const total   = Number(row.total_ordenes) || 0;
    const hReal   = Number(row.h_real) || 0;
    const promedio = total > 0 ? (hReal / total).toFixed(1) : '—';
    return [
      `Workshop: ${row.workshop}`,
      `Período:  ${mes}`,
      '─────────────────────────',
      `Registros:          ${total}`,
      `H. Reales totales:  ${hReal.toFixed(1)} h`,
      `Promedio/registro:  ${promedio} h`,
    ].join('\n');
  }

  private buildWorkshopGerMap(secciones: SeccionGerencia[]): void {
    this.workshopGerMap.clear();
    for (const s of secciones) {
      if (s.workshop && s.gerencia) {
        this.workshopGerMap.set(s.workshop, {
          codigo: s.gerencia.codigoGerencia,
          nombre: s.gerencia.nombreGerencia
        });
      }
    }
  }

  private buildOptions(): void {
    this.workshopOptions = [...new Set(this.allData.map(r => r.workshop).filter(Boolean))].sort();

    // Años únicos (más reciente primero)
    this.anioOptions = [...new Set(
      this.allData.map(r => (r.mes || '').split('-')[0]).filter(Boolean)
    )].sort((a, b) => b.localeCompare(a));

    // Meses disponibles para el año seleccionado
    this.buildMesOptions();

    // Gerencias únicas presentes en los datos actuales
    const vistas = new Map<string, { codigo: string; nombre: string }>();
    for (const r of this.allData) {
      const g = this.workshopGerMap.get(r.workshop);
      if (g && !vistas.has(g.nombre)) vistas.set(g.nombre, g);
    }
    this.gerenciaOptions = [...vistas.values()].sort((a, b) => a.nombre.localeCompare(b.nombre));
  }

  private buildMesOptions(): void {
    const src = this.filtroAnio
      ? this.allData.filter(r => (r.mes || '').startsWith(this.filtroAnio + '-'))
      : this.allData;
    this.mesOptions = [...new Set(
      src.map(r => (r.mes || '').split('-')[1]).filter(Boolean)
    )].sort();
  }

  onAnioChange(): void {
    this.filtroMes = '';
    this.buildMesOptions();
    this.applyFilter();
  }

  getGerencia(workshop: string): { codigo: string; nombre: string } | null {
    return this.workshopGerMap.get(workshop) ?? null;
  }

  getCodigoGerencia(nombre: string): string {
    return this.gerenciaOptions.find(g => g.nombre === nombre)?.codigo ?? '';
  }

  applyFilter(): void {
    let r = [...this.allData];

    if (this.filtroGerencia) {
      const workshops = [...this.workshopGerMap.entries()]
        .filter(([, g]) => g.nombre === this.filtroGerencia)
        .map(([w]) => w);
      r = r.filter(x => workshops.includes(x.workshop));
    }
    if (this.filtroAnio) r = r.filter(x => (x.mes || '').startsWith(this.filtroAnio + '-'));
    if (this.filtroMes)  r = r.filter(x => (x.mes || '').endsWith('-' + this.filtroMes));

    r.sort((a, b) => {
      const w = (a.workshop ?? '').localeCompare(b.workshop ?? ''); if (w) return w;
      return (b.mes ?? '').localeCompare(a.mes ?? '');
    });
    this.dataSource = r;
  }

  onGerenciaFilterChange(): void {
    this.filtroAnio = this.defaultAnio;
    this.filtroMes  = this.defaultMes;
    this.buildOptions();
    this.applyFilter();
  }

  clearFilter(): void {
    this.filtroGerencia = this.filtroWorkshop = '';
    this.filtroAnio = this.defaultAnio;
    this.filtroMes  = this.defaultMes;
    this.buildMesOptions();
    this.applyFilter();
  }

  get filtroActivo(): boolean {
    return !!(this.filtroGerencia) ||
           this.filtroAnio !== this.defaultAnio ||
           this.filtroMes  !== this.defaultMes;
  }

  ejecutarBackfill(): void {
    this.recalculando  = true;
    this.recalcMensaje = '';
    this.recalcError   = false;
    const fechaInicio  = `${this.recalcAnio}-${this.recalcMes}-01`;

    this.resumenService.backfill(fechaInicio).subscribe({
      next: (res: any) => {
        this.recalculando  = false;
        this.recalcMensaje = res?.mensaje || 'Recálculo completado correctamente.';
        this.recalcError   = false;
        this.reloadData();
      },
      error: err => {
        this.recalculando  = false;
        this.recalcMensaje = 'Error: ' + (err?.error?.message || err?.message || 'revise el servidor');
        this.recalcError   = true;
      }
    });
  }

  // ── KPIs ──────────────────────────────────────────────────────
  get totalWorkshops(): number {
    return new Set(this.dataSource.map(r => r.workshop)).size;
  }
  get totalHAvailable(): number {
    return this.dataSource.reduce((s, r) => s + (Number(r.h_available) || 0), 0);
  }
  get totalHReal(): number {
    return this.dataSource.reduce((s, r) => s + (Number(r.h_real) || 0), 0);
  }
  get pctOcupGlobal(): number {
    const d = this.totalHAvailable;
    return d ? (this.totalHReal / d) * 100 : 0;
  }
  get nivelOcupGlobal(): string { return this.getPctNivel(this.pctOcupGlobal); }

  // ── Leyenda días hábiles ─────────────────────────────────────
  get periodosConDias(): Array<{ mes: string; label: string; dias: number; hrsPorPersona: number }> {
    const vistos = new Set<string>();
    const result: Array<{ mes: string; label: string; dias: number; hrsPorPersona: number }> = [];
    for (const r of this.dataSource) {
      if (!r.mes || vistos.has(r.mes)) continue;
      vistos.add(r.mes);
      const [anio, mesNum] = r.mes.split('-');
      const dias = this.calcularDiasHabiles(anio, mesNum);
      result.push({ mes: r.mes, label: this.getNombreMes(r.mes), dias, hrsPorPersona: dias * 8 });
    }
    return result.sort((a, b) => a.mes.localeCompare(b.mes));
  }

  calcularDiasHabiles(anio: string, mesNum: string): number {
    const y = parseInt(anio, 10);
    const m = parseInt(mesNum, 10) - 1;
    const ultimo = new Date(y, m + 1, 0).getDate();
    let dias = 0;
    for (let d = 1; d <= ultimo; d++) {
      const dow = new Date(y, m, d).getDay();
      if (dow >= 1 && dow <= 6) dias++;   // Lun-Sáb
    }
    return dias;
  }

  // ── Helpers ───────────────────────────────────────────────────
  getNombreMes(mes: string): string {
    if (!mes) return '';
    const [anio, mesNum] = mes.split('-');
    const n = parseInt(mesNum, 10);
    return `${this.MESES[n - 1] || mes} ${anio}`;
  }

  getNombreMesSolo(mesNum: string): string {
    const n = parseInt(mesNum, 10);
    return this.MESES[n - 1] || mesNum;
  }

  getPctNivel(pct: number): string {
    if (pct >= 100) return 'critical';
    if (pct >= 85)  return 'warn';
    if (pct >= 60)  return 'ok';
    return 'info';
  }

  min100(pct: number): number { return Math.min(Number(pct) || 0, 100); }

  getDesvClass(desv: number): string {
    const d = Number(desv) || 0;
    if (d < 0)   return 'num-negative';
    if (d <= 10) return 'num-neutral';
    return 'num-positive';
  }

  getHRealClass(real: number, est: number): string {
    const r = Number(real) || 0;
    const e = Number(est)  || 0;
    if (!e) return 'num-neutral';
    const diff = ((r - e) / e) * 100;
    if (diff > 10)  return 'num-negative';
    if (diff < -10) return 'num-positive';
    return 'num-neutral';
  }
}
