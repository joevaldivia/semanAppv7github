import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatDividerModule } from '@angular/material/divider';
import { MatExpansionModule } from '@angular/material/expansion';

import { ManHoursControl } from '../../models/man-hours-control';
import { ManHoursControlService } from '../../services/man-hours-control.service';
import { AuthService } from '../../services/auth.service';

// ── Límites EASA / SEMANSAC ──────────────────────────────────
const EASA = {
  HORAS_MES:          192,   // h/mes máximo
  HORAS_7DIAS_PROG:   48,    // h en 7 días (programadas)
  HORAS_7DIAS_REAL:   60,    // h en 7 días (reales)
  TURNO_ALERTA:       12,    // h/día alerta
  TURNO_CRITICO:      13,    // h/día crítico
  DIAS_CONSEC_ALERTA: 5,     // días consecutivos alerta
  DIAS_CONSEC_CRITICO:7,     // días consecutivos crítico
  FRI_PRECAUCION:     1.00,
  FRI_ALERTA:         1.10,
  FRI_CRITICO:        1.25,
};

@Component({
  selector: 'app-man-hours-control',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    MatTableModule, MatButtonModule, MatIconModule, MatCardModule,
    MatTooltipModule, MatFormFieldModule, MatSelectModule, MatDividerModule,
    MatExpansionModule,
  ],
  templateUrl: './man-hours-control.component.html',
  styleUrl:    './man-hours-control.component.css'
})
export class ManHoursControlComponent implements OnInit {

  readonly EASA = EASA;

  // ── Estado ────────────────────────────────────────────────
  private allData:  ManHoursControl[] = [];
  dataSource:       ManHoursControl[] = [];
  loading    = false;
  generando  = false;
  mensajeGen = '';
  errorGen   = false;
  isAdmin    = false;
  isGerente  = false;
  private gerenteGerencia = '';

  // ── Filtros ───────────────────────────────────────────────
  filtroAnio    = String(new Date().getFullYear());
  filtroMes     = String(new Date().getMonth() + 1).padStart(2, '0');
  filtroPersona = '';

  personaOptions: Array<{ dni: string; nombre: string }> = [];

  readonly aniosOpts = (() => {
    const y = new Date().getFullYear();
    return [String(y - 2), String(y - 1), String(y)];
  })();

  readonly mesesOpts = [
    { val:'01', label:'Enero' },    { val:'02', label:'Febrero' },
    { val:'03', label:'Marzo' },    { val:'04', label:'Abril' },
    { val:'05', label:'Mayo' },     { val:'06', label:'Junio' },
    { val:'07', label:'Julio' },    { val:'08', label:'Agosto' },
    { val:'09', label:'Septiembre'},{ val:'10', label:'Octubre' },
    { val:'11', label:'Noviembre' },{ val:'12', label:'Diciembre' },
  ];

  displayedColumns = [
    'nroFila', 'fechaTarea', 'tareaWo', 'descripcionTrabajo',
    'horasProgramadas', 'horaInicio', 'horaFin',
    'horasReales', 'diferenciaHoras', 'observaciones'
  ];

  constructor(
    private service: ManHoursControlService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.isAdmin        = this.authService.isAdmin();
    this.isGerente      = this.authService.isGerente();
    this.gerenteGerencia = this.authService.getGerenteGerencia();
    this.cargarDatos();
  }

  cargarDatos(): void {
    this.loading = true;
    this.service.getByPeriodo(this.filtroAnio, this.filtroMes).subscribe({
      next: data => {
        this.allData = data;
        this.buildPersonaOptions();
        this.applyFilter();
        this.loading = false;
      },
      error: err => { console.error(err); this.loading = false; }
    });
  }

  private buildPersonaOptions(): void {
    const map = new Map<string, string>();
    const base = (this.isGerente && this.gerenteGerencia)
      ? this.allData.filter(r => r.gerencia === this.gerenteGerencia)
      : this.allData;
    base.forEach(r => {
      if (r.dni && !map.has(r.dni)) map.set(r.dni, r.nombreCompleto || r.dni);
    });
    this.personaOptions = [...map.entries()]
      .map(([dni, nombre]) => ({ dni, nombre }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre));
  }

  applyFilter(): void {
    let result = (this.isGerente && this.gerenteGerencia)
      ? this.allData.filter(r => r.gerencia === this.gerenteGerencia)
      : [...this.allData];
    if (this.filtroPersona) {
      result = result.filter(r => r.dni === this.filtroPersona);
    }
    this.dataSource = result;
  }

  onPeriodoChange(): void {
    this.filtroPersona = '';
    this.cargarDatos();
  }

