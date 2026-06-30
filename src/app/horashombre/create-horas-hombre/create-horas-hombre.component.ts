import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HorasHombre } from '../../models/horashombre';
import { HorashombreService } from '../../services/horashombre.service';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatButtonToggleModule } from '@angular/material/button-toggle';

import { BancotareasService } from '../../services/bancotareas.service';
import { BancoTareas } from '../../models/bancotareas';
import { Personal } from '../../personal/personal';
import { PersonalService } from '../../personal/personal.service';
import { UserContextService } from '../../services/user-context.service';
import { AuthService } from '../../services/auth.service';
import { GerenciaSemansac } from '../../models/gerencia-semansac';
import { GerenciaSemansacService } from '../../services/gerencia-semansac.service';
import { forkJoin } from 'rxjs';
import { WorkOrderService } from '../../services/work-order.service';
import { ResumenhorashombreService } from '../../services/resumenhorashombre.service';
import { TrabajosMroService } from '../../services/trabajos-mro.service';
import { TrabajosMro } from '../../models/trabajos-mro';
import { TareasMro } from '../../models/tareas-mro';
import { SeccionGerencia } from '../../models/seccion-gerencia';
import { SeccionGerenciaService } from '../../services/seccion-gerencia.service';
import { catchError, of } from 'rxjs';

@Component({
  selector: 'app-create-horas-hombre',
  standalone: true,
  imports: [
    FormsModule,
    CommonModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatDividerModule,
    MatProgressSpinnerModule,
    MatButtonToggleModule,
  ],
  templateUrl: './create-horas-hombre.component.html',
  styleUrl: './create-horas-hombre.component.css'
})
export class CreateHorasHombreComponent {
  horashombres: HorasHombre = new HorasHombre();
  submitted = false;

  // Prefijo y sufijo fijos de la Work Order
  workOrderPrefix = '2120-';
  workOrderSuffix = '-2026';
  workOrderDigits: string = '';

  tareas: BancoTareas[] = [];
  personal: Personal[] = [];
  trabajosMro: TrabajosMro[] = [];
  trabajoMroSeleccionado: number | null = null;
  trabajosUnidad: TrabajosMro[] = [];
  trabajoUnidadSeleccionado: TrabajosMro | null = null;
  tareasMro: TareasMro[] = [];
  tareasMroSeleccionadas: number[] = [];
  tiempoTotalTareas: number = 0;
  descripcionSeleccionada: string = '';
  horasProgramadas: number = 0;
  loading = false;
  errorMessage = '';
  warningMessage = '';
  modoHoras: 'libre' | 'calculado' | 'manual' = 'libre';
  fechaRegistroString: string = '';
  fechaTrabajoString: string = '';

  // Nueva propiedad para mostrar desviación actualizada
  desviacionWorkOrder: any = null;

  codigoTarea: string = '';
  taskCodesList: any[] = [];
  
  tareasEncontradas: any[] = [];
  tareaSeleccionada: any = null;
  userCargoActual  = '';
  continuandoWO    = '';   // código WO cuando viene de "Continuar trabajo"
  woFromGerencia   = '';   // WO pre-llenada desde la gerencia del usuario
  woEditable       = false; // Permite editar WO aunque esté pre-llenada
  woFullEditValue  = '';    // Valor completo cuando el usuario edita la WO manualmente
  private gerenciasCache: GerenciaSemansac[] = [];

  estadosTarea = [
  { valor: 'Completada', color: 'success', icono: 'bi-check-circle-fill' },
  { valor: 'En Progreso', color: 'warning', icono: 'bi-arrow-clockwise' },
  { valor: 'En Espera', color: 'primary', icono: 'bi-clock-fill' },
  { valor: 'Pendiente', color: 'secondary', icono: 'bi-dash-circle-fill' },
  { valor: 'Retrasada', color: 'danger', icono: 'bi-exclamation-triangle-fill' }
];

// Información del usuario logueado
  usuarioLogueado: any = null;
  constructor(private horashombreService: HorashombreService,
              private workOrderService: WorkOrderService,
              private bancotareasService: BancotareasService,
              private personalService: PersonalService,
              private userContextService: UserContextService,
              private resumenService: ResumenhorashombreService,
              private trabajosMroService: TrabajosMroService,
              private seccionService: SeccionGerenciaService,
              private authService: AuthService,
              private gerenciaService: GerenciaSemansacService,
              private route: ActivatedRoute
  ) { }

  get mostrarModoUnidad(): boolean {
    return this.authService.isCargoWorkshop();
  }

  get workshopLabel(): string {
    return this.userCargoActual || this.authService.getWorkshop();
  }

