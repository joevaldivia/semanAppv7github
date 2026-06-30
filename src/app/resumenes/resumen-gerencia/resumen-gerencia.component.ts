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
import { MatDialogModule } from '@angular/material/dialog';

import { forkJoin } from 'rxjs';
import { MatDialog } from '@angular/material/dialog';
import { ResumenGerencia } from '../../models/resumen-gerencia';
import { ResumenGerenciaService } from '../../services/resumen-gerencia.service';
import { AuthService } from '../../services/auth.service';
import { Personal } from '../../personal/personal';
import { PersonalService } from '../../personal/personal.service';
import { HorasHombre } from '../../models/horashombre';
import { HorashombreService } from '../../services/horashombre.service';
import { TrabajosDetalleDialogComponent, TrabajoDetalleItem } from './trabajos-detalle-dialog.component';

@Component({
  selector: 'app-resumen-gerencia',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    MatTableModule, MatButtonModule, MatIconModule, MatCardModule,
    MatTooltipModule, MatFormFieldModule, MatSelectModule, MatDialogModule,
  ],
  templateUrl: './resumen-gerencia.component.html',
  styleUrl: './resumen-gerencia.component.css'
})
export class ResumenGerenciaComponent implements OnInit {

  private allData:      ResumenGerencia[] = [];
  private personalList: Personal[]        = [];
  private horasData:    HorasHombre[]     = [];
  dataSource:           ResumenGerencia[] = [];
  loading = false;

  filtroGerencia = '';
  filtroAnio     = '';
  filtroMes      = '';

  // ── Control de acceso ────────────────────────────────────
  isAdmin         = false;
  userUnidad      = '';   // unidadTrabajo del usuario no-admin
  mostrarRecalc   = false;
  recalcAnio      = String(new Date().getFullYear());
  recalcMes       = '01';
  recalculando    = false;
  recalcMensaje   = '';
  recalcError     = false;

  readonly aniosRecalc: string[] = (() => {
    const y = new Date().getFullYear();
    return [String(y - 2), String(y - 1), String(y)];
  })();

  readonly mesesRecalc = [
    { val: '01', label: 'Enero' },   { val: '02', label: 'Febrero' },
    { val: '03', label: 'Marzo' },   { val: '04', label: 'Abril' },
    { val: '05', label: 'Mayo' },    { val: '06', label: 'Junio' },
    { val: '07', label: 'Julio' },   { val: '08', label: 'Agosto' },
    { val: '09', label: 'Septiembre' }, { val: '10', label: 'Octubre' },
    { val: '11', label: 'Noviembre' },  { val: '12', label: 'Diciembre' },
  ];

  gerenciaOptions: string[] = [];
  anioOptions:     string[] = [];
  mesOptions:      string[] = [];

  displayedColumns = [
    'gerencia', 'unidadTrabajo', 'periodo', 'numPersonas',
    'hrsDisponible', 'hrsEstimadas', 'hrsReal',
    'pctOcupacion', 'pctDesviacion', 'fechaActualiza'
  ];

  private readonly MESES = [
    'Enero','Febrero','Marzo','Abril','Mayo','Junio',
    'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'
  ];

  constructor(
    private service: ResumenGerenciaService,
    private authService: AuthService,
    private personalService: PersonalService,
    private horashombreService: HorashombreService,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.isAdmin = this.authService.isAdmin();
    if (!this.isAdmin) {
      this.userUnidad = this.authService.getWorkshop();
    }
    this.reloadData();
  }

  reloadData(): void {
    this.loading = true;
    forkJoin({
      resumen:  this.service.getAll(),
      personal: this.personalService.getPersonalList(),
      horas:    this.horashombreService.getHorasHombreList()
    }).subscribe({
      next: ({ resumen, personal, horas }) => {
        this.personalList = personal;
        this.horasData    = horas;
        let filtrado = resumen.filter(r => !!r.gerencia && !!r.unidadTrabajo && !!r.anio && !!r.mes);
        if (!this.isAdmin && this.userUnidad) {
          filtrado = filtrado.filter(r =>
            (r.unidadTrabajo || '').toLowerCase() === this.userUnidad.toLowerCase()
          );
        }
        this.allData = filtrado;
        this.buildOptions();
        this.applyFilter();
        this.loading = false;
      },
      error: err => { console.error(err); this.loading = false; }
    });
  }

  private buildOptions(): void {
    this.gerenciaOptions = [...new Set(this.allData.map(r => r.gerencia).filter(Boolean))].sort();
    this.anioOptions     = [...new Set(this.allData.map(r => r.anio).filter(Boolean))]
                            .sort((a, b) => b.localeCompare(a));
    this.buildMesOptions();
  }

  private buildMesOptions(): void {
    const src = this.filtroAnio
      ? this.allData.filter(r => r.anio === this.filtroAnio)
      : this.allData;
    this.mesOptions = [...new Set(src.map(r => r.mes).filter(Boolean))].sort();
  }

