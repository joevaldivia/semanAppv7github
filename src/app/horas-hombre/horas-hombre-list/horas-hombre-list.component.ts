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
import { MatInputModule } from '@angular/material/input';

import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';

import { HorasHombre } from '../../models/horashombre';
import { HorashombreService } from '../../services/horashombre.service';
import { Personal } from '../../personal/personal';
import { PersonalService } from '../../personal/personal.service';
import { GerenciaSemansac } from '../../models/gerencia-semansac';
import { GerenciaSemansacService } from '../../services/gerencia-semansac.service';
import { SeccionGerencia } from '../../models/seccion-gerencia';
import { SeccionGerenciaService } from '../../services/seccion-gerencia.service';
import { AuthService } from '../../services/auth.service';
import { forkJoin } from 'rxjs';


@Component({
  selector: 'app-horas-hombre-list',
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
    MatInputModule,
    DragDropModule,
  ],
  templateUrl: './horas-hombre-list.component.html',
  styleUrl: './horas-hombre-list.component.css'
})
export class HorasHombreListComponent implements OnInit {

  // ── Datos ─────────────────────────────────────────────────
  private allData: HorasHombre[] = [];
  private personalList: Personal[] = [];
  dataSource: HorasHombre[] = [];

  // ── Opciones de filtros ───────────────────────────────────
  workshopOptions:  string[] = [];
  estadoOptions:    string[] = [];
  gerencias:        GerenciaSemansac[] = [];
  private allSecciones: SeccionGerencia[] = [];

  // ── Control de carga ──────────────────────────────────────
  hasBuscado = false;

  // ── Control de acceso ─────────────────────────────────────
  private currentPersonalId: string | null = null;
  private currentUserId:     string | null = null;
  get noPersonalFound(): boolean {
    return !this.isAdmin && !this.loading
           && this.currentPersonalId === null && this.currentUserId === null;
  }

  // ── Valores activos de filtros ────────────────────────────
  filtroWorkshop   = '';
  filtroGerencia   = '';
  filtroPersona    = '';
  filtroEstado     = '';
  filtroFechaDesde = '';
  filtroFechaHasta = '';
  filtroBusqueda   = '';

  loading        = false;
  loadingAuxData = false;

  displayedColumns = [
    'drag', 'codigoTarea', 'personaMro', 'descTrabajo', 'workshop',
    'estadoTarea', 'fechaRegistro', 'fechaTrabajo',
    'horasProgramadas', 'horasReales', 'desviacionHoras', 'acciones'
  ];

  constructor(
    private horashombreService: HorashombreService,
    private personalService: PersonalService,
    private gerenciaService: GerenciaSemansacService,
    private seccionService: SeccionGerenciaService,
    private authService: AuthService
  ) {}

  get isAdmin():   boolean { return this.authService.isAdmin(); }
  get isGerente(): boolean { return this.authService.isGerente(); }

  // ── Init: solo datos auxiliares, NO horas-hombre ─────────
  ngOnInit(): void {
    this.loadingAuxData = true;
    forkJoin({
      personal:  this.personalService.getPersonalList(),
      gerencias: this.gerenciaService.getAll(),
      secciones: this.seccionService.getAll()
    }).subscribe({
      next: ({ personal, gerencias, secciones }) => {
        this.personalList = personal;
        this.gerencias    = gerencias.filter(g => g.activo !== false);
        this.allSecciones = secciones;

        if (!this.isAdmin) {
          const storedUser = this.authService.getStoredUser();
          const userDni  = storedUser?.dni || '';
          this.currentUserId = storedUser?.id ? String(storedUser.id) : null;
          const p = userDni
            ? personal.find((x: Personal) => x.dni === userDni)
            : null;
          this.currentPersonalId = p ? String(p.id) : null;
          if (this.isGerente && !this.authService.getGerenteGerencia() && p?.gerencia) {
            this.authService.setGerenteGerencia(p.gerencia);
          }
        }

        this.buildFilterOptions();
        this.loadingAuxData = false;
      },
      error: err => {
        console.error(err);
        this.loadingAuxData = false;
      }
    });
  }

  // ── Personas disponibles según gerencia seleccionada ─────
  get personasParaFiltro(): Personal[] {
    const lista = this.filtroGerencia
      ? this.personalList.filter(p => p.gerencia === this.filtroGerencia)
      : this.personalList;
    return lista.slice().sort((a, b) =>
      (a.apellido + ' ' + a.nombre).localeCompare(b.apellido + ' ' + b.nombre)
    );
  }

  // ── Al cambiar gerencia, resetear persona ─────────────────
  onGerenciaChange(): void {
    this.filtroPersona = '';
    if (this.hasBuscado) this.applyFilter();
  }