  ngOnInit() {
   // 1. Asegurar que tenemos una fecha válida
  const now = new Date();
  // Inicializar valores por defecto para campos obligatorios
  this.horashombres.horasProgramadas = 0;
  this.horashombres.descTrabajo = 'Orden de Trabajo';
  this.horashombres.desviacionHoras = 0; 
  this.horashombres.estadoTarea = 'PENDIENTE'; // ejemplo, ajusta según tu lógica
  this.horashombres.taskCode = '';         // si es obligatorio, pero puede ser vacío
  this.horashombres.descTaskCode = '';     // obligatorio pero puede ser vacio
  this.horashombres.fechaRegistro = now;
  this.horashombres.fechaTrabajo = now;

   // 2. Formatear CORRECTAMENTE para datetime-local
  this.fechaRegistroString = this.formatDateForInput(now);
  this.fechaTrabajoString = this.formatDateForInput(now).substring(0, 10);

  // 3. Para depurar, ver en consola
  console.log('Fecha formateada:', this.fechaRegistroString);

  // 1. Cargar información del usuario logueado primero
    this.cargarUsuarioLogueado();
    this.loadTareas();
    this.loadPersonal();

  // 2. Si viene del panel "Trabajos en Curso", pre-rellenar la WO
    const qp = this.route.snapshot.queryParamMap;
    const woParam       = qp.get('wo');
    const descParam     = qp.get('desc');
    const hProgParam    = qp.get('hProg');
    const continuarFlag = qp.get('continuar');

    if (woParam && continuarFlag === 'true') {
      this.continuandoWO = woParam;
      // Extraer los 4 dígitos del medio del formato 2120-XXXX-YYYY
      const parts = woParam.split('-');
      if (parts.length >= 3) {
        this.workOrderDigits = parts[1];
      }
      if (descParam) {
        this.horashombres.descTrabajo = decodeURIComponent(descParam);
      }
      // Horas programadas = horas pendientes restantes (no duplicar el total original)
      this.horashombres.horasProgramadas = hProgParam ? (parseFloat(hProgParam) || 0) : 0;
    }
  }

  // Propiedad calculada que devuelve el código completo
  get fullWorkOrder(): string {
    return this.workOrderPrefix + this.workOrderDigits + this.workOrderSuffix;
  }

  toggleWoEditable(): void {
    this.woEditable = !this.woEditable;
    if (this.woEditable) {
      // Al desbloquear: mostrar el valor completo para edición libre
      this.woFullEditValue = this.fullWorkOrder || this.woFromGerencia || '';
    }
  }

  // Método para cargar información del usuario logueado
  cargarUsuarioLogueado(): void {
    // OPCIÓN 1: Construir desde métodos existentes
    const dni = this.userContextService.getDniForQuery();
    const id = this.userContextService.getIdForQuery();
    const nombreCompleto = this.userContextService.getDisplayName();
    const userInfo = this.userContextService.getUserInfoForForms();
    const headerInfo = this.userContextService.getUserHeaderInfo();
    
    this.usuarioLogueado = {
      id: id,
      dni: dni,
      nombre: userInfo.nombre,
      apellido: userInfo.apellido,
      nombreCompleto: nombreCompleto,
      rol: headerInfo.rol,
      workshop: this.authService.getWorkshop(),
      username: this.userContextService.getUserCache()?.username || ''
    };
    
    // OPCIONAL: Verificar permisos
    //this.verificarPermisosUsuario();
    
    if (this.usuarioLogueado.id) {
      console.log('Usuario logueado:', this.usuarioLogueado);
      this.asignarUsuarioAlFormulario();
    } else {
      console.warn('No hay usuario logueado en el contexto');
      this.errorMessage = 'No se pudo identificar al usuario. Por favor, inicie sesión nuevamente.';
    }
  }

