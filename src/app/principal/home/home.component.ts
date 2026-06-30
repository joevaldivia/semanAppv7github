import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Subscription, forkJoin } from 'rxjs';

import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';

import { User, UserService } from '../../services/user.service';
import { UserContextService } from '../../services/user-context.service';
import { Personal } from '../../personal/personal';
import { PersonalService } from '../../personal/personal.service';
import { HorasHombre } from '../../models/horashombre';
import { HorashombreService } from '../../services/horashombre.service';
import { AuthService } from '../../services/auth.service';

interface TrabajoPendiente {
  codigoTarea:  string;
  descTrabajo:  string;
  workshop:     string;
  hProgramadas: number;
  hAcumuladas:  number;
  hPendientes:  number;
  pctAvance:    number;
}

interface DashboardPersona {
  id: number;
  nombre: string;
  apellido: string;
  gerencia: string;
  taller: string;
  horasMes: number;
  fri: number;
  estado: string;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatDividerModule,
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent implements OnInit, OnDestroy {
  usuario: User | null = null;
  nombreCompleto = '';
  dni = '';
  rol = '';

  // ── Trabajos pendientes (usuario no-admin) ────────────────
  pendientesLoading   = false;
  trabajosPendientes: TrabajoPendiente[] = [];

  // ── Dashboard FRI ──────────────────────────────────────────
  dashboardLoading    = false;
  totalActivos        = 0;
  countNormal         = 0;
  countPrecaucion     = 0;
  countAlerta         = 0;
  countCritico        = 0;
  alertasActivas:     DashboardPersona[] = [];
  horasGlobalesMes    = 0;
  horasDisponiblesGlobal = 0;
  mesActualLabel      = '';

  private readonly LIMITE_MES = 192;

  private userSub: Subscription | undefined;

  constructor(
    private userService: UserService,
    private userContextService: UserContextService,
    private personalService: PersonalService,
    private horashombreService: HorashombreService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.userSub = this.userService.currentUser$.subscribe(user => {
      this.usuario = user;
      if (user) {
        this.nombreCompleto = this.userService.getFullName();
        this.dni = user.dni || '';
        this.rol = user.rol || '';
        this.userContextService.refreshCache();
        this.persistUserLocals(user);

        if (this.rol === 'admin' || this.rol === 'gerente') {
          this.cargarDashboard();
        } else {
          this.cargarTrabajosPendientes();
        }
      }
    });
  }

  ngOnDestroy(): void {
    this.userSub?.unsubscribe();
  }

  private persistUserLocals(user: User): void {
    localStorage.setItem('user_dni', user.dni || '');
    localStorage.setItem('user_id', user.id.toString());
    localStorage.setItem('user_nombre', user.nombre);
    localStorage.setItem('user_apellido', user.apellido);
    this.userService.saveUserData('fullInfo', {
      dni: user.dni, nombre: user.nombre,
      apellido: user.apellido, rol: user.rol
    });
  }

  // ── Trabajos pendientes ────────────────────────────────────
  private cargarTrabajosPendientes(): void {
    this.pendientesLoading = true;
    forkJoin({
      personal: this.personalService.getPersonalList(),
      horas:    this.horashombreService.getHorasHombreList()
    }).subscribe({
      next: ({ personal, horas }) => {
        const personalList: Personal[] = personal;
        const miPersonal = personalList.find(p => p.dni === this.dni);
        if (miPersonal) {
          this.calcularPendientes(horas, miPersonal.id);
        }
        this.pendientesLoading = false;
      },
      error: err => { console.error(err); this.pendientesLoading = false; }
    });
  }

  private calcularPendientes(horas: HorasHombre[], miId: number): void {
    const misHoras = horas.filter(h => parseInt(String(h.personaMro), 10) === miId);

    const map = new Map<string, { desc: string; workshop: string; hProg: number; hReal: number }>();

    for (const h of misHoras) {
      const key = (h.codigoTarea || '').trim();
      if (!key) continue;
      const prog = Number(h.horasProgramadas) || 0;
      const real = Number(h.horasReales)      || 0;
      const ex   = map.get(key);
      if (ex) {
        ex.hProg  = Math.max(ex.hProg, prog);
        ex.hReal += real;
      } else {
        map.set(key, { desc: h.descTrabajo || '', workshop: h.workshop || '', hProg: prog, hReal: real });
      }
    }

    const lista: TrabajoPendiente[] = [];
    map.forEach((v, key) => {
      if (v.hProg > 0 && v.hReal < v.hProg) {
        const pct = Math.round((v.hReal / v.hProg) * 100);
        lista.push({
          codigoTarea:  key,
          descTrabajo:  v.desc,
          workshop:     v.workshop,
          hProgramadas: v.hProg,
          hAcumuladas:  v.hReal,
          hPendientes:  Math.round((v.hProg - v.hReal) * 10) / 10,
          pctAvance:    pct
        });
      }
    });

    this.trabajosPendientes = lista.sort((a, b) => b.hPendientes - a.hPendientes);
  }

  getPendienteBarClass(pct: number): string {
    if (pct < 25) return 'pend-bar-low';
    if (pct < 75) return 'pend-bar-mid';
    return 'pend-bar-high';
  }

  // ── Dashboard ──────────────────────────────────────────────
  private cargarDashboard(): void {
    this.dashboardLoading = true;
    const now = new Date();
    const label = now.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
    this.mesActualLabel = label.charAt(0).toUpperCase() + label.slice(1);

    forkJoin({
      personal: this.personalService.getPersonalList(),
      horas:    this.horashombreService.getHorasHombreList()
    }).subscribe({
      next: ({ personal, horas }) => {
        let personalFiltrado = personal;
        if (this.rol === 'gerente') {
          if (!this.authService.getGerenteGerencia()) {
            const yo = personal.find((p: Personal) => p.dni === this.dni);
            if (yo?.gerencia) this.authService.setGerenteGerencia(yo.gerencia);
          }
          const gerencia = this.authService.getGerenteGerencia();
          personalFiltrado = gerencia
            ? personal.filter((p: Personal) => p.gerencia === gerencia)
            : [];
        }
        this.calcularDashboard(personalFiltrado, horas);
        this.dashboardLoading = false;
      },
      error: err => {
        console.error('Dashboard error:', err);
        this.dashboardLoading = false;
      }
    });
  }

  private calcularDashboard(personal: Personal[], horas: HorasHombre[]): void {
    const now      = new Date();
    const inicioMes = new Date(now.getFullYear(), now.getMonth(), 1);
    const finMes    = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    const activos = personal.filter(p => (p.estado || '').toLowerCase() === 'activo');
    this.totalActivos = activos.length;

    // Sumar horas del mes por personaMro
    const horasMesMap = new Map<number, number>();
    for (const h of horas) {
      const ft = new Date(h.fechaTrabajo);
      if (ft >= inicioMes && ft <= finMes) {
        const pid = parseInt(String(h.personaMro), 10);
        if (!isNaN(pid)) {
          horasMesMap.set(pid, (horasMesMap.get(pid) || 0) + (Number(h.horasReales) || 0));
        }
      }
    }

    // Calcular FRI por persona
    this.countNormal = this.countPrecaucion = this.countAlerta = this.countCritico = 0;
    const stats: DashboardPersona[] = [];

    for (const p of activos) {
      const hm    = horasMesMap.get(p.id) || 0;
      const fri   = hm / this.LIMITE_MES;
      const estado = this.getFriEstado(fri);

      stats.push({
        id:       p.id,
        nombre:   p.nombre,
        apellido: p.apellido,
        gerencia: p.gerencia || '',
        taller:   p.workshop || p.cargo || '',
        horasMes: hm,
        fri,
        estado
      });

      if (estado === 'Normal')      this.countNormal++;
      else if (estado === 'Precaución') this.countPrecaucion++;
      else if (estado === 'Alerta')     this.countAlerta++;
      else                              this.countCritico++;
    }

    // Alertas: no-normales, ordenados por FRI desc, máx 8 filas
    this.alertasActivas = stats
      .filter(s => s.estado !== 'Normal')
      .sort((a, b) => b.fri - a.fri)
      .slice(0, 8);

    // KPIs globales de ocupación
    this.horasGlobalesMes      = [...horasMesMap.values()].reduce((s, v) => s + v, 0);
    this.horasDisponiblesGlobal = activos.length * this.LIMITE_MES;
  }

  // ── Helpers FRI ────────────────────────────────────────────
  getFriEstado(fri: number): string {
    if (fri > 1.25) return 'Crítico';
    if (fri > 1.10) return 'Alerta';
    if (fri > 1.00) return 'Precaución';
    return 'Normal';
  }

  getFriBadgeClass(estado: string): string {
    if (estado === 'Crítico')    return 'fri-critico';
    if (estado === 'Alerta')     return 'fri-alerta';
    if (estado === 'Precaución') return 'fri-precaucion';
    return 'fri-normal';
  }

  get pctOcupacionGlobal(): number {
    if (!this.horasDisponiblesGlobal) return 0;
    return Math.min((this.horasGlobalesMes / this.horasDisponiblesGlobal) * 100, 100);
  }

  getPctClass(pct: number): string {
    if (pct > 100) return 'ocu-critical';
    if (pct >= 85) return 'ocu-warn';
    if (pct >= 60) return 'ocu-ok';
    return 'ocu-low';
  }
}