  // ── Buscar: carga datos frescos desde API ─────────────────
  buscar(): void {
    this.loading = true;
    this.horashombreService.getHorasHombreList().subscribe({
      next: (data: HorasHombre[]) => {
        this.allData      = data;
        this.hasBuscado   = true;
        this.estadoOptions = [
          ...new Set(data.map((r: HorasHombre) => r.estadoTarea).filter((e: string | null | undefined): e is string => !!e))
        ].sort();
        this.applyFilter();
        this.loading = false;
      },
      error: err => { console.error(err); this.loading = false; }
    });
  }

  // ── Construye listas de opciones ──────────────────────────
  private buildFilterOptions(): void {
    this.workshopOptions = [
      ...new Set(
        this.allSecciones
          .map(s => s.workshop)
          .filter((w): w is string => !!w && w.trim() !== '')
      )
    ].sort();
  }

  // ── Nombre para tabla y selector ─────────────────────────
  getPersonaLabel(idStr: string): string {
    const id = parseInt(idStr, 10);
    const p  = this.personalList.find(x => x.id === id);
    return p ? `${p.nombre} ${p.apellido}` : `ID ${idStr}`;
  }

  getPersonaOptionLabel(p: Personal): string {
    return `${p.id} — ${p.apellido}, ${p.nombre}`;
  }

  readonly LIMITE_MES = 192;
  readonly LIMITE_SEM = 48;

  get filtroActivo(): boolean {
    return !!(this.filtroWorkshop || this.filtroGerencia || this.filtroPersona ||
              this.filtroEstado || this.filtroFechaDesde ||
              this.filtroFechaHasta || this.filtroBusqueda);
  }