  asignarUsuarioAlFormulario(): void {
    if (this.usuarioLogueado.id) {
      this.horashombres.personaMro = this.usuarioLogueado.id;
    }
    if (this.usuarioLogueado.workshop) {
      this.horashombres.workshop = this.usuarioLogueado.workshop;
    }
    if (this.usuarioLogueado.username) {
      this.horashombres.usernameRegistro = this.usuarioLogueado.username;
    }
    
    // Mostrar información del usuario en consola para depuración
    console.log('Usuario asignado al formulario:', {
      personaMro: this.horashombres.personaMro,
      workshop: this.horashombres.workshop,
      usuario: this.usuarioLogueado
    });
  }
   formatDateForInput(date: Date): string {
  // Formato EXACTO: YYYY-MM-DDTHH:mm
  // Ejemplo: 2025-12-04T13:18
  
  const year = date.getFullYear();
  const month = ('0' + (date.getMonth() + 1)).slice(-2); // 01-12
  const day = ('0' + date.getDate()).slice(-2); // 01-31
  const hours = ('0' + date.getHours()).slice(-2); // 00-23
  const minutes = ('0' + date.getMinutes()).slice(-2); // 00-59
  
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

  // Método para sincronizar cuando cambie el input
  onFechaRegistroChange(value: string): void {
 if (value) {
    this.horashombres.fechaRegistro = new Date(value);
    this.fechaRegistroString = value;
  }
  }
  newHorasHombre(): void {
    this.submitted = false;
    this.horashombres = new HorasHombre();
      this.errorMessage = '';
  }

  save() {
    this.loading = true;
    this.errorMessage = '';
    this.horashombreService.createHorasHombre(this.horashombres).subscribe({
      next: () => {
        this.loading   = false;
        this.submitted = true;
      },
      error: (error) => {
        this.loading      = false;
        this.errorMessage = `Error al guardar: ${error?.status} ${error?.statusText ?? ''} — ${error?.error?.message ?? error?.message ?? 'Sin detalle'}`;
        console.error('Error guardando horas hombre:', error);
      }
    });
  }

  onSubmit() {
    this.errorMessage = '';
    const advertencias: string[] = [];

    // ── Campos obligatorios ────────────────────────────────
    if (this.horashombres.tipoTrabajo === 'INICIAL') {
      if (!this.workOrderDigits || this.workOrderDigits.length !== 4) {
        advertencias.push('Work Order: ingrese exactamente 4 dígitos');
      }
    } else if (this.horashombres.tipoTrabajo === 'RECURRENTE') {
      if (!this.trabajoMroSeleccionado) {
        advertencias.push('Trabajo Recurrente: debe seleccionar un trabajo de la lista');
      }
    } else if (this.horashombres.tipoTrabajo === 'UNIDAD') {
      if (!this.trabajoUnidadSeleccionado) {
        advertencias.push('Trabajo Unidad: debe seleccionar un trabajo de la lista');
      }
    }
    if (!this.horashombres.personaMro) {
      advertencias.push('Persona: debe seleccionar una persona MRO');
    }
    if (!this.horashombres.horasReales || this.horashombres.horasReales <= 0) {
      advertencias.push('Horas Reales: valor obligatorio y mayor a 0');
    }
    if (!this.fechaTrabajoString) {
      advertencias.push('Fecha de Trabajo: campo obligatorio');
    }

    if (advertencias.length > 0) {
      this.errorMessage = 'Faltan datos requeridos: ' + advertencias.join(' · ');
      return;
    }

    // ── Asignaciones principales ───────────────────────────
    if (this.horashombres.tipoTrabajo === 'INICIAL') {
      this.horashombres.codigoTarea = (this.woEditable && this.woFullEditValue)
        ? this.woFullEditValue
        : this.fullWorkOrder;
    } else if (this.horashombres.tipoTrabajo === 'UNIDAD') {
      // UNIDAD: usar valor editado si el usuario lo modificó, si no la WO de gerencia
      this.horashombres.codigoTarea = (this.woEditable && this.woFullEditValue)
        ? this.woFullEditValue
        : (this.woFromGerencia || this.fullWorkOrder || '');
    }
    // RECURRENTE: codigoTarea ya fue asignado en onTrabajoMroChange() con codigoTrabajo real
    this.horashombres.horasProgramadas = Number(this.horashombres.horasProgramadas) || 0;
    this.horashombres.fechaTrabajo = new Date(this.fechaTrabajoString + 'T00:00:00');

    // ── Valores por defecto para campos opcionales ─────────
    if (!this.horashombres.estadoTarea) {
      this.horashombres.estadoTarea = 'PENDIENTE';
    }
    // Desviación: H.Programadas - H.Reales → positivo = ahorro, negativo = exceso
    this.horashombres.desviacionHoras =
      (Number(this.horashombres.horasProgramadas) || 0) -
      (Number(this.horashombres.horasReales) || 0);
    if (!this.horashombres.observaciones) {
      this.horashombres.observaciones = '';
    }

    // ── Truncar campos al límite de columnas en BD ────────
    // Límites conservadores para columnas VARCHAR de MySQL.
    // Si el error persiste, revisa en consola los valores "ANTES" y ajusta
    // el VARCHAR correspondiente en la BD.
    const LIMITE = { descTaskCode: 45, taskCode: 45, descTrabajo: 150, observaciones: 200 };
    const truncar = (v: string | null | undefined, max: number) =>
      v ? v.substring(0, max) : '';

    const descTaskCodeLen  = this.horashombres.descTaskCode?.length  ?? 0;
    const descTrabajoLen   = this.horashombres.descTrabajo?.length   ?? 0;
    const taskCodeLen      = this.horashombres.taskCode?.length       ?? 0;
    const observacionesLen = this.horashombres.observaciones?.length  ?? 0;

    // Log para depuración — ver en DevTools → Console antes de cada envío
    console.table({
      campo: ['descTaskCode', 'taskCode', 'descTrabajo', 'observaciones'],
      longitud: [descTaskCodeLen, taskCodeLen, descTrabajoLen, observacionesLen],
      limite: [LIMITE.descTaskCode, LIMITE.taskCode, LIMITE.descTrabajo, LIMITE.observaciones],
    });

    this.horashombres.descTaskCode  = truncar(this.horashombres.descTaskCode,  LIMITE.descTaskCode);
    this.horashombres.descTrabajo   = truncar(this.horashombres.descTrabajo,   LIMITE.descTrabajo);
    this.horashombres.taskCode      = truncar(this.horashombres.taskCode,       LIMITE.taskCode);
    this.horashombres.observaciones = truncar(this.horashombres.observaciones,  LIMITE.observaciones);

    this.warningMessage = '';
    const truncados: string[] = [];
    if (descTaskCodeLen  > LIMITE.descTaskCode)  truncados.push(`Desc. Task Code (${descTaskCodeLen} → ${LIMITE.descTaskCode} car.)`);
    if (descTrabajoLen   > LIMITE.descTrabajo)   truncados.push(`Desc. Trabajo (${descTrabajoLen} → ${LIMITE.descTrabajo} car.)`);
    if (taskCodeLen      > LIMITE.taskCode)      truncados.push(`Task Code (${taskCodeLen} → ${LIMITE.taskCode} car.)`);
    if (observacionesLen > LIMITE.observaciones) truncados.push(`Observaciones (${observacionesLen} → ${LIMITE.observaciones} car.)`);

    if (truncados.length > 0) {
      this.warningMessage = `Aviso: los siguientes campos fueron truncados para ajustarse a la BD: ${truncados.join(' · ')}`;
    }

    // Fallback: si codigoTarea quedó vacío y hay dígitos en el campo WO, usarlos
    if (!this.horashombres.codigoTarea && this.workOrderDigits) {
      this.horashombres.codigoTarea = this.fullWorkOrder;
    }

    // Hora: en modo manual no se guardan (solo son referencia visual)
    // En modo calculado: normalizar "HH:MM" → "HH:MM:SS" que requiere Jackson/LocalTime
    if (this.modoHoras === 'manual') {
      this.horashombres.horaInicio = null;
      this.horashombres.horaFin    = null;
    } else {
      this.horashombres.horaInicio = this.normalizarHora(this.horashombres.horaInicio);
      this.horashombres.horaFin    = this.normalizarHora(this.horashombres.horaFin);
    }

    this.submitted = true;
    this.save();
  }

  onTipoTrabajoChange(): void {
    this.trabajoMroSeleccionado = null;
    this.tareasMro = [];
    this.tareasMroSeleccionadas = [];
    this.tiempoTotalTareas = 0;
    this.trabajoUnidadSeleccionado = null;
    this.horashombres.codigoTarea   = '';
    this.horashombres.codigoTrabajo = '';
    this.horashombres.descTrabajo = '';
    this.horashombres.horasProgramadas = 0;

    if (this.horashombres.tipoTrabajo === 'RECURRENTE') {
      this.cargarTrabajosRecurrente();
    }
    if (this.horashombres.tipoTrabajo === 'UNIDAD') {
      this.cargarTrabajosUnidad();
    }
  }

  cargarTrabajosRecurrente(): void {
    const userWorkshop = (this.horashombres.workshop || this.authService.getWorkshop()).trim();

    if (!userWorkshop) {
      // Sin workshop definido: mostrar todos los trabajos
      this.trabajosMroService.getTrabajosMroList().subscribe({
        next: (data) => { this.trabajosMro = data; },
        error: () => { this.errorMessage = 'Error al cargar trabajos recurrentes.'; }
      });
      return;
    }

    // Con workshop: filtrar por la relación seccion.workshop → unidadTrabajo
    forkJoin({
      trabajos:  this.trabajosMroService.getTrabajosMroList(),
      secciones: this.seccionService.getAll()
    }).subscribe({
      next: ({ trabajos, secciones }) => {
        const unidadesDelWorkshop = new Set(
          (secciones as SeccionGerencia[])
            .filter(s => (s.workshop ?? '').trim().toLowerCase() === userWorkshop.toLowerCase())
            .map(s => (s.nombreSeccion ?? '').trim().toLowerCase())
        );
        this.trabajosMro = (trabajos as TrabajosMro[]).filter(t =>
          unidadesDelWorkshop.has((t.unidadTrabajo ?? '').trim().toLowerCase())
        );
      },
      error: () => { this.errorMessage = 'Error al cargar trabajos recurrentes.'; }
    });
  }

  cargarTrabajosUnidad(): void {
    const unidad = this.userCargoActual || this.authService.getWorkshop();
    this.trabajosMroService.getTrabajosMroList().subscribe({
      next: (data) => {
        this.trabajosUnidad = data.filter(t =>
          (t.unidadTrabajo ?? '').trim().toLowerCase() === unidad.trim().toLowerCase()
        );
      },
      error: () => { this.errorMessage = 'Error al cargar trabajos de la unidad.'; }
    });
  }

  onTrabajoUnidadChange(trabajo: TrabajosMro): void {
    this.trabajoUnidadSeleccionado     = trabajo;
    this.horashombres.descTrabajo      = trabajo.descripcionTrabajo;
    this.horashombres.horasProgramadas = trabajo.tiempoTrabajo;
    this.horashombres.codigoTrabajo    = trabajo.codigoTrabajo || '';
    // codigoTarea se asigna en onSubmit si el WO está vacío
  }

  onTrabajoMroChange(id: number): void {
    this.trabajoMroSeleccionado = id;
    const trabajo = this.trabajosMro.find(t => t.id === id);
    if (trabajo) {
      this.horashombres.descTrabajo      = trabajo.descripcionTrabajo;
      this.horashombres.codigoTarea      = trabajo.codigoTrabajo || '';
      this.horashombres.codigoTrabajo    = trabajo.codigoTrabajo || '';
      this.horashombres.horasProgramadas = trabajo.tiempoTrabajo || 0;
      this.tareasMroSeleccionadas = [];
      this.tiempoTotalTareas = 0;
      this.trabajosMroService.getTareasByTrabajoId(id).subscribe({
        next: (data) => { this.tareasMro = data; },
        error: () => { this.errorMessage = 'Error al cargar tareas del trabajo.'; }
      });
    }
  }

  onTareasMroChange(ids: number[]): void {
    this.tiempoTotalTareas = this.tareasMro
      .filter(t => ids.includes(t.id))
      .reduce((sum, t) => sum + Number(t.tiempoTarea), 0);
    this.horashombres.tareasMroIds = ids;
    if (ids.length > 0) {
      this.horashombres.horasProgramadas = this.tiempoTotalTareas;
    } else {
      // Sin tareas seleccionadas: recuperar el tiempo total del trabajo
      const trabajo = this.trabajosMro.find(t => t.id === this.trabajoMroSeleccionado);
      this.horashombres.horasProgramadas = trabajo?.tiempoTrabajo || 0;
    }
  }

  loadTareas(): void {
  
  this.bancotareasService.getBancoTareasList().subscribe({
    next: (data) => {
      console.log('Datos recibidos de workshops:', data);
      console.log('Primer elemento:', data[0]);
      console.log('Propiedades del primer elemento:', Object.keys(data[0]));
      
      this.tareas = data;
    },
    error: (error: any) => {
      console.error('Error:', error);
    }
  });
}

loadPersonal(): void {
  forkJoin({
    personal:  this.personalService.getPersonalList(),
    gerencias: this.gerenciaService.getAll()
  }).subscribe({
    next: ({ personal, gerencias }) => {
      this.personal       = personal;
      this.gerenciasCache = gerencias.filter(g => g.activo !== false);
      this.preseleccionarPersona();
    },
    error: (error: any) => {
      console.error('Error:', error);
    }
  });
}

preseleccionarPersona(): void {
    const dniUsuario = this.userContextService.getDniForQuery();
    if (dniUsuario) {
      const personaEncontrada = this.personal.find(p => p.dni === dniUsuario);
      if (personaEncontrada) {
        this.horashombres.personaMro = personaEncontrada.id.toString();
        this.userCargoActual = personaEncontrada.cargo || '';

        // Asignar workshop: prioridad = valor seleccionado en login > workshop de personal_mro > cargo de personal_mro
        const workshopLogin = this.authService.getWorkshop();
        if (workshopLogin) {
          this.horashombres.workshop = workshopLogin;
        } else if (personaEncontrada.workshop) {
          this.horashombres.workshop = personaEncontrada.workshop;
        } else if (personaEncontrada.cargo) {
          this.horashombres.workshop = personaEncontrada.cargo;
        }

        // Pre-llenar Work Order desde codigoWo de la gerencia
        // SOLO para usuarios sin workshop real (cargo-based, ej: GSC).
        // Usuarios CON workshop (GMC) siguen ingresando 4 dígitos manualmente.
        if (!personaEncontrada.workshop) {
          this.aplicarWoDeGerencia(personaEncontrada.gerencia);
        }
      }
    }
  }
onTareaChange(event: any): void {
  const tareaId = event.target.value;

  console.log('🔍 Código seleccionado en dropdown:', tareaId);
  
  if (!tareaId) {
    this.limpiarDatosTarea();
    return;
  }
  // Guardar el código en el modelo principal
  this.horashombres.codigoTarea = tareaId;
  const tareaSeleccionada = this.tareas.find(t => t.codigo == tareaId);
  
  if (tareaSeleccionada) {
    this.actualizarDatosTarea(tareaSeleccionada);



     this.obtenerDatosWorkOrderDirecto(tareaSeleccionada.codigo);
     
    if (tareaSeleccionada.codigo) {
      this.obtenerTaskCodesPorCodigo(tareaSeleccionada.codigo);
     
    }

    // Usar los datos locales
  this.actualizarCamposDesdeWorkOrder(tareaSeleccionada);
  } 
  
  else {
    this.limpiarDatosTarea();
  }

  // Obtener datos de la work order directamente del backend
    

}

// Método 3: Obtener datos directamente del backend (sin caché)
  obtenerDatosWorkOrderDirecto(workOrderCodigo: string): void {
    console.log('Obteniendo datos para:', workOrderCodigo);
    
    this.workOrderService.getWorkOrderPorCodigo(workOrderCodigo).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          const workOrder = response.data;
          this.actualizarCamposDesdeWorkOrder(workOrder);
        } else {
          console.error('No se encontró la work order');
          this.mostrarError('No se encontró la work order con código: ' + workOrderCodigo);
        }
      },
      error: (error) => {
        console.error('Error obteniendo work order:', error);
        this.mostrarError('Error al cargar datos de la work order');
      }
    });
  }