  onAnioChange(): void {
    this.filtroMes = '';
    this.buildMesOptions();
    this.applyFilter();
  }

  applyFilter(): void {
    let r = [...this.allData];
    if (this.filtroGerencia) r = r.filter(x => x.gerencia     === this.filtroGerencia);
    if (this.filtroAnio)     r = r.filter(x => x.anio          === this.filtroAnio);
    if (this.filtroMes)      r = r.filter(x => x.mes           === this.filtroMes);

    r.sort((a, b) => {
      const g = (a.gerencia ?? '').localeCompare(b.gerencia ?? '');           if (g) return g;
      const u = (a.unidadTrabajo ?? '').localeCompare(b.unidadTrabajo ?? ''); if (u) return u;
      const y = (b.anio ?? '').localeCompare(a.anio ?? '');                   if (y) return y;
      return (b.mes ?? '').localeCompare(a.mes ?? '');
    });

    this.dataSource = r;
  }

  ejecutarRecalculo(): void {
    this.recalculando  = true;
    this.recalcMensaje = '';
    this.recalcError   = false;

    this.service.recalcular(this.recalcAnio, this.recalcMes).subscribe({
      next: (res: any) => {
        this.recalculando  = false;
        this.recalcMensaje = res?.mensaje || 'Recálculo completado correctamente.';
        this.recalcError   = false;
        this.reloadData();
      },
      error: err => {
        this.recalculando  = false;
        this.recalcMensaje = 'Error al recalcular: ' + (err?.error?.message || err?.message || 'revise el servidor');
        this.recalcError   = true;
      }
    });
  }

  clearFilter(): void {
    this.filtroGerencia = this.filtroAnio = this.filtroMes = '';
    this.buildMesOptions();
    this.applyFilter();
  }

  get filtroActivo(): boolean {
    return !!(this.filtroGerencia || this.filtroAnio || this.filtroMes);
  }

  // ── KPIs ──────────────────────────────────────────────────────
  get totalUnidades(): number {
    return new Set(this.dataSource.map(r => r.unidadTrabajo)).size;
  }
  get totalHrsDisponible(): number {
    return this.dataSource.reduce((s, r) => s + (Number(r.hrsDisponible) || 0), 0);
  }
  get totalHrsReal(): number {
    return this.dataSource.reduce((s, r) => s + (Number(r.hrsReal) || 0), 0);
  }
  get pctOcupGlobal(): number {
    const d = this.totalHrsDisponible;
    return d ? (this.totalHrsReal / d) * 100 : 0;
  }
  get nivelOcupGlobal(): string { return this.getPctNivel(this.pctOcupGlobal); }

  // ── Leyenda días hábiles ─────────────────────────────────────
  get periodosConDias(): Array<{ anio: string; mes: string; label: string; dias: number; hrsPorPersona: number }> {
    const vistos = new Set<string>();
    const result: Array<{ anio: string; mes: string; label: string; dias: number; hrsPorPersona: number }> = [];

    for (const r of this.dataSource) {
      const key = `${r.anio}-${r.mes}`;
      if (!vistos.has(key)) {
        vistos.add(key);
        const dias = this.calcularDiasHabiles(r.anio, r.mes);
        result.push({
          anio: r.anio,
          mes:  r.mes,
          label: `${this.getNombreMes(r.mes)} ${r.anio}`,
          dias,
          hrsPorPersona: dias * 8
        });
      }
    }
    // Ordenar cronológicamente
    return result.sort((a, b) => a.anio.localeCompare(b.anio) || a.mes.localeCompare(b.mes));
  }

  calcularDiasHabiles(anio: string, mes: string): number {
    const y = parseInt(anio, 10);
    const m = parseInt(mes, 10) - 1;      // 0-indexed
    const ultimo = new Date(y, m + 1, 0).getDate();
    let dias = 0;
    for (let d = 1; d <= ultimo; d++) {
      const dow = new Date(y, m, d).getDay(); // 0=Dom 6=Sáb
      if (dow >= 1 && dow <= 6) dias++;        // Lun-Sáb
    }
    return dias;
  }

  // ── Helpers ───────────────────────────────────────────────────
  private getPersonaLabel(idStr: string): string {
    const id = parseInt(idStr, 10);
    const p  = this.personalList.find(x => x.id === id);
    return p ? `${p.nombre} ${p.apellido}` : `ID ${idStr}`;
  }

  getNombreMes(mes: string): string {
    const n = parseInt(mes, 10);
    return this.MESES[n - 1] || mes;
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
    if (d < 0)  return 'num-negative';
    if (d <= 10) return 'num-neutral';
    return 'num-positive';
  }

  getHrsRealClass(real: number, est: number): string {
    const r = Number(real) || 0;
    const e = Number(est)  || 0;
    if (!e) return 'num-neutral';
    const diff = ((r - e) / e) * 100;
    if (diff > 10)  return 'num-negative';
    if (diff < -10) return 'num-positive';
    return 'num-neutral';
  }

