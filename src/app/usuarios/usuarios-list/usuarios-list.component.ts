import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { MatTableModule } from '@angular/material/table';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';

import { Usuario } from '../../models/usuario';
import { UsuarioService } from '../../services/usuario.service';
import { Personal } from '../../personal/personal';
import { PersonalService } from '../../personal/personal.service';
import { GerenciaSemansac } from '../../models/gerencia-semansac';
import { GerenciaSemansacService } from '../../services/gerencia-semansac.service';

@Component({
  selector: 'app-usuarios-list',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatTableModule, MatCardModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule,
    MatDividerModule, MatTooltipModule, MatProgressSpinnerModule,
    MatSlideToggleModule,
  ],
  templateUrl: './usuarios-list.component.html',
  styleUrl:    './usuarios-list.component.css'
})
export class UsuariosListComponent implements OnInit {

  // ── Datos ────────────────────────────────────────────────────
  filteredUsuarios: Usuario[] = [];
  private allUsuarios: Usuario[] = [];
  personalList: Personal[] = [];

  displayedColumns = ['username', 'nombreCompleto', 'email', 'departamento', 'rol', 'estado', 'acciones'];

  // ── Estado UI ────────────────────────────────────────────────
  loading = false;
  errorMessage = '';

  // ── Formulario ───────────────────────────────────────────────
  mostrarForm = false;
  editando = false;
  usuarioForm: Usuario = new Usuario();
  saving = false;
  verPassword = false;

  // ── Filtros ──────────────────────────────────────────────────
  filtroBusqueda  = '';
  filtroRol       = '';
  filtroEstado    = '';
  filtroDepartamento = '';

  gerencias: GerenciaSemansac[] = [];

  constructor(
    private service: UsuarioService,
    private personalService: PersonalService,
    private gerenciaService: GerenciaSemansacService
  ) {}

  ngOnInit(): void {
    this.loadUsuarios();
    this.loadPersonal();
    this.loadGerencias();
  }

  // ── Carga ────────────────────────────────────────────────────
  loadUsuarios(): void {
    this.loading = true;
    this.service.getUsuarios().subscribe({
      next: data => {
        this.allUsuarios = data;
        this.applyFilters();
        this.loading = false;
      },
      error: () => {
        this.errorMessage = 'Error al cargar los usuarios.';
        this.loading = false;
      }
    });
  }

  loadPersonal(): void {
    this.personalService.getPersonalList().subscribe({
      next: (data: Personal[]) => { this.personalList = data; },
      error: () => { this.errorMessage = 'Error al cargar el listado de personal.'; }
    });
  }

  loadGerencias(): void {
    this.gerenciaService.getAll().subscribe({
      next: data => { this.gerencias = data.filter(g => g.activo); },
      error: () => {}
    });
  }

  onPersonalSeleccionado(event: Event): void {
    const id = +(event.target as HTMLSelectElement).value;
    if (!id) {
      this.usuarioForm.personalId = null;
      return;
    }
    const p = this.personalList.find(x => x.id === id);
    if (p) {
      this.usuarioForm.personalId  = p.id;
      this.usuarioForm.nombre      = p.nombre;
      this.usuarioForm.apellido    = p.apellido;
      this.usuarioForm.email       = p.email     ?? '';
      this.usuarioForm.dni         = p.dni       ?? '';
      this.usuarioForm.telefono    = p.telefono  ?? '';

      const gerenciaMatch = this.gerencias.find(
        g => g.nombreGerencia.toLowerCase() === (p.gerencia ?? '').toLowerCase()
          || g.codigoGerencia.toLowerCase() === (p.gerencia ?? '').toLowerCase()
      );
      this.usuarioForm.departamento = gerenciaMatch
        ? gerenciaMatch.nombreGerencia
        : (p.gerencia ?? '');
    }
  }

  // ── Filtros ──────────────────────────────────────────────────
  get hayFiltroActivo(): boolean {
    return !!(this.filtroBusqueda || this.filtroRol || this.filtroEstado || this.filtroDepartamento);
  }