  generarReporte(): void {
    this.generando   = true;
    this.mensajeGen  = '';
    this.errorGen    = false;
    this.service.generar(this.filtroAnio, this.filtroMes).subscribe({
      next: (res: any) => {
        this.generando   = false;
        this.mensajeGen  = `${res?.mensaje || 'Reporte generado'} · ${res?.totalFilas || 0} filas`;
        this.errorGen    = false;
        this.cargarDatos();
      },
      error: err => {
        this.generando  = false;
        this.mensajeGen = 'Error al generar: ' + (err?.error?.message || err?.message || 'revise el servidor');
        this.errorGen   = true;
      }
    });
  }

  get periodoLabel(): string {
    const m = this.mesesOpts.find(x => x.val === this.filtroMes);
    return `${m?.label || this.filtroMes} ${this.filtroAnio}`;
  }

  get nombrePersonaSeleccionada(): string {
    return this.personaOptions.find(p => p.dni === this.filtroPersona)?.nombre || '';
  }

  get gerenciaPersona(): string {
    return this.personData[0]?.gerencia || '';
  }

  get tallerPersona(): string {
    return this.personData[0]?.departamentoTaller || '';
  }

  // ── Datos de la persona seleccionada ─────────────────────
  get personData(): ManHoursControl[] {
    return this.filtroPersona
      ? this.allData.filter(r => r.dni === this.filtroPersona)
      : [];
  }

  private getHoursByDate(): Record<string, number> {
    const map: Record<string, number> = {};
    this.personData.forEach(r => {
      const d = r.fechaTarea?.toString().split('T')[0] || '';
      if (d) map[d] = (map[d] || 0) + (Number(r.horasReales) || 0);
    });
    return map;
  }

  // ── Indicadores EASA ─────────────────────────────────────
  get horasRealesPeriodo(): number {
    return this.personData.reduce((s, r) => s + (Number(r.horasReales) || 0), 0);
  }

  get horasProgramadasPeriodo(): number {
    return this.personData.reduce((s, r) => s + (Number(r.horasProgramadas) || 0), 0);
  }

  get diasTrabajados(): number {
    return new Set(
      this.personData.map(r => r.fechaTarea?.toString().split('T')[0]).filter(Boolean)
    ).size;
  }

  get turnoMaxDiario(): number {
    const m = this.getHoursByDate();
    return Object.keys(m).length ? Math.max(...Object.values(m)) : 0;
  }

  get maxHoras7Dias(): number {
    const byDate = this.getHoursByDate();
    const dates  = Object.keys(byDate).sort();
    if (!dates.length) return 0;
    let max = 0;
    for (let i = 0; i < dates.length; i++) {
      let sum = 0;
      for (let j = i; j < dates.length; j++) {
        const diffDays = (new Date(dates[j]).getTime() - new Date(dates[i]).getTime()) / 86400000;
        if (diffDays > 6) break;
        sum += byDate[dates[j]];
      }
      max = Math.max(max, sum);
    }
    return Math.round(max * 100) / 100;
  }

  get diasConsecutivosMax(): number {
    const byDate = this.getHoursByDate();
    const dates  = Object.keys(byDate).sort();
    if (!dates.length) return 0;
    let maxC = 1, curr = 1;
    for (let i = 1; i < dates.length; i++) {
      const diffDays = Math.round(
        (new Date(dates[i]).getTime() - new Date(dates[i - 1]).getTime()) / 86400000
      );
      if (diffDays === 1) { curr++; maxC = Math.max(maxC, curr); }
      else curr = 1;
    }
    return maxC;
  }

  get friPeriodo(): number {
    const disp = this.diasTrabajados * 8;
    return disp ? Math.round((this.horasRealesPeriodo / disp) * 100) / 100 : 0;
  }

  get estadoEasa(): 'conforme' | 'atencion' | 'no-conforme' {
    if (
      this.horasRealesPeriodo > EASA.HORAS_MES     ||
      this.turnoMaxDiario     > EASA.TURNO_CRITICO ||
      this.maxHoras7Dias      > EASA.HORAS_7DIAS_REAL ||
      this.diasConsecutivosMax >= EASA.DIAS_CONSEC_CRITICO ||
      this.friPeriodo         > EASA.FRI_CRITICO
    ) return 'no-conforme';
    if (
      this.horasRealesPeriodo >= EASA.HORAS_MES * 0.75 ||
      this.turnoMaxDiario     >= EASA.TURNO_ALERTA     ||
      this.maxHoras7Dias      >= EASA.HORAS_7DIAS_PROG ||
      this.diasConsecutivosMax >= EASA.DIAS_CONSEC_ALERTA ||
      this.friPeriodo         > EASA.FRI_PRECAUCION
    ) return 'atencion';
    return 'conforme';
  }