  get mesActualLabel(): string {
    const s = new Date().toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  get personaUnicaFiltradaId(): string | null {
    const ids = [...new Set(this.dataSource.map(r => String(r.personaMro)).filter(x => !!x))];
    return ids.length === 1 ? ids[0] : null;
  }

  get nombrePersonaFiltrada(): string {
    const id = this.personaUnicaFiltradaId;
    return id ? this.getPersonaLabel(id) : '';
  }

  get horasMesPersona(): number {
    const id = this.personaUnicaFiltradaId;
    if (!id) return 0;
    const now = new Date();
    const inicio = new Date(now.getFullYear(), now.getMonth(), 1);
    const fin    = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    return this.allData
      .filter(r => String(r.personaMro) === id)
      .filter(r => { const d = new Date(r.fechaTrabajo); return d >= inicio && d <= fin; })
      .reduce((s, r) => s + (Number(r.horasReales) || 0), 0);
  }

  get horasSemanalesPersona(): number {
    const id = this.personaUnicaFiltradaId;
    if (!id) return 0;
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    const lunes = new Date(hoy);
    lunes.setDate(hoy.getDate() - ((hoy.getDay() + 6) % 7));
    const domingo = new Date(lunes);
    domingo.setDate(lunes.getDate() + 6);
    domingo.setHours(23, 59, 59);
    return this.allData
      .filter(r => String(r.personaMro) === id)
      .filter(r => { const d = new Date(r.fechaTrabajo); return d >= lunes && d <= domingo; })
      .reduce((s, r) => s + (Number(r.horasReales) || 0), 0);
  }

  get pctMes(): number { return Math.min((this.horasMesPersona / this.LIMITE_MES) * 100, 100); }
  get pctSem(): number { return Math.min((this.horasSemanalesPersona / this.LIMITE_SEM) * 100, 100); }

  get nivelMes(): 'ok' | 'warn' | 'critical' {
    const pct = (this.horasMesPersona / this.LIMITE_MES) * 100;
    if (pct > 100) return 'critical';
    if (pct >= 75) return 'warn';
    return 'ok';
  }

  get nivelSem(): 'ok' | 'warn' | 'critical' {
    const pct = (this.horasSemanalesPersona / this.LIMITE_SEM) * 100;
    if (pct > 100) return 'critical';
    if (pct >= 75) return 'warn';
    return 'ok';
  }

  // ── Filtrado en memoria (sin nueva llamada a API) ─────────
  applyFilter(): void {
    if (!this.hasBuscado) return;

    let result = [...this.allData];

    if (!this.isAdmin) {
      if (this.isGerente) {
        const gerencia = this.authService.getGerenteGerencia();
        if (gerencia) {
          const idsGerencia = new Set(
            this.personalList
              .filter(p => p.gerencia === gerencia)
              .map(p => String(p.id))
          );
          result = result.filter(r => idsGerencia.has(String(r.personaMro)));
        } else {
          result = [];
        }
      } else {
        const pid = this.currentPersonalId;
        const uid = this.currentUserId;
        if (pid || uid) {
          result = result.filter(r => {
            const v = String(r.personaMro);
            return (pid && v === pid) || (uid && v === uid);
          });
        } else {
          result = [];
        }
      }
    }

    if (this.filtroWorkshop) {
      result = result.filter(r => r.workshop === this.filtroWorkshop);
    }
    if (this.filtroGerencia) {
      result = result.filter(r => {
        const p = this.personalList.find(x => x.id === parseInt(String(r.personaMro), 10));
        return p?.gerencia === this.filtroGerencia;
      });
    }
    if (this.filtroPersona) {
      result = result.filter(r => String(r.personaMro) === this.filtroPersona);
    }
    if (this.filtroEstado) {
      result = result.filter(r =>
        (r.estadoTarea || '').toLowerCase() === this.filtroEstado.toLowerCase());
    }
    if (this.filtroFechaDesde) {
      const desde = new Date(this.filtroFechaDesde + 'T00:00:00');
      result = result.filter(r => new Date(r.fechaTrabajo) >= desde);
    }
    if (this.filtroFechaHasta) {
      const hasta = new Date(this.filtroFechaHasta + 'T23:59:59');
      result = result.filter(r => new Date(r.fechaTrabajo) <= hasta);
    }
    if (this.filtroBusqueda) {
      const q = this.filtroBusqueda.trim().toLowerCase();
      result = result.filter(r =>
        (r.codigoTarea || '').toLowerCase().includes(q) ||
        (r.descTrabajo || '').toLowerCase().includes(q) ||
        this.getPersonaLabel(String(r.personaMro)).toLowerCase().includes(q)
      );
    }

    this.dataSource = result;
  }

  clearFilter(): void {
    this.filtroWorkshop = this.filtroGerencia = this.filtroPersona = this.filtroEstado = '';
    this.filtroFechaDesde = this.filtroFechaHasta = this.filtroBusqueda = '';
    this.hasBuscado  = false;
    this.dataSource  = [];
    this.allData     = [];
  }

  // ── CRUD ──────────────────────────────────────────────────
  reloadData(): void {
    if (this.hasBuscado) this.buscar();
  }

  deleteHorasHombre(id: number): void {
    if (!confirm('¿Eliminar este registro? Esta acción no se puede deshacer.')) return;
    this.horashombreService.deleteHorasHombre(id).subscribe({
      next: () => this.reloadData(),
      error: err => console.error(err)
    });
  }

  drop(event: CdkDragDrop<HorasHombre[]>): void {
    moveItemInArray(this.dataSource, event.previousIndex, event.currentIndex);
    this.dataSource = [...this.dataSource];
  }

  // ── Helper gerencia ───────────────────────────────────────
  getGerenciaCodigo(nombreGerencia: string): string {
    return this.gerencias.find(g => g.nombreGerencia === nombreGerencia)?.codigoGerencia || '';
  }

  // ── CSS helpers ───────────────────────────────────────────
  getStatusClass(estado: string): string {
    const e = (estado || '').toLowerCase();
    if (e.startsWith('complet') || e === 'finalizado') return 'chip-active';
    if (e === 'pendiente')                              return 'chip-pending';
    if (e.includes('progreso') || e.includes('proceso')) return 'chip-progress';
    if (e === 'cancelado' || e === 'retrasada')         return 'chip-inactive';
    return 'chip-default';
  }

  getDesvClass(desv: number): string {
    if (desv == null) return 'num-neutral';
    if (desv > 0)     return 'num-positive';   // ahorro → verde
    if (desv < 0)     return 'num-negative';   // exceso → rojo
    return 'num-neutral';
  }

  private formatTime(t: string | null | undefined): string {
    if (!t) return '—';
    return String(t).substring(0, 5);
  }

  // ── Exportar PDF (SMN FORM 372 — Horas Hombre MRO) ───────
  exportarPdf(): void {
    if (!this.dataSource.length) return;

    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const W  = doc.internal.pageSize.getWidth();
    const H  = doc.internal.pageSize.getHeight();
    const ML = 12;
    const MR = 12;

    // Datos de la persona (si hay un único trabajador filtrado)
    const pid         = this.personaUnicaFiltradaId;
    const persona     = pid ? this.personalList.find(p => String(p.id) === pid) : null;
    const nombreTrab  = persona ? `${persona.apellido}, ${persona.nombre}` : '(Múltiples trabajadores)';
    const gerenciaTrab = persona?.gerencia  || '—';
    const cargoTrab    = persona?.cargo     || '—';
    const dniTrab      = persona?.dni       || (pid ?? '—');

    // Rango de fechas de los registros mostrados
    const fechas = this.dataSource
      .map(r => r.fechaTrabajo ? new Date(r.fechaTrabajo).getTime() : null)
      .filter((f): f is number => f !== null);
    const fDesde = fechas.length ? new Date(Math.min(...fechas)) : null;
    const fHasta = fechas.length ? new Date(Math.max(...fechas)) : null;
    const periodoLabel = fDesde && fHasta
      ? `${fDesde.toLocaleDateString('es-PE', { day:'2-digit', month:'2-digit', year:'numeric' })} — ${fHasta.toLocaleDateString('es-PE', { day:'2-digit', month:'2-digit', year:'numeric' })}`
      : '—';

    // ── Banda superior ───────────────────────────────────────
    doc.setFillColor(142, 0, 0);
    doc.rect(0, 0, W, 8, 'F');

    // ── Título ───────────────────────────────────────────────
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17);
    doc.setTextColor(142, 0, 0);
    doc.text('REGISTRO DE HORAS HOMBRE MRO', W / 2, 18, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100);
    doc.text('SEMANSAC PERÚ S.A.C.  ·  SMN FORM 372  Rev. 0', W / 2, 24, { align: 'center' });

    // ── Gerencia / Cargo (derecha) ───────────────────────────
    const rx = W - MR - 85;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(0);
    doc.text('GERENCIA / Management:', rx, 13);
    doc.setFont('helvetica', 'normal');
    doc.text(gerenciaTrab, rx, 18, { maxWidth: 83 });

    doc.setFont('helvetica', 'bold');
    doc.text('Cargo / Position:', rx, 23);
    doc.setFont('helvetica', 'normal');
    doc.text(cargoTrab, rx, 28, { maxWidth: 83 });

    // ── Período (izquierda) ──────────────────────────────────
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7);
    doc.setTextColor(80);
    doc.text(`Período: ${periodoLabel}`, ML, 28);

