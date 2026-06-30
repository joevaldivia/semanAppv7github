import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';

export interface TrabajoDetalleItem {
  codigo:   string;
  desc:     string;
  persona:  string;
  fecha:    Date | string;
  hrsProg:  number;
  hrsReal:  number;
  estado:   string;
}

@Component({
  selector: 'app-trabajos-detalle-dialog',
  standalone: true,
  imports: [
    CommonModule, FormsModule, MatDialogModule,
    MatTableModule, MatButtonModule, MatIconModule,
    MatInputModule, MatFormFieldModule,
  ],
  template: `
    <!-- Cabecera -->
    <div class="dlg-header">
      <mat-icon class="dlg-icon">assignment</mat-icon>
      <div class="dlg-title-wrap">
        <span class="dlg-title">Detalle de Trabajos — H. Estimadas</span>
        <span class="dlg-sub">{{ data.titulo }}</span>
      </div>
      <button mat-icon-button (click)="ref.close()" matTooltip="Cerrar">
        <mat-icon>close</mat-icon>
      </button>
    </div>

    <!-- Barra de búsqueda + totales -->
    <div class="dlg-toolbar">
      <mat-form-field appearance="outline" class="dlg-search">
        <mat-label>Buscar</mat-label>
        <mat-icon matPrefix>search</mat-icon>
        <input matInput [(ngModel)]="q" (ngModelChange)="filtrar()"
               placeholder="Código, descripción, persona…">
      </mat-form-field>
      <div class="dlg-totales">
        <span class="dlg-badge">{{ filtrados.length }} registros</span>
        <span class="dlg-badge dlg-badge-teal">{{ totalHrsProg }}h estimadas</span>
        <span class="dlg-badge dlg-badge-amber">{{ totalHrsReal }}h reales</span>
      </div>
    </div>

    <!-- Tabla -->
    <div class="dlg-table-wrap">
      <table mat-table [dataSource]="filtrados" class="dlg-table">

        <ng-container matColumnDef="codigo">
          <th mat-header-cell *matHeaderCellDef>Código Trabajo</th>
          <td mat-cell *matCellDef="let r">
            <code class="codigo-chip">{{ r.codigo || '—' }}</code>
          </td>
        </ng-container>

        <ng-container matColumnDef="desc">
          <th mat-header-cell *matHeaderCellDef>Descripción</th>
          <td mat-cell *matCellDef="let r" class="desc-cell">{{ r.desc || '—' }}</td>
        </ng-container>

        <ng-container matColumnDef="persona">
          <th mat-header-cell *matHeaderCellDef>Persona</th>
          <td mat-cell *matCellDef="let r">{{ r.persona }}</td>
        </ng-container>

        <ng-container matColumnDef="fecha">
          <th mat-header-cell *matHeaderCellDef>Fecha</th>
          <td mat-cell *matCellDef="let r" class="nowrap">{{ r.fecha | date:'dd/MM/yy' }}</td>
        </ng-container>

        <ng-container matColumnDef="hrsProg">
          <th mat-header-cell *matHeaderCellDef class="text-center">H. Prog.</th>
          <td mat-cell *matCellDef="let r" class="text-center">
            <span class="hrs-badge">{{ r.hrsProg }}h</span>
          </td>
        </ng-container>

        <ng-container matColumnDef="hrsReal">
          <th mat-header-cell *matHeaderCellDef class="text-center">H. Real</th>
          <td mat-cell *matCellDef="let r" class="text-center">
            <span class="hrs-badge hrs-real">{{ r.hrsReal }}h</span>
          </td>
        </ng-container>

        <ng-container matColumnDef="estado">
          <th mat-header-cell *matHeaderCellDef>Estado</th>
          <td mat-cell *matCellDef="let r">
            <span class="status-chip" [ngClass]="estadoClass(r.estado)">
              {{ r.estado || '—' }}
            </span>
          </td>
        </ng-container>

        <tr mat-header-row *matHeaderRowDef="cols; sticky: true"></tr>
        <tr mat-row *matRowDef="let row; columns: cols;"></tr>
      </table>

      <div *ngIf="filtrados.length === 0" class="dlg-empty">
        <mat-icon>search_off</mat-icon>
        <p>Sin resultados para "{{ q }}"</p>
      </div>
    </div>

    <!-- Pie -->
    <div class="dlg-footer">
      <button mat-raised-button color="primary" (click)="ref.close()">
        <mat-icon>close</mat-icon> Cerrar
      </button>
    </div>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; height: 100%; overflow: hidden; }

    /* ── Cabecera ─────────────────────────────────────────── */
    .dlg-header {
      display: flex; align-items: center; gap: 12px;
      padding: 14px 20px;
      background: linear-gradient(90deg, #004d40, #00695c);
      color: #fff; flex-shrink: 0;
    }
    .dlg-icon { font-size: 26px; width: 26px; height: 26px; opacity: 0.9; }
    .dlg-title-wrap { flex: 1; display: flex; flex-direction: column; gap: 1px; }
    .dlg-title { font-size: 0.95rem; font-weight: 700; }
    .dlg-sub   { font-size: 0.75rem; opacity: 0.8; }

    /* ── Toolbar ──────────────────────────────────────────── */
    .dlg-toolbar {
      display: flex; align-items: center; gap: 16px; flex-wrap: wrap;
      padding: 10px 20px; background: #f5f5f5;
      border-bottom: 1px solid #e0e0e0; flex-shrink: 0;
    }
    .dlg-search { flex: 1; min-width: 200px; max-width: 340px; }
    .dlg-totales { display: flex; gap: 8px; flex-wrap: wrap; }
    .dlg-badge {
      padding: 4px 12px; border-radius: 12px;
      font-size: 0.78rem; font-weight: 600;
      background: #eeeeee; color: #424242;
    }
    .dlg-badge-teal  { background: #e0f2f1; color: #00695c; }
    .dlg-badge-amber { background: #fff8e1; color: #e65100; }

    /* ── Tabla ────────────────────────────────────────────── */
    .dlg-table-wrap { flex: 1; overflow: auto; }
    .dlg-table { width: 100%; }

    .codigo-chip {
      background: #e8f5e9; color: #2e7d32;
      padding: 2px 8px; border-radius: 4px;
      font-size: 0.78rem; font-family: 'Roboto Mono', monospace;
      white-space: nowrap;
    }
    .desc-cell { max-width: 300px; white-space: normal; font-size: 0.82rem; }
    .nowrap    { white-space: nowrap; }
    .text-center { text-align: center; }

    .hrs-badge {
      background: #e0f2f1; color: #004d40;
      padding: 2px 8px; border-radius: 10px;
      font-size: 0.78rem; font-weight: 600;
    }
    .hrs-real { background: #fff3e0; color: #e65100; }

    /* ── Sin resultados ───────────────────────────────────── */
    .dlg-empty {
      padding: 48px; text-align: center; color: #9e9e9e;
    }
    .dlg-empty mat-icon {
      font-size: 48px; width: 48px; height: 48px;
      color: #bdbdbd; display: block; margin: 0 auto 8px;
    }
    .dlg-empty p { margin: 0; }

    /* ── Pie ──────────────────────────────────────────────── */
    .dlg-footer {
      display: flex; justify-content: flex-end;
      padding: 10px 20px; background: #fafafa;
      border-top: 1px solid #eeeeee; flex-shrink: 0;
    }
  `]
})
export class TrabajosDetalleDialogComponent {

