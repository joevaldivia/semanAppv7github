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
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatDividerModule } from '@angular/material/divider';
import { MatTabsModule } from '@angular/material/tabs';
import { MatProgressBarModule } from '@angular/material/progress-bar';

import { HorasHombre } from '../../models/horashombre';
import { HorashombreService } from '../../services/horashombre.service';
import { PersonalService } from '../../personal/personal.service';
import { Personal } from '../../personal/personal';

// ── Interfaces ────────────────────────────────────────────────────────────────

export interface FatigaIndicador {
  fri: number;
  porcentajeCarga: number;
  nivel: 'Normal' | 'Precaución' | 'Alerta' | 'Crítico';
  clase: string;
  icono: string;
  descripcion: string;
}

export interface ResumenTecnico {
  personaMro: string;
  workshop: string;
  totalRegistros: number;
  totalWOs: number;
  horasProgramadas: number;
  horasReales: number;
  horasDisponibles: number;
  fatiga: FatigaIndicador;
}

// ── Constantes estándar MRO ───────────────────────────────────────────────────
// Referencia: EASA Part-145 AMC/GM, IATA FRMS Implementation Guide (4ª ed.),
//             ICAO Doc 9966 – Fatigue Risk Management Systems Manual.
const HORAS_DIA_NORMAL    = 8;   // horas laborales por jornada estándar
const HORAS_SEMANA_NORMAL = 40;  // horas semanales estándar

@Component({
  selector: 'app-reporte-detallado-hh',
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
    MatFormFieldModule,
    MatSelectModule,
    MatDividerModule,
    MatTabsModule,
    MatProgressBarModule,
  ],
  templateUrl: './reporte-detallado-hh.component.html',
  styleUrl: './reporte-detallado-hh.component.css',
})
export class ReporteDetalladoHhComponent implements OnInit {

  // ── Constantes expuestas al template ─────────────────────────────────────
  readonly HORAS_DIA_NORMAL    = HORAS_DIA_NORMAL;
  readonly HORAS_SEMANA_NORMAL = HORAS_SEMANA_NORMAL;

  // ── Estado ────────────────────────────────────────────────────────────────
  private allData:     HorasHombre[] = [];
  private personalList: Personal[]   = [];

  dataSourceDetalle = new MatTableDataSource<HorasHombre>([]);
  resumenTecnicos: ResumenTecnico[] = [];

  // Lista enriquecida para el dropdown de Técnico: { id, display }
  tecnicosConNombre: { id: string; display: string }[] = [];

  selectedMes:       number | null = null;
  selectedAnio:      number | null = null;
  selectedTecnico:   string = '';
  selectedWorkOrder: string = '';
  selectedWorkshop:  string = '';

  cargando = false;

  // ── Columnas ──────────────────────────────────────────────────────────────
  displayedColumnsDetalle = [
    'personaMro', 'workshop', 'codigoTarea', 'descTrabajo',
    'fechaTrabajo', 'estadoTarea',
    'horasProgramadas', 'horasReales', 'desviacionHoras', 'fatigaRow',
  ];

  displayedColumnsResumen = [
    'personaMro', 'workshop', 'totalRegistros', 'totalWOs',
    'horasDisponibles', 'horasProgramadas', 'horasReales',
    'porcentajeCarga', 'fatiga',
  ];

  // ── Catálogo de meses ─────────────────────────────────────────────────────
  meses = [
    { valor: 1,  nombre: 'Enero' },   { valor: 2,  nombre: 'Febrero' },
    { valor: 3,  nombre: 'Marzo' },   { valor: 4,  nombre: 'Abril' },
    { valor: 5,  nombre: 'Mayo' },    { valor: 6,  nombre: 'Junio' },
    { valor: 7,  nombre: 'Julio' },   { valor: 8,  nombre: 'Agosto' },
    { valor: 9,  nombre: 'Septiembre' }, { valor: 10, nombre: 'Octubre' },
    { valor: 11, nombre: 'Noviembre' },  { valor: 12, nombre: 'Diciembre' },
  ];

  // ── Getters dinámicos ─────────────────────────────────────────────────────
  get anios(): number[] {
    const years = new Set(
      this.allData
        .map(r => new Date(r.fechaTrabajo).getFullYear())
        .filter(y => !isNaN(y))
    );
    return Array.from(years).sort((a, b) => b - a);
  }

  get workOrders(): string[] {
    return [...new Set(this.allData.map(r => r.codigoTarea).filter(Boolean))].sort();
  }

  get workshops(): string[] {
    return [...new Set(this.allData.map(r => r.workshop).filter(Boolean))].sort();
  }

  get filtroActivo(): boolean {
    return this.selectedMes !== null || this.selectedAnio !== null
        || !!this.selectedTecnico   || !!this.selectedWorkOrder
        || !!this.selectedWorkshop;
  }