  applyFilters(): void {
    const busq  = this.filtroBusqueda.trim().toLowerCase();
    const rol   = this.filtroRol.trim();
    const depto = this.filtroDepartamento.trim();
    const est   = this.filtroEstado;

    this.filteredUsuarios = this.allUsuarios.filter(u => {
      const nombreCompleto = `${u.nombre ?? ''} ${u.apellido ?? ''}`.trim().toLowerCase();
      const matchBusq = !busq ||
        (u.username   ?? '').toLowerCase().includes(busq) ||
        (u.nombre     ?? '').toLowerCase().includes(busq) ||
        (u.apellido   ?? '').toLowerCase().includes(busq) ||
        nombreCompleto.includes(busq) ||
        (u.email      ?? '').toLowerCase().includes(busq);
      const matchRol   = !rol   || (u.rol          ?? '').trim() === rol;
      const matchDepto = !depto || (u.departamento ?? '').trim().toLowerCase() === depto.trim().toLowerCase();
      const matchEst   = !est   ||
        (est === 'activo'   &&  u.activo) ||
        (est === 'inactivo' && !u.activo);
      return matchBusq && matchRol && matchDepto && matchEst;
    });
  }

  clearFilters(): void {
    this.filtroBusqueda = this.filtroRol = this.filtroEstado = this.filtroDepartamento = '';
    this.applyFilters();
  }

  // ── CRUD ─────────────────────────────────────────────────────
  abrirNuevo(): void {
    this.usuarioForm = new Usuario();
    this.editando    = false;
    this.mostrarForm = true;
    this.verPassword = true;
    this.errorMessage = '';
  }

  abrirEditar(u: Usuario): void {
    this.usuarioForm  = { ...u, password_hash: '' };
    this.editando     = true;
    this.mostrarForm  = true;
    this.verPassword  = false;
    this.errorMessage = '';
  }

  cancelarForm(): void {
    this.mostrarForm = false;
    this.errorMessage = '';
  }

  guardar(): void {
    if (!this.usuarioForm.username?.trim()) {
      this.errorMessage = 'El nombre de usuario es obligatorio.'; return;
    }
    if (!this.editando && !this.usuarioForm.password_hash?.trim()) {
      this.errorMessage = 'La contraseña es obligatoria para nuevos usuarios.'; return;
    }
    if (!this.usuarioForm.nombre?.trim() || !this.usuarioForm.apellido?.trim()) {
      this.errorMessage = 'Nombre y apellido son obligatorios.'; return;
    }
    if (!this.usuarioForm.email?.trim()) {
      this.errorMessage = 'El email es obligatorio.'; return;
    }

    this.saving = true;
    this.errorMessage = '';

    const op$ = this.editando
      ? this.service.updateUsuario(this.usuarioForm.id, this.usuarioForm)
      : this.service.createUsuario(this.usuarioForm);

    op$.subscribe({
      next: () => {
        this.saving = false;
        this.mostrarForm = false;
        this.loadUsuarios();
      },
      error: (err) => {
        this.errorMessage = 'Error al guardar: ' +
          (err?.error?.message || err?.message || 'revise el backend');
        this.saving = false;
      }
    });
  }

  eliminar(u: Usuario): void {
    if (!confirm(`¿Eliminar al usuario "${u.username}"? Esta acción no se puede deshacer.`)) return;
    this.service.deleteUsuario(u.id).subscribe({
      next: () => this.loadUsuarios(),
      error: () => { this.errorMessage = 'Error al eliminar el usuario.'; }
    });
  }

  // ── Helpers UI ───────────────────────────────────────────────
  getRolClass(rol: string): string {
    if (rol === 'admin')      return 'chip-admin';
    if (rol === 'supervisor') return 'chip-supervisor';
    if (rol === 'gerente')    return 'chip-gerente';
    if (rol === 'invitado')   return 'chip-invitado';
    return 'chip-user';
  }

  getEstadoClass(activo: boolean): string {
    return activo ? 'chip-activo' : 'chip-inactivo';
  }

  getNombreCompleto(u: Usuario): string {
    return `${u.nombre ?? ''} ${u.apellido ?? ''}`.trim();
  }
}