    // ── Línea separadora ─────────────────────────────────────
    doc.setDrawColor(142, 0, 0);
    doc.setLineWidth(0.6);
    doc.line(ML, 32, W - MR, 32);

    // ── Bloque persona ───────────────────────────────────────
    doc.setTextColor(0);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('APELLIDOS Y NOMBRES  /  Full Name:', ML, 38);
    doc.setFont('helvetica', 'normal');
    doc.text(nombreTrab, ML + 72, 38);

    doc.setFont('helvetica', 'bold');
    doc.text('DNI  /  I.D.:', W / 2 + 5, 38);
    doc.setFont('helvetica', 'normal');
    doc.text(dniTrab, W / 2 + 28, 38);

    doc.setLineWidth(0.3);
    doc.setDrawColor(150);
    doc.line(ML + 72, 39.5, W / 2 + 2,  39.5);
    doc.line(W / 2 + 28, 39.5, W - MR, 39.5);

    // ── Tabla ────────────────────────────────────────────────
    let nro = 1;
    const rows = this.dataSource.map(r => [
      nro++,
      r.fechaTrabajo
        ? new Date(r.fechaTrabajo).toLocaleDateString('es-PE',
            { day: '2-digit', month: '2-digit', year: 'numeric' })
        : '—',
      r.codigoTarea  || '—',
      r.descTrabajo  || '—',
      r.horasProgramadas != null ? Number(r.horasProgramadas).toFixed(1) : '—',
      this.formatTime(r.horaInicio),
      this.formatTime(r.horaFin),
      r.horasReales  != null ? Number(r.horasReales).toFixed(1) : '—',
      r.desviacionHoras != null
        ? (Number(r.desviacionHoras) > 0 ? '+' : '') + Number(r.desviacionHoras).toFixed(1)
        : '0.0',
      '',   // Firma (se firma manualmente)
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
        fillColor: [142, 0, 0],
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
      alternateRowStyles: { fillColor: [255, 245, 245] },
      didDrawPage: (data) => {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.5);
        doc.setTextColor(120);
        doc.text('SMN FORM 372  Rev. 0  —  SEMANSAC PERÚ S.A.C.', ML, H - 5);
        doc.text(
          `Pág. ${(data as any).pageNumber}  ·  Generado: ${new Date().toLocaleDateString('es-PE')}`,
          W - MR, H - 5, { align: 'right' }
        );
        doc.setTextColor(0);
      },
    });

    // ── Líneas de firma ──────────────────────────────────────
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

    // ── Guardar ──────────────────────────────────────────────
    const nombreArchivo = (persona
      ? `${persona.apellido}_${persona.nombre}`.replace(/\s+/g, '_').toUpperCase()
      : 'REPORTE_HH');
    const hoy = new Date();
    const yyyymmdd = `${hoy.getFullYear()}${String(hoy.getMonth()+1).padStart(2,'0')}${String(hoy.getDate()).padStart(2,'0')}`;
    doc.save(`HH_MRO_${nombreArchivo}_${yyyymmdd}.pdf`);
  }
}