  // ── KPIs ──────────────────────────────────────────────────────────────────
  get kpiTotalRegistros():  number { return this.dataSourceDetalle.data.length; }
  get kpiTotalTecnicos():   number { return this.resumenTecnicos.length; }
  get kpiTotalHorasReales(): number {
    return this.dataSourceDetalle.data.reduce((s, r) => s + (r.horasReales ?? 0), 0);
  }
  get kpiTecnicosEnAlerta(): number {
    return this.resumenTecnicos.filter(
      t => t.fatiga.nivel === 'Alerta' || t.fatiga.nivel === 'Crítico'
    ).length;
  }

  // ── Constructor ───────────────────────────────────────────────────────────
  constructor(
    private horashombreService: HorashombreService,
    private personalService: PersonalService,
  ) {}

  ngOnInit(): void { this.reloadData(); }

  reloadData(): void {
    this.cargando = true;
    forkJoin({
      hh:       this.horashombreService.getHorasHombreList(),
      personal: this.personalService.getPersonalList(),
    }).subscribe({
      next: ({ hh, personal }) => {
        this.allData      = hh;
        this.personalList = personal;
        this.buildTecnicosConNombre();
        this.applyFilter();
        this.cargando = false;
      },
      error: err => {
        console.error('Error cargando datos:', err);
        this.cargando = false;
      },
    });
  }

  private buildTecnicosConNombre(): void {
    const idsUnicos = [...new Set(
      this.allData.map(r => r.personaMro).filter(Boolean)
    )].sort((a, b) => Number(a) - Number(b));

    this.tecnicosConNombre = idsUnicos.map(id => {
      const p = this.personalList.find(x => String(x.id) === id);
      const nombre = p ? `${p.nombre} ${p.apellido}` : '—';
      return { id, display: `${id} — ${nombre}` };
    });
  }

  applyFilter(): void {
    let filtered = [...this.allData];

    if (this.selectedAnio !== null) {
      filtered = filtered.filter(
        r => new Date(r.fechaTrabajo).getFullYear() === this.selectedAnio
      );
    }
    if (this.selectedMes !== null) {
      filtered = filtered.filter(
        r => new Date(r.fechaTrabajo).getMonth() + 1 === this.selectedMes
      );
    }
    if (this.selectedTecnico) {
      filtered = filtered.filter(r => r.personaMro === this.selectedTecnico);
    }
    if (this.selectedWorkOrder) {
      filtered = filtered.filter(r => r.codigoTarea === this.selectedWorkOrder);
    }
    if (this.selectedWorkshop) {
      filtered = filtered.filter(r => r.workshop === this.selectedWorkshop);
    }

    this.dataSourceDetalle.data = filtered;
    this.calcularResumenTecnicos(filtered);
  }

  clearFilter(): void {
    this.selectedMes       = null;
    this.selectedAnio      = null;
    this.selectedTecnico   = '';
    this.selectedWorkOrder = '';
    this.selectedWorkshop  = '';
    this.applyFilter();
  }

  // ── Resumen por técnico ───────────────────────────────────────────────────
  private calcularResumenTecnicos(data: HorasHombre[]): void {
    const mapa = new Map<string, HorasHombre[]>();
    for (const r of data) {
      const key = r.personaMro ?? 'Sin técnico';
      if (!mapa.has(key)) mapa.set(key, []);
      mapa.get(key)!.push(r);
    }

    const horasDisponibles = this.calcularHorasDisponibles();

    this.resumenTecnicos = Array.from(mapa.entries())
      .map(([tecnico, registros]) => {
        const horasProgramadas = registros.reduce((s, r) => s + (r.horasProgramadas ?? 0), 0);
        const horasReales      = registros.reduce((s, r) => s + (r.horasReales      ?? 0), 0);
        const totalWOs         = new Set(registros.map(r => r.codigoTarea).filter(Boolean)).size;

        return {
          personaMro: tecnico,
          workshop: registros[0]?.workshop ?? '',
          totalRegistros: registros.length,
          totalWOs,
          horasProgramadas,
          horasReales,
          horasDisponibles,
          fatiga: this.calcularFRI(horasReales, horasDisponibles),
        };
      })
      .sort((a, b) => b.fatiga.fri - a.fatiga.fri);
  }

  // ── ─────────────────────────────────────────────────────────────────────────
  // PUNTO DE EXTENSIÓN: calcularHorasDisponibles
  //
  // Calcula las horas disponibles para el período seleccionado.
  // Estándar base: 40 h/semana, 8 h/día (EASA Part-145 / IATA FRMS / ICAO Doc 9966).
  //
  //  • Mes + Año  → cuenta días hábiles reales (lun-vie) del mes.
  //  • Solo Año   → 250 días hábiles × 8 h = 2 000 h/año.
  //  • Sin filtro → 22 días hábiles × 8 h = 176 h (mes promedio).
  //
  // Modifica este método para incorporar:
  //   - Feriados locales de Perú (u otro país).
  //   - Turnos extendidos o rotativos de tu operación.
  //   - Días de capacitación o licencias contractuales.
  // ─────────────────────────────────────────────────────────────────────────────
  calcularHorasDisponibles(): number {
    if (this.selectedMes !== null && this.selectedAnio !== null) {
      const diasHabiles = this.contarDiasHabiles(this.selectedAnio, this.selectedMes);
      return diasHabiles * HORAS_DIA_NORMAL;
    }
    if (this.selectedAnio !== null) {
      return 250 * HORAS_DIA_NORMAL;   // ~250 días hábiles estándar al año
    }
    return 22 * HORAS_DIA_NORMAL;      // mes promedio sin filtro
  }