actualizarCamposDesdeWorkOrder(workOrder: any): void {
    console.log('Actualizando campos con:', workOrder);
    
    // Actualizar descripción
    this.horashombres.descTrabajo = workOrder.descripcion || '';
    this.descripcionSeleccionada = workOrder.descripcion || '';

    // Asegurar que el código de la work order se mantenga
  if (workOrder.work_order_no) {
    this.horashombres.codigoTarea = workOrder.work_order_no;
    console.log('Código de work order mantenido:', workOrder.work_order_no);
  }
    
    // Actualizar horas programadas (¡ESTO ES LO QUE BUSCAS!)
    this.horashombres.horasProgramadas = workOrder.horas_programadas || 0;
    
    console.log('Horas programadas actualizadas a:', this.horashombres.horasProgramadas);
    
    // También puedes guardar otros datos si los necesitas
    if (workOrder.id) {
      // Si necesitas el ID para otras operaciones
      this.horashombres.codigoTarea = workOrder.work_order_no;
    }
  }

  aplicarWoDeGerencia(nombreGerencia: string): void {
    if (!nombreGerencia || !this.gerenciasCache.length) return;
    const g = this.gerenciasCache.find(x => x.nombreGerencia === nombreGerencia);
    if (g?.codigoWo) {
      this.woFromGerencia  = g.codigoWo;
      const partes = g.codigoWo.split('-');
      if (partes.length >= 3) {
        this.workOrderDigits = partes[1]; // ej: 'SGDL'
      }
    }
  }

  onPersonaChange(event: any): void {
    const personaId = event.target.value;
    this.actualizarWorkshop(personaId);
    
  }

  // Modificar la función actualizarDescripcion para aceptar el objeto