  // ── Helpers de nivel ──────────────────────────────────────
  nivelHorasMes(): string {
    const h = this.horasRealesPeriodo;
    if (h > EASA.HORAS_MES)          return 'critical';
    if (h >= EASA.HORAS_MES * 0.75)  return 'warn';
    return 'ok';
  }
  nivelTurnoMax(): string {
    if (this.turnoMaxDiario > EASA.TURNO_CRITICO)  return 'critical';
    if (this.turnoMaxDiario >= EASA.TURNO_ALERTA)  return 'warn';
    return 'ok';
  }
  nivelHoras7Dias(): string {
    if (this.maxHoras7Dias > EASA.HORAS_7DIAS_REAL)  return 'critical';
    if (this.maxHoras7Dias >= EASA.HORAS_7DIAS_PROG) return 'warn';
    return 'ok';
  }
  nivelDiasConsec(): string {
    if (this.diasConsecutivosMax >= EASA.DIAS_CONSEC_CRITICO) return 'critical';
    if (this.diasConsecutivosMax >= EASA.DIAS_CONSEC_ALERTA)  return 'warn';
    return 'ok';
  }
  nivelFri(): string {
    if (this.friPeriodo > EASA.FRI_CRITICO)    return 'critical';
    if (this.friPeriodo > EASA.FRI_ALERTA)     return 'warn';
    if (this.friPeriodo > EASA.FRI_PRECAUCION) return 'caution';
    return 'ok';
  }
  friLabel(): string {
    if (this.friPeriodo > EASA.FRI_CRITICO)    return 'Crítico';
    if (this.friPeriodo > EASA.FRI_ALERTA)     return 'Alerta';
    if (this.friPeriodo > EASA.FRI_PRECAUCION) return 'Precaución';
    return 'Normal';
  }

  // ── Exportar PDF (SMN FORM 372) ──────────────────────────
  exportarPdf(): void {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const W  = doc.internal.pageSize.getWidth();
    const H  = doc.internal.pageSize.getHeight();
    const ML = 12;  // margin left
    const MR = 12;  // margin right

    // ── Línea superior de color ──────────────────────────
    doc.setFillColor(13, 27, 42);
    doc.rect(0, 0, W, 8, 'F');

    // ── Título central ────────────────────────────────────
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17);
    doc.setTextColor(30, 60, 130);
    doc.text('MAN HOURS CONTROL', W / 2, 18, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100);
    doc.text('SEMANSAC PERÚ S.A.C.  ·  SMN FORM 372  Rev. 0  ·  10/JUN/25', W / 2, 24, { align: 'center' });

    // ── Gerencia / Departamento (derecha) ─────────────────
    const rx = W - MR - 85;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(0);
    doc.text('GERENCIA / Management:', rx, 13);
    doc.setFont('helvetica', 'normal');
    doc.text(this.gerenciaPersona || '—', rx, 18, { maxWidth: 83 });

    doc.setFont('helvetica', 'bold');
    doc.text('Departamento/Taller  /  Department/Shop:', rx, 23);
    doc.setFont('helvetica', 'normal');
    doc.text(this.tallerPersona || '—', rx, 28, { maxWidth: 83 });