  // Cuenta días hábiles (lun-vie) del mes. Extiéndelo para descontar feriados.
  private contarDiasHabiles(anio: number, mes: number): number {
    const ultimo = new Date(anio, mes, 0).getDate();
    let dias = 0;
    for (let d = 1; d <= ultimo; d++) {
      const dow = new Date(anio, mes - 1, d).getDay();
      if (dow !== 0 && dow !== 6) dias++;
    }
    return dias;
  }

  // ── ─────────────────────────────────────────────────────────────────────────
  // PUNTO DE EXTENSIÓN: calcularFRI
  //
  // Calcula el Índice de Riesgo de Fatiga (FRI — Fatigue Risk Index).
  //
  // Referencia estándar MRO internacional:
  //   • EASA Part-145 AMC/GM — Fatigue Risk Management (FRM) para AMO
  //   • IATA Fatigue Risk Management System (FRMS) Implementation Guide, 4ª ed.
  //   • ICAO Document 9966 — Fatigue Risk Management Systems Manual, 2ª ed.
  //   • FAA Advisory Circular 120-115 — FRMS for Aviation Safety
  //
  // Fórmula:  FRI = Horas Reales Trabajadas / Horas Disponibles en el período
  //
  // Umbrales predeterminados (modificables según convenio o regulación local):
  //   Normal     : FRI ≤ 1.00  →   ≤ 100 % — dentro de capacidad estándar
  //   Precaución : FRI ≤ 1.10  → 101-110 % — pequeño exceso, monitorear
  //   Alerta     : FRI ≤ 1.25  → 111-125 % — sobrecarga significativa
  //   Crítico    : FRI  > 1.25  →  > 125 % — riesgo de seguridad, intervenir
  //
  // Para modificar los umbrales cambia los valores 1.00 / 1.10 / 1.25 abajo.
  // ─────────────────────────────────────────────────────────────────────────────
  calcularFRI(horasReales: number, horasDisponibles: number): FatigaIndicador {
    if (!horasDisponibles || horasDisponibles <= 0) {
      return {
        fri: 0, porcentajeCarga: 0, nivel: 'Normal',
        clase: 'fatiga-normal', icono: 'check_circle',
        descripcion: 'Sin datos suficientes para calcular',
      };
    }

    const fri             = horasReales / horasDisponibles;
    const porcentajeCarga = fri * 100;

    if (fri <= 1.00) return {
      fri, porcentajeCarga, nivel: 'Normal',
      clase: 'fatiga-normal', icono: 'check_circle',
      descripcion: `Carga dentro de capacidad normal (${porcentajeCarga.toFixed(1)}% de ${horasDisponibles}h disponibles)`,
    };
    if (fri <= 1.10) return {
      fri, porcentajeCarga, nivel: 'Precaución',
      clase: 'fatiga-precaucion', icono: 'warning',
      descripcion: `Leve exceso de horas — monitorear (${porcentajeCarga.toFixed(1)}% de ${horasDisponibles}h disponibles)`,
    };
    if (fri <= 1.25) return {
      fri, porcentajeCarga, nivel: 'Alerta',
      clase: 'fatiga-alerta', icono: 'error_outline',
      descripcion: `Sobrecarga significativa — revisar asignación (${porcentajeCarga.toFixed(1)}% de ${horasDisponibles}h disponibles)`,
    };
    return {
      fri, porcentajeCarga, nivel: 'Crítico',
      clase: 'fatiga-critico', icono: 'dangerous',
      descripcion: `FATIGA SEVERA — riesgo de seguridad MRO (${porcentajeCarga.toFixed(1)}% de ${horasDisponibles}h disponibles)`,
    };
  }

  // ── Helpers de presentación ───────────────────────────────────────────────
  getStatusClass(estado: string): string {
    const e = (estado ?? '').toLowerCase();
    if (e === 'completado' || e === 'finalizado')  return 'chip-active';
    if (e === 'pendiente')                          return 'chip-pending';
    if (e === 'en progreso' || e === 'en proceso')  return 'chip-progress';
    if (e === 'cancelado')                          return 'chip-inactive';
    return 'chip-default';
  }

  getDesvClass(desv: number): string {
    if (desv == null) return 'num-neutral';
    if (desv > 0) return 'num-negative';
    if (desv < 0) return 'num-positive';
    return 'num-neutral';
  }

  getProgressColor(fri: number): 'primary' | 'accent' | 'warn' {
    if (fri <= 1.00) return 'primary';
    if (fri <= 1.10) return 'accent';
    return 'warn';
  }

  getNombreMes(mesNum: number | null): string {
    if (!mesNum) return '';
    return this.meses.find(m => m.valor === mesNum)?.nombre ?? '';
  }
}