actualizarDatosTarea(tarea: any): void {
  this.horashombres.descTrabajo = tarea.descTarea;
  this.horashombres.horasProgramadas = tarea.horasProgramadas;
  //this.horashombres.codigoTarea = tarea.codigo;
  
  // Opcional: mantener estas propiedades para el template
  this.descripcionSeleccionada = tarea.descTarea;
  this.horasProgramadas = tarea.horasProgramadas;
}

// Método para obtener task codes
// Modifica obtenerTaskCodesPorCodigo para que cuando haya solo un task code,
// lo seleccione automáticamente y llame a onTaskCodeChange
obtenerTaskCodesPorCodigo(codigo: string): void {
  this.loading = true;
  this.taskCodesList = [];
  
  this.bancotareasService.getTaskInfoByCodigo(codigo).subscribe({
    next: (data) => {
      if (data.success && data.taskInfo && data.taskInfo.length > 0) {
        this.taskCodesList = data.taskInfo;
        
        // Si solo hay un task code, seleccionarlo automáticamente
        if (data.taskInfo.length === 1) {
          // Asignar directamente el task code
          this.horashombres.taskCode = data.taskInfo[0].taskCode;
          // Actualizar la descripción
          this.horashombres.descTaskCode = data.taskInfo[0].descripcion;
          
          console.log('Task code auto-seleccionado:', data.taskInfo[0].taskCode);
        }
        
        console.log(`Se encontraron ${data.count} task codes para ${data.codigo}`);
      } else {
        this.taskCodesList = [];
        // Limpiar los campos si no hay resultados
        this.horashombres.taskCode = '';
        this.horashombres.descTaskCode = '';
      }
      this.loading = false;
    },
    error: (error) => {
      console.error('Error al obtener task codes:', error);
      this.taskCodesList = [];
      this.horashombres.taskCode = '';
      this.horashombres.descTaskCode = '';
      this.loading = false;
    }
  });
}
  // Método para actualizar descripción
