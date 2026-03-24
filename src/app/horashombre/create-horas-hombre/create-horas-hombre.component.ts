import { Component } from '@angular/core';
import { CommonModule } from '@angular/common'; // 
import { HorasHombre } from '../../models/horashombre';
import { HorashombreService } from '../../services/horashombre.service';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router'; // <-- Agrega esta línea

import { BancotareasService } from '../../services/bancotareas.service';
import { BancoTareas } from '../../models/bancotareas';
import { Personal } from '../../personal/personal';
import { PersonalService } from '../../personal/personal.service';
import { User } from '../../services/user.service';
import { UserContextService } from '../../services/user-context.service';
import { WorkOrderService } from '../../services/work-order.service';

@Component({
  selector: 'app-create-horas-hombre',
  standalone: true,
  imports: [FormsModule, CommonModule,RouterLink],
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

  tareas: BancoTareas[] = []; // Usado para llamar a lista de tareas
  personal: Personal[] = []; // Usado para llamar a lista de personas del MRO
  descripcionSeleccionada: string = '';
  horasProgramadas: number = 0;
  loading = false; // nuevo: para mostrar un spinner o deshabilitar el botón
  errorMessage = ''; // nuevo: para mostrar errores
  fechaRegistroString: string = '';

  // Nueva propiedad para mostrar desviación actualizada
  desviacionWorkOrder: any = null;

  codigoTarea: string = '';
  taskCodesList: any[] = [];
  
  tareasEncontradas: any[] = []; // Para almacenar las tareas encontradas
  tareaSeleccionada: any = null; // Para almacenar la tarea seleccionada del array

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
               private userContextService: UserContextService
                       ) { }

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

   // 2. Formatear CORRECTAMENTE para datetime-local
  this.fechaRegistroString = this.formatDateForInput(now);

  // 3. Para depurar, ver en consola
  console.log('Fecha formateada:', this.fechaRegistroString);

  // 1. Cargar información del usuario logueado primero
    this.cargarUsuarioLogueado();
    this.loadTareas();
    this.loadPersonal();
     
  }

  // Propiedad calculada que devuelve el código completo
  get fullWorkOrder(): string {
    return this.workOrderPrefix + this.workOrderDigits + this.workOrderSuffix;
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
      // Necesitarás ajustar esto según tu estructura
      workshop: '' // Agrega lógica para obtener workshop si está disponible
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
    // Usar el DNI para buscar en la lista de personal (si es necesario)
    const dniUsuario = this.usuarioLogueado.dni;
    
    // Si tienes acceso directo al ID del personal desde el contexto:
    if (this.usuarioLogueado.id) {
      this.horashombres.personaMro = this.usuarioLogueado.id;
    }
    
    // También podrías buscar en la lista de personal por DNI
    // Pero es mejor si el contexto ya tiene toda la información necesaria
    
    // Actualizar el workshop si está en el contexto
    if (this.usuarioLogueado.workshop) {
      this.horashombres.workshop = this.usuarioLogueado.workshop;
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

  

    this.horashombreService.createHorasHombre(this.horashombres)
       
     .subscribe({
        next: (data) => {
          console.log(data);

          // Luego actualizar la desviación de la work order
          if (this.horashombres.codigoTarea) {
             console.log('DEBUG: Antes de actualizar desviación. this.horashombres.id =', this.horashombres.codigoTarea);

            this.actualizarDesviacionWorkOrderPorCodigo(this.horashombres.codigoTarea);
          }
          this.loading = false;
          this.submitted = true; // solo después de éxito
          // Opcional: redirigir a la lista después de un tiempo
          // setTimeout(() => this.router.navigate(['/personal']), 2000);
        },
        error: (error) => {
          console.log(error);
          this.loading = false;
          this.errorMessage = 'Error al guardar el personal. Por favor, intente nuevamente.';
          // Si quieres más detalles: this.errorMessage = error.message;
        }
      });
  }

  onSubmit() {
     // Asegurar que horasProgramadas sea 0 (por si acaso)
     // Asignacion del código completo a horashombres.codigoTarea
    this.horashombres.codigoTarea = this.fullWorkOrder;
    this.horashombres.horasProgramadas = Number(this.horashombres.horasProgramadas) || 0;
    //const codigoTarea = this.fullWorkOrder;
    console.log('Código de tarea completo:', this.fullWorkOrder);
    // ... resto de la lógica de guardado
    this.submitted = true;
    this.save();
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
  
  this.personalService.getPersonalList().subscribe({
    next: (data) => {
      console.log('Datos recibidos de personal:', data);
     
      this.personal = data;

      // Después de cargar, intentar preseleccionar la persona del usuario logueado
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
      // Buscar la persona en la lista por DNI
      const personaEncontrada = this.personal.find(p => p.dni === dniUsuario);
      if (personaEncontrada) {
        // Establecer el ID de la persona encontrada
        this.horashombres.id = personaEncontrada.id;
        // También actualizar el workshop (si es necesario)
        this.actualizarWorkshop(personaEncontrada.id);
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
  let desviacion = this.horashombres.horasProgramadas - this.horashombres.horasReales;

  // 2. Si hay código de work order, obtener desviación acumulada del backend
  if (this.horashombres.codigoTarea) {
    this.obtenerDesviacionActualPorCodigo(this.horashombres.codigoTarea);
  }
  // Redondear a 2 decimales
  //this.horashombres.desviacionHoras = Math.round(desviacion * 100) / 100;
  // INICIALIZAR DESVIACIÓN A 0 (¡NUEVO!)
  this.horashombres.desviacionHoras = 0;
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
        console.error('❌ Error actualizando desviación por código:', error);
        
        // Mostrar error específico
        if (error.status === 404) {
          console.error(`WorkOrder con código ${workOrderNo} no encontrada`);
          this.mostrarError(`No se encontró la Work Order con código: ${workOrderNo}`);
        } else if (error.status === 400) {
          console.error('Error en la solicitud:', error.error);
          this.mostrarError('Error en la solicitud: ' + (error.error?.error || 'Desconocido'));
        } else {
          this.mostrarError('Error al actualizar desviación: ' + error.message);
        }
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
        console.error('❌ Error obteniendo desviación:', error);
        this.mostrarError(`Error obteniendo desviación: ${error.message}`);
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
  
  if (desviacion === 0) {
    return 'text-success fw-bold';
  } else if (desviacion > 0) {
    return 'text-warning fw-bold';
  } else {
    return 'text-danger fw-bold';
  }
}
}