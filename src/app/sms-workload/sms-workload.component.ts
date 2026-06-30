import { Component, OnInit } from '@angular/core';
import { CommonModule, DecimalPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';

import {
  SmsWorkloadService,
  WorkloadSummary,
  SectionWorkload,
} from '../services/sms-workload.service';

@Component({
  selector: 'app-sms-workload',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    MatCardModule, MatFormFieldModule, MatInputModule, MatSelectModule,
    MatButtonModule, MatIconModule, MatButtonToggleModule,
    MatProgressSpinnerModule, MatDividerModule, MatTooltipModule,
  ],
  providers: [DecimalPipe, DatePipe],
  templateUrl: './sms-workload.component.html',
  styleUrl: './sms-workload.component.css',
})
export class SmsWorkloadComponent implements OnInit {

  // ── Filtros ────────────────────────────────────────────────────────
  filtroGerencia = '';
  filtroInicio   = '';
  filtroFin      = '';
  viewMode: 'monthly' | 'quarterly' = 'monthly';
  filtroEstado   = '';

  // ── Estado ────────────────────────────────────────────────────────
  data: WorkloadSummary | null = null;
  gerencias: string[]          = [];
  meses: { value: string; label: string }[] = [];
  loading   = false;
  errorMsg  = '';
  now       = new Date();

  // ── Ordenación de tabla ───────────────────────────────────────────
  sortField = 'scheduledHours';
  sortAsc   = false;

  constructor(private svc: SmsWorkloadService) {}

  ngOnInit(): void {
    const nombres = ['Enero','Febrero','Marzo','Abril','Mayo','Junio',
                     'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
    const hoy = new Date();
    for (let i = 0; i < 24; i++) {
      const d  = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
      const yy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      this.meses.push({ value: `${yy}-${mm}`, label: `${nombres[d.getMonth()]} ${yy}` });
    }
    this.filtroInicio = this.meses[0].value;
    this.filtroFin    = this.filtroInicio;
    this.svc.getGerencias().subscribe({ next: g => this.gerencias = g, error: () => {} });
  }

  consultar(): void {
    const fin = this.viewMode === 'monthly' ? this.filtroInicio : this.filtroFin;
    this.loading  = true;
    this.errorMsg = '';
    this.svc.getWorkload(this.filtroInicio, fin, this.filtroGerencia).subscribe({
      next:  d  => { this.data = d; this.loading = false; this.now = new Date(); },
      error: err => {
        this.errorMsg = err?.error?.message ?? 'Error al cargar los datos de carga de trabajo';
        this.loading  = false;
      },
    });
  }

  onViewModeChange(): void {
    if (this.viewMode === 'quarterly') {
      const [y, m] = this.filtroInicio.split('-').map(Number);
      const em = m + 2;
      const ey = em > 12 ? y + 1 : y;
      this.filtroFin = `${ey}-${String(em > 12 ? em - 12 : em).padStart(2, '0')}`;
    } else {
      this.filtroFin = this.filtroInicio;
    }
  }

  exportarPDF(): void {
    window.print();
  }

  // ── Computed ───────────────────────────────────────────────────────
  get seccionesFiltradas(): SectionWorkload[] {
    let secs = this.data?.sections ?? [];
    if (this.filtroEstado) secs = secs.filter(s => s.status === this.filtroEstado);
    return [...secs].sort((a, b) => {
      const va = (a as any)[this.sortField];
      const vb = (b as any)[this.sortField];
      if (typeof va === 'string') return this.sortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
      return this.sortAsc ? va - vb : vb - va;
    });
  }

  get complianceIcon(): string {
    if (this.data?.complianceStatus === 'WITHIN_LIMIT') return 'check_circle';
    if (this.data?.complianceStatus === 'WARNING')      return 'warning';
    return 'dangerous';
  }

  get complianceLabel(): string {
    if (this.data?.complianceStatus === 'WITHIN_LIMIT') return 'DENTRO DEL LÍMITE ACEPTABLE';
    if (this.data?.complianceStatus === 'WARNING')      return 'ADVERTENCIA DE SOBRECARGA';
    return 'SOBRECARGA IDENTIFICADA';
  }

  // ── Helpers de tabla ──────────────────────────────────────────────
  sortBy(field: string): void {
    if (this.sortField === field) this.sortAsc = !this.sortAsc;
    else { this.sortField = field; this.sortAsc = false; }
  }

  sortIcon(field: string): string {
    if (this.sortField !== field) return 'unfold_more';
    return this.sortAsc ? 'expand_less' : 'expand_more';
  }

  statusIcon(s: string): string {
    if (s === 'WITHIN_LIMIT') return 'check_circle';
    if (s === 'WARNING')      return 'warning';
    return 'dangerous';
  }

  statusLabel(s: string): string {
    if (s === 'WITHIN_LIMIT') return 'Dentro del límite';
    if (s === 'WARNING')      return 'Advertencia';
    return 'Sobrecarga';
  }

  statusClass(s: string): string {
    return s?.toLowerCase().replace('_', '-') ?? '';
  }

  min100(v: number): number { return Math.min(v, 100); }

  hasWarnings(): boolean {
    return (this.data?.sections ?? []).some(s => s.status !== 'WITHIN_LIMIT');
  }
}