// Mantener las funciones originales si las usas en otro lugar
actualizarDescripcion(tareaId: number): void {
  const tarea = this.tareas.find(t => t.id == tareaId);
  if (tarea) {
    this.horashombres.descTrabajo = tarea.descTarea;
  }
}

  actualizarWorkshop(personaId: number): void {
    const personaSeleccionada = this.personal.find(t => t.id == personaId);
    if (personaSeleccionada) {
      this.horashombres.workshop = personaSeleccionada.workshop;
     
    } else {
      this.horashombres.descTrabajo = '';
      this.descripcionSeleccionada = '';
    }
  }

  actualizarHorasProgramadas(tareaId: number): void {
  const tarea = this.tareas.find(t => t.id == tareaId);
  if (tarea) {
    this.horashombres.horasProgramadas = tarea.horasProgramadas;
  }
}

  onHorasRealesChange(): void {
    const val = Number(this.horashombres.horasReales);
    if (val > 0) {
      if (this.modoHoras !== 'manual') {
        this.modoHoras = 'manual';
        this.horashombres.horaInicio = '08:00';
        this.horashombres.horaFin    = '18:00';
      }
    } else {
      if (this.modoHoras === 'manual') {
        this.modoHoras = 'libre';
        this.horashombres.horaInicio = null;
        this.horashombres.horaFin    = null;
      }
    }
    this.recalcularDesviacion();
  }

  onHorasProgramadasChange(): void { this.recalcularDesviacion(); }

  onHoraInicioChange(): void { this.recalcularDesdeHorario(); }
  onHoraFinChange():    void { this.recalcularDesdeHorario(); }

get mensajeModoHoras(): string {
  if (this.modoHoras === 'calculado') return 'Horas calculadas automáticamente desde el horario registrado';
  if (this.modoHoras === 'manual')    return 'Modo manual activo · el horario muestra valores de referencia';
  return 'Registra hora inicio y fin para calcular automáticamente, o escribe las horas directamente';
}

  private recalcularDesdeHorario(): void {
    const i = this.horashombres.horaInicio;
    const f = this.horashombres.horaFin;
    if (i && f) {
      const [hI, mI] = i.split(':').map(Number);
      const [hF, mF] = f.split(':').map(Number);
      const diff = (hF * 60 + mF) - (hI * 60 + mI);
      if (diff > 0) {
        this.horashombres.horasReales = parseFloat((diff / 60).toFixed(2));
        this.modoHoras = 'calculado';
      }
    } else if (!i && !f && this.modoHoras === 'calculado') {
      this.horashombres.horasReales = 0;
      this.modoHoras = 'libre';
    }
    this.recalcularDesviacion();
  }

  recalcularDesviacion(): void {
    this.horashombres.desviacionHoras =
      (Number(this.horashombres.horasProgramadas) || 0) -
      (Number(this.horashombres.horasReales) || 0);
  }

  get desvClass(): string {
    const d = this.horashombres.desviacionHoras ?? 0;
    if (d > 0) return 'desv-positivo';
    if (d < 0) return 'desv-negativo';
    return 'desv-neutro';
  }

// "09:15" → "09:15:00"  (Jackson/LocalTime requiere HH:MM:SS)
private normalizarHora(hora: string | null): string | null {
  if (!hora) return null;
  return hora.length === 5 ? hora + ':00' : hora;
}

getCurrentDateTime(): string {
    const now = new Date();
    // Formato: YYYY-MM-DDTHH:mm
    return new Date(now.getTime() - (now.getTimezoneOffset() * 60000))
      .toISOString()
      .slice(0, 16);
  }

  limpiarDatosTarea(): void {
  this.horashombres.descTrabajo = '';
  this.horashombres.horasProgramadas = 0;
  this.horashombres.codigoTarea = '';
  this.descripcionSeleccionada = '';
  this.horasProgramadas = 0;
  this.taskCodesList = [];
}
  
  //funcion para retornar las tareas por codigo o work order
  buscarTareaPorCodigo() {
  if (!this.codigoTarea.trim()) {
    return;
  }
  
  this.loading = true;
  this.errorMessage = '';
  this.tareasEncontradas = []; // Limpiar resultados anteriores
  this.tareaSeleccionada = null; // Limpiar selección anterior
  
  this.bancotareasService.getTaskInfoByCodigo(this.codigoTarea).subscribe({
    next: (data) => {
      console.log('Información de tarea recibida:', data);
      
      // Verificar si la respuesta es exitosa y tiene datos
      if (data.success && data.taskInfo && data.taskInfo.length > 0) {
        this.tareasEncontradas = data.taskInfo;
        
        // Si solo hay una tarea, seleccionarla automáticamente
        if (data.taskInfo.length === 1) {
          this.seleccionarTarea(data.taskInfo[0]);
        }
        
        // Si hay múltiples tareas, mostrar la lista para seleccionar
        console.log(`Se encontraron ${data.count} tareas para el código ${data.codigo}`);
      } else {
        this.errorMessage = 'No se encontraron tareas para este código';
      }
      
      this.loading = false;
    },
    error: (error) => {
      console.error('Error al buscar tarea:', error);
      this.errorMessage = 'Error al buscar la tarea. Por favor, intente nuevamente.';
      this.loading = false;
    }
  });
}