    // Período (izquierda)
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7);
    doc.setTextColor(80);
    doc.text(`Período: ${this.periodoLabel}`, ML, 28);

    // ── Línea separadora ──────────────────────────────────
    doc.setDrawColor(13, 27, 42);
    doc.setLineWidth(0.6);
    doc.line(ML, 32, W - MR, 32);

    // ── Bloque persona ────────────────────────────────────
    doc.setTextColor(0);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('APELLIDOS Y NOMBRES  /  Full Name:', ML, 38);
    doc.setFont('helvetica', 'normal');
    doc.text(this.nombrePersonaSeleccionada || '—', ML + 72, 38);

    doc.setFont('helvetica', 'bold');
    doc.text('DNI  /  I.D.:', W / 2 + 5, 38);
    doc.setFont('helvetica', 'normal');
    doc.text(this.filtroPersona || '—', W / 2 + 28, 38);

    // Línea subrayado nombre y DNI
    doc.setLineWidth(0.3);
    doc.setDrawColor(150);
    doc.line(ML + 72, 39.5, W / 2 + 2, 39.5);
    doc.line(W / 2 + 28, 39.5, W - MR, 39.5);

    // ── Tabla ─────────────────────────────────────────────
    const rows = this.dataSource.map(r => [
      r.nroFila ?? '',
      r.fechaTarea
        ? new Date(r.fechaTarea).toLocaleDateString('es-PE',
            { day: '2-digit', month: '2-digit', year: 'numeric' })
        : '—',
      r.tareaWo || '—',
      r.descripcionTrabajo || '—',
      r.horasProgramadas != null ? Number(r.horasProgramadas).toFixed(1) : '—',
      this.formatTime(r.horaInicio),
      this.formatTime(r.horaFin),
      r.horasReales != null ? Number(r.horasReales).toFixed(1) : '—',
      r.diferenciaHoras != null
        ? (Number(r.diferenciaHoras) > 0 ? '+' : '') + Number(r.diferenciaHoras).toFixed(1)
        : '0.0',
      '',   // Firma (en blanco — se firma manualmente)
      r.observaciones || '',
    ]);

    autoTable(doc, {
      startY: 44,
      margin: { left: ML, right: MR },
      head: [[
        'N°',
        'Fecha\nDate',
        'Tarea asignada\nN° Orden de trabajo\nTask assigned / W.O N°',
        'Descripción del trabajo\nDescription of the work',
        'Horas\nprogramadas\nScheduled hours',
        'Inicio\n(hh:mm)\nStart',
        'Fin\n(hh:mm)\nEnd',
        'Horas total reales\ntrabajadas\nTotal actual hrs worked',
        'Diferencia\n(Reales – Prog.)\nVariation',
        'Firma\nSignature',
        'Observaciones\nObservations',
      ]],
      body: rows,
      styles: {
        fontSize: 7,
        cellPadding: { top: 2, bottom: 2, left: 1.5, right: 1.5 },
        valign: 'middle',
        lineColor: [200, 200, 200],
        lineWidth: 0.3,
      },
      headStyles: {
        fillColor: [13, 27, 42],
        textColor: 255,
        fontSize: 6.5,
        halign: 'center',
        fontStyle: 'bold',
        valign: 'middle',
        minCellHeight: 14,
      },
      columnStyles: {
        0:  { halign: 'center', cellWidth: 8 },
        1:  { halign: 'center', cellWidth: 20 },
        2:  { cellWidth: 34 },
        3:  { cellWidth: 52 },
        4:  { halign: 'center', cellWidth: 18 },
        5:  { halign: 'center', cellWidth: 15 },
        6:  { halign: 'center', cellWidth: 15 },
        7:  { halign: 'center', cellWidth: 20 },
        8:  { halign: 'center', cellWidth: 18 },
        9:  { halign: 'center', cellWidth: 18 },
        10: { cellWidth: 'auto' },
      },
      alternateRowStyles: { fillColor: [245, 248, 255] },
      didDrawPage: (data) => {
        // Pie de página en cada hoja
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.5);
        doc.setTextColor(120);
        doc.text('SMN FORM 372  Rev. 0  10/JUN/25  —  SEMANSAC PERÚ S.A.C.', ML, H - 5);
        doc.text(
          `Pág. ${(data as any).pageNumber}  ·  Generado: ${new Date().toLocaleDateString('es-PE')}`,
          W - MR, H - 5, { align: 'right' }
        );
        doc.setTextColor(0);
      },
    });

    // ── Líneas de firma debajo de la tabla ────────────────
    const finalY = (doc as any).lastAutoTable?.finalY ?? 150;
    if (finalY + 22 < H - 10) {
      const y = finalY + 14;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setDrawColor(100);
      doc.setLineWidth(0.4);

      doc.line(ML, y, ML + 65, y);
      doc.text('Firma del Trabajador  /  Signature', ML, y + 4);

      doc.line(W / 2 - 32, y, W / 2 + 32, y);
      doc.text('Supervisor MRO  /  MRO Supervisor', W / 2 - 32, y + 4);
    }

    // ── Guardar ───────────────────────────────────────────
    const nombre = (this.nombrePersonaSeleccionada || this.filtroPersona)
      .replace(/\s+/g, '_').toUpperCase();
    doc.save(`MHC_${nombre}_${this.filtroAnio}${this.filtroMes}.pdf`);
  }

  min100(v: number, max: number): number { return Math.min((v / max) * 100, 100); }

  getDifClass(dif: number): string {
    const d = Number(dif) || 0;
    if (d > 0)   return 'dif-negative';
    if (d < 0)   return 'dif-positive';
    return 'dif-neutral';
  }

  formatTime(t: string | null): string {
    if (!t) return '—';
    return String(t).substring(0, 5);
  }
}