  // ── Tooltip trabajos H. Estim. ───────────────────────────────
  private getPersonaIds(row: ResumenGerencia): Set<string> {
    return new Set(this.getPersonasDeUnidad(row).map(p => String(p.id)));
  }

  private horasDelMes(row: ResumenGerencia): HorasHombre[] {
    const ids = this.getPersonaIds(row);
    return this.horasData.filter(h => {
      if (!ids.has(String(h.personaMro))) return false;
      const f    = new Date(h.fechaTrabajo);
      const anio = String(f.getFullYear());
      const mes  = String(f.getMonth() + 1).padStart(2, '0');
      return anio === row.anio && mes === row.mes;
    });
  }

  // Deduplicado por código — usado sólo para el tooltip resumido
  getTrabajosDeMes(row: ResumenGerencia): { codigo: string; desc: string; hrs: number }[] {
    const visto = new Map<string, { codigo: string; desc: string; hrs: number }>();
    this.horasDelMes(row).forEach(h => {
      const key = (h.codigoTrabajo || h.codigoTarea || '').trim();
      if (key && !visto.has(key)) {
        visto.set(key, {
          codigo: key,
          desc:   (h.descTrabajo || '').trim(),
          hrs:    Number(h.horasProgramadas) || 0
        });
      }
    });
    return [...visto.values()];
  }

  // Todos los registros sin deduplicar — para el dialog
  getTrabajosDeMesRaw(row: ResumenGerencia): TrabajoDetalleItem[] {
    return this.horasDelMes(row)
      .map(h => ({
        codigo:  (h.codigoTrabajo || h.codigoTarea || '').trim(),
        desc:    (h.descTrabajo || '').trim(),
        persona: this.getPersonaLabel(String(h.personaMro)),
        fecha:   h.fechaTrabajo,
        hrsProg: Number(h.horasProgramadas) || 0,
        hrsReal: Number(h.horasReales)      || 0,
        estado:  h.estadoTarea || ''
      }))
      .sort((a, b) => a.codigo.localeCompare(b.codigo) || String(a.fecha).localeCompare(String(b.fecha)));
  }

  getTrabajosTooltip(row: ResumenGerencia): string {
    const items = this.getTrabajosDeMes(row);
    if (!items.length) return 'Sin trabajos registrados en este período\n\n  ▶  Click para ver detalle';

    const totalHrs  = items.reduce((s, i) => s + i.hrs, 0);
    const MOSTRAR   = 10;
    const mostrar   = items.slice(0, MOSTRAR);
    const resto     = items.length - mostrar.length;
    const maxDesc   = 44;

    const lineas = mostrar.map(i => {
      const cod  = i.codigo.padEnd(15);
      const desc = (i.desc.length > maxDesc ? i.desc.substring(0, maxDesc) + '…' : i.desc).padEnd(maxDesc + 1);
      const hrs  = `${i.hrs}h`.padStart(5);
      return `${cod}  ${desc}  ${hrs}`;
    });

    if (resto > 0) {
      lineas.push(`  … y ${resto} trabajo(s) más`);
    }
    lineas.push('─'.repeat(68));
    lineas.push(`Total estimado: ${totalHrs}h  |  ${items.length} work order(s)`);
    lineas.push('');
    lineas.push('  ▶  Click para ver detalle completo');
    return lineas.join('\n');
  }

  verDetalleTrabajos(row: ResumenGerencia): void {
    const items  = this.getTrabajosDeMesRaw(row);
    const titulo = `${row.unidadTrabajo}  ·  ${this.getNombreMes(row.mes)} ${row.anio}`;
    this.dialog.open(TrabajosDetalleDialogComponent, {
      data:       { titulo, items },
      width:      '92vw',
      maxWidth:   '1100px',
      height:     '82vh',
      panelClass: 'trabajos-dialog-panel',
    });
  }

  // ── Tooltip personas ──────────────────────────────────────────
  getPersonasDeUnidad(row: ResumenGerencia): Personal[] {
    const ger = (row.gerencia     ?? '').toLowerCase();
    const uni = (row.unidadTrabajo ?? '').toLowerCase();
    return this.personalList.filter(p =>
      (p.gerencia ?? '').toLowerCase() === ger &&
      ((p.cargo  ?? '').toLowerCase() === uni ||
       (p.cargo2 ?? '').toLowerCase() === uni) &&
      (p.estado ?? '').toUpperCase() === 'ACTIVO'
    );
  }

  getPersonasTooltip(row: ResumenGerencia): string {
    const personas = this.getPersonasDeUnidad(row);
    if (!personas.length) return 'Sin personas registradas';
    return personas.map(p => `• ${p.nombre} ${p.apellido}`).join('\n');
  }
}