// Método para seleccionar una tarea específica del array
seleccionarTarea(tarea: any) {
  this.tareaSeleccionada = tarea;
  
  // Asignar los datos al modelo horashombre
  this.horashombres.codigoTarea = this.codigoTarea; // Guardar el código original
  this.horashombres.descTaskCode = tarea.descripcion;
  this.horashombres.taskCode = tarea.taskCode; // Si tu modelo tiene este campo
  
  // Si tu modelo no tiene taskCode pero tiene otro campo para el código de tarea
  // this.horashombres.taskCode = tarea.taskCode;
  
  // Nota: La respuesta no incluye horasProgramadas, así que no podemos asignarlas
  // this.horashombres.horasProgramadas = ...;
  
  // Para mostrar en el template
  this.descripcionSeleccionada = tarea.descripcion;
}

// Método para seleccionar un task code específico
seleccionarTaskCode(taskCodeInfo: any): void {
  // Asignar el task code seleccionado al modelo
  this.horashombres.taskCode = taskCodeInfo.taskCode;
  
  // Si quieres sobreescribir la descripción con la del task code
  // this.horashombres.descTrabajo = taskCodeInfo.descripcion;
  
  console.log('Task code seleccionado:', taskCodeInfo);
}

// Opcional: Método para cuando se selecciona un task code manualmente
// Método para manejar el cambio en el select de task codes
onTaskCodeChange(event: any): void {
  const selectedTaskCode = event.target.value;
  console.log('Task code seleccionado:', selectedTaskCode);
  
  // Buscar el task code seleccionado en la lista
  const taskCodeInfo = this.taskCodesList.find(task => task.taskCode === selectedTaskCode);
  
  if (taskCodeInfo) {
    // Actualizar la descripción del task code
    this.horashombres.descTaskCode = taskCodeInfo.descripcion;
    console.log('Descripción del task code:', taskCodeInfo.descripcion);
  } else {
    // Si no se encuentra, limpiar la descripción
    this.horashombres.descTaskCode = '';
  }
  
  // Nota: horashombres.taskCode ya se actualiza automáticamente por el [(ngModel)]
}

// Método para obtener el color del estado actual
getColorEstado(): string {
  const estado = this.estadosTarea.find(e => e.valor === this.horashombres.estadoTarea);
  return estado ? `bg-${estado.color}` : 'bg-secondary';
}

// Método para obtener el icono del estado actual
getIconoEstado(): string {
  const estado = this.estadosTarea.find(e => e.valor === this.horashombres.estadoTarea);
  return estado ? estado.icono : 'bi-question-circle-fill';
}

// Método para obtener el texto del color
getTextoColorEstado(): string {
  const estado = this.estadosTarea.find(e => e.valor === this.horashombres.estadoTarea);
  if (!estado) return '';
  
  const colores = {
    'success': 'Verde',
    'warning': 'Amarillo',
    'primary': 'Azul',
    'secondary': 'Gris',
    'danger': 'Roja'
  };
  
  return colores[estado.color as keyof typeof colores] || '';
}

// Método para limpiar el formulario manteniendo datos del usuario
limpiarFormulario(): void {
  // Confirmación para evitar borrado accidental
  if (!confirm('¿Está seguro de limpiar el formulario? Se perderán los datos ingresados.')) {
    return;
  }
  
  // Guardar los datos que NO queremos limpiar
  const usuarioLogueadoId = this.horashombres.personaMro;
  const usuarioWorkshop = this.horashombres.workshop;
  const fechaRegistroActual = this.horashombres.fechaRegistro;
  const fechaRegistroStringActual = this.fechaRegistroString;
  
  // Crear nueva instancia del modelo
  this.horashombres = new HorasHombre();
  
  // Restaurar datos del usuario
  this.horashombres.personaMro = usuarioLogueadoId;
  this.horashombres.workshop = usuarioWorkshop;
  this.horashombres.fechaRegistro = fechaRegistroActual || new Date();
  
  // Restaurar fecha registro string
  this.fechaRegistroString = fechaRegistroStringActual || this.formatDateForInput(new Date());
  
  // Limpiar listas y variables auxiliares
  this.taskCodesList = [];
  this.descripcionSeleccionada = '';
  this.horasProgramadas = 0;
  this.trabajoMroSeleccionado = null;
  this.tareasMro = [];
  this.tareasMroSeleccionadas = [];
  this.tiempoTotalTareas = 0;
  this.modoHoras = 'libre';

  // Limpiar estado del formulario
  this.submitted = false;
  this.errorMessage = '';
  this.loading = false;
  
  console.log('Formulario limpiado. Datos mantenidos:', {
    personaMro: this.horashombres.personaMro,
    workshop: this.horashombres.workshop
  });
}

 // Método para actualizar desviación de work order
  actualizarDesviacionWorkOrder(workOrderId: number): void {
    this.workOrderService.actualizarDesviacion(workOrderId)
      .subscribe({
        next: (data) => {
          console.log('Desviación actualizada:', data);
          this.desviacionWorkOrder = data;
          
          // Mostrar notificación
          this.mostrarNotificacionDesviacion(data);
        },
        error: (error) => {
          console.error('Error actualizando desviación:', error);
        }
      });
  }

  // Método para mostrar notificación de desviación
  mostrarNotificacionDesviacion(desviacion: any): void {
    const mensaje = `
      Work Order actualizada:
      - Horas Programadas: ${desviacion.horasProgramadas}
      - Horas Reales Acumuladas: ${desviacion.horasRealesAcumuladas}
      - Desviación Actual: ${desviacion.desviacionActual}
      - Estado: ${desviacion.estado}
    `;
    
    // Puedes usar un toast, alert, o actualizar UI
    console.log(mensaje);
  }

  // Método para actualizar desviación usando el código (workOrderNo)