  cols = ['codigo', 'desc', 'persona', 'fecha', 'hrsProg', 'hrsReal', 'estado'];
  q = '';
  filtrados: TrabajoDetalleItem[] = [];

  get totalHrsProg(): number { return this.filtrados.reduce((s, i) => s + i.hrsProg, 0); }
  get totalHrsReal(): number  { return this.filtrados.reduce((s, i) => s + i.hrsReal, 0); }

  constructor(
    public ref: MatDialogRef<TrabajosDetalleDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { titulo: string; items: TrabajoDetalleItem[] }
  ) {
    this.filtrados = [...data.items];
  }

  filtrar(): void {
    const q = this.q.trim().toLowerCase();
    this.filtrados = q
      ? this.data.items.filter(i =>
          i.codigo.toLowerCase().includes(q) ||
          i.desc.toLowerCase().includes(q) ||
          i.persona.toLowerCase().includes(q)
        )
      : [...this.data.items];
  }

  estadoClass(estado: string): string {
    const e = (estado || '').toLowerCase();
    if (e.startsWith('complet') || e === 'finalizado') return 'chip-active';
    if (e === 'pendiente')                              return 'chip-pending';
    if (e.includes('progreso') || e.includes('proceso')) return 'chip-progress';
    if (e === 'cancelado' || e === 'retrasada')         return 'chip-inactive';
    return 'chip-default';
  }
}