actualizarDesviacionWorkOrderPorCodigo(workOrderNo: string): void {
  if (!workOrderNo) {
    console.error('❌ No se puede actualizar desviación: workOrderNo es vacío');
    return;
  }

  console.log(`🔄 Llamando a actualizarDesviacionPorCodigo con: ${workOrderNo}`);

  this.workOrderService.actualizarDesviacionPorCodigo(workOrderNo)
    .subscribe({
      next: (response) => {
        console.log('✅ Desviación actualizada por código:', response);
        
        // Verificar si la respuesta es exitosa
        if (response.success) {
          console.log('📊 Datos actualizados:', response.data);
          
          // Mostrar notificación con los datos actualizados
          this.mostrarNotificacionDesviacion(response.data);
          
          // Opcional: Actualizar información en pantalla
          this.actualizarInfoEnPantalla(response.data);
        } else {
          console.warn('⚠️ Respuesta no exitosa:', response);
        }
      },
      error: (error) => {
        console.warn('⚠️ Actualización de desviación omitida (pendiente de implementación):', error.message);
      }
    });
}

// Método para mostrar errores
mostrarError(mensaje: string): void {
  console.error('💥 Error:', mensaje);
  alert('Error: ' + mensaje);
  
  // O con Angular Material:
  // this.snackBar.open('Error: ' + mensaje, 'Cerrar', { 
  //   duration: 5000,
  //   panelClass: ['error-snackbar']
  // });
}

// Método para actualizar información en pantalla
actualizarInfoEnPantalla(workOrder: any): void {
  // Aquí puedes actualizar cualquier variable del componente
  // que muestre información de la work order
  
  console.log('🔄 Actualizando info en pantalla:', workOrder);
  
  // Ejemplo: si tienes una variable para mostrar el estado
  //this.estadoWorkOrderActual = workOrder.estado;
  //this.desviacionActual = workOrder.desviacion_actual;
  
  // O si tienes un array de work orders, actualizar la específica
 // if (this.tareas && this.tareas.length > 0) {
   // const index = this.tareas.findIndex(t => t.work_order_no === workOrder.work_order_no);
    //if (index !== -1) {
      //this.tareas[index] = { ...this.tareas[index], ...workOrder };
   // }
 // }
}

// Método para obtener desviación de work order
  obtenerDesviacionActualPorCodigo(codigo: string): void {
    if (!codigo) {
      console.warn('⚠️ No hay código para obtener desviación');
      return;
    }

    console.log(`📊 Obteniendo desviación para: ${codigo}`);

    this.workOrderService.getDesviacionActualPorCodigo(codigo).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.desviacionWorkOrder = response.data;
          console.log('✅ Desviación obtenida:', this.desviacionWorkOrder);
          
          // Opcional: Mostrar en consola o actualizar UI
         // this.mostrarDesviacionEnUI(this.desviacionActual);
        } else {
          console.warn('⚠️ Respuesta sin datos de desviación:', response);
        }
      },
      error: (error) => {
        console.warn('⚠️ Desviación no disponible (se usará 0):', error.message);
      }
    });
  }


  getDesviacionClass(): string {
  const desviacion = this.horashombres.desviacionHoras || 0;
  
  if (desviacion === 0) {
    return 'border-success text-success';
  } else if (desviacion > 0) {
    return 'border-warning text-warning';
  } else {
    return 'border-danger text-danger';
  }
}
  // Método para obtener clase CSS basada en desviación acumulada
getDesviacionAcumuladaClass(): string {
  if (!this.desviacionWorkOrder) return '';
  const desviacion = this.desviacionWorkOrder.desviacionActual;
  if (desviacion === 0) return 'desviation-ok';
  if (desviacion > 0) return 'desviation-warn';
  return 'desviation-bad';
}

  /**
   * Llama al SP sp_actualizar_resumen_mes(p_mes) vía el backend.
   * Es fire-and-forget: un error no interrumpe el flujo del usuario.
   * Con 15+ usuarios simultáneos MySQL serializa el acceso a la tabla
   * de resumen internamente; cada llamada es idempotente para el mismo mes.
   * @param mes 'YYYY-MM'
   */
  private actualizarResumenDelMes(mes: string): void {
    this.resumenService.actualizarResumenMes(mes)
      .pipe(catchError(err => {
        console.warn(`Resumen del mes ${mes} no pudo actualizarse:`, err.message ?? err);
        return of(null);
      }))
      .subscribe(resp => {
        if (resp !== null) {
          console.log(`Resumen del mes ${mes} actualizado correctamente.`);
        }
      });
  }
}