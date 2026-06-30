# GUÍA: Cómo Usar Claude Code para Implementar Cambios en semanAppv7GitHub

**Proyecto:** semanAppv7GitHub (SEMANSAC)  
**Stack:** Angular 17 (Frontend) + Spring Boot Java (Backend) + MySQL (Base de Datos)  
**Propósito:** Documento de referencia para solicitar cambios a través de Claude Code

---

## 📋 TABLA DE CONTENIDOS

1. [Panorama General](#panorama-general)
2. [Mejores Prácticas para Solicitudes](#mejores-prácticas-para-solicitudes)
3. [Flujo de Cambios: BD → Backend → Frontend](#flujo-de-cambios-bd--backend--frontend)
4. [Plantillas de Solicitud por Capa](#plantillas-de-solicitud-por-capa)
5. [Ejemplos Prácticos](#ejemplos-prácticos)
6. [Validación y Testing](#validación-y-testing)
7. [Scripts SQL: Creación vs Alteración](#scripts-sql-creación-vs-alteración)

---

## 1. PANORAMA GENERAL

### ¿Por qué usar Claude Code?

Claude Code es ideal para:

✅ **Generar scripts SQL** de creación y alteración de tablas (con comentarios de negocio)  
✅ **Crear clases Spring Boot** (Controllers, Services, Repositories, Entities, DTOs)  
✅ **Generar componentes Angular 17** (TypeScript, templates, CSS)  
✅ **Implementar validaciones** en cada capa (BD, Backend, Frontend)  
✅ **Generar tests unitarios** (JUnit para Java, Jasmine para Angular)  
✅ **Documentar cambios** en OpenAPI/Swagger  

### ¿Cuándo NO usar Claude Code?

❌ Cambios complejos en infraestructura (DevOps, Docker, Kubernetes)  
❌ Optimizaciones de performance avanzadas (índices especializados, particionamiento)  
❌ Debugging interactivo de errores en vivo  
❌ Problemas de seguridad críticos o configuración de autenticación compleja  

---

## 2. MEJORES PRÁCTICAS PARA SOLICITUDES A CLAUDE CODE

### 🎯 Regla #1: Sé Específico y Contextual

**Mal:**
```
"Necesito crear una tabla en MySQL para usuarios"
```

**Bien:**
```
"Necesito crear una tabla MySQL llamada 'departamentos' con campos:
- id (PK, auto_increment)
- nombre (varchar 100, único)
- descripcion (text, nullable)
- estado (enum: 'activo', 'inactivo', default 'activo')
- fecha_creacion (timestamp, default current_timestamp)
- Para el módulo de Gestión Administrativa de SEMANSAC
- Incluir índices en (nombre, estado) para búsquedas frecuentes"
```

### 🎯 Regla #2: Proporciona Contexto de Negocio

Siempre menciona:
- **¿Para quién es?** (Usuario experto SEMANSAC, administrador, etc.)
- **¿Qué problema resuelve?** (gestión de permisos, reporte de datos, etc.)
- **¿Hay regulaciones o restricciones?** (datos confidenciales, auditoría, etc.)

### 🎯 Regla #3: Solicita Salida Estructurada

En lugar de decir "crea un controller", pide:

```
"Crea un Spring Boot REST Controller con:
1. Endpoint GET /api/v1/departamentos (listar todos)
2. Endpoint GET /api/v1/departamentos/{id} (detalle)
3. Endpoint POST /api/v1/departamentos (crear)
4. Endpoint PUT /api/v1/departamentos/{id} (actualizar)
5. Endpoint DELETE /api/v1/departamentos/{id} (eliminar)
6. Validaciones en DTO (Bean Validation)
7. Respuestas HTTP correctas (201 Created, 204 No Content, 404 Not Found)
8. Documentación Swagger @ApiOperation"
```

### 🎯 Regla #4: Pide Scripts de Migración, No Solo DDL

```
"Crea un script SQL de migración (tipo Flyway) que:
1. Cree la tabla departamentos
2. Añada restricciones FK a tabla empleados si existen
3. Incluya datos de inicialización (departamentos estándar SEMANSAC)
4. Tenga comentarios explicativos"
```

### 🎯 Regla #5: Solicita Validaciones en Múltiples Capas

**Capas de validación necesarias:**

```
1. Frontend (Angular):
   - Validación en formularios (HTML5 + Angular Validators)
   - Mostrar errores en tiempo real
   
2. Backend (Spring Boot):
   - Validación de DTO con @Valid @Validated
   - Lógica de negocio en Service
   - Manejo de excepciones personalizado
   
3. Base de Datos:
   - Constraints (PK, FK, UNIQUE, CHECK)
   - Triggers si es necesario (auditoría)
```

---

## 3. FLUJO DE CAMBIOS: BD → BACKEND → FRONTEND

### Orden Recomendado:

```
PASO 1: Base de Datos (MySQL)
├─ Script de creación / alteración
├─ Datos iniciales (si aplica)
└─ Validar con herramienta (MySQL Workbench, DBeaver)

PASO 2: Backend (Spring Boot Java)
├─ Entity JPA
├─ Repository (Spring Data JPA)
├─ DTO (Data Transfer Object)
├─ Service (lógica de negocio)
├─ Controller (REST endpoints)
├─ Exception handlers
└─ Documentación Swagger

PASO 3: Frontend (Angular 17)
├─ Service TypeScript (llamadas HTTP)
├─ Componentes
│  ├─ Listing (tabla, búsqueda, filtros)
│  ├─ Form (crear/editar, validaciones)
│  └─ Detail (vista detalle)
├─ Guards y Interceptors
├─ Modelos/Interfaces TypeScript
└─ Estilos (CSS/SCSS)
```

**¿Por qué de atrás hacia adelante?**
- La BD define el contrato de datos
- Spring Boot traduce esa BD a servicios REST
- Angular consume esos servicios
- Si cambias la BD después, tienes que rehacer todo

---

## 4. PLANTILLAS DE SOLICITUD POR CAPA

### 🗄️ TEMPLATE: Cambios en Base de Datos MySQL

```markdown
## Solicitud: [Nombre Descriptivo del Cambio]

### Contexto
- Módulo SEMANSAC afectado: [Gestión Administrativa / Reportes / etc]
- Razón del cambio: [Aprobado en Sprint Review #N, usuario experto solicita...]
- Impacto: [Nuevos campos / Nueva tabla / Relación con 5+ tablas]

### Especificación BD

#### 1. Crear Tabla: `nombre_tabla`
```sql
-- Campos
- `id` INT PRIMARY KEY AUTO_INCREMENT
- `campo1` VARCHAR(100) NOT NULL, Único
- `campo2` DATETIME DEFAULT CURRENT_TIMESTAMP
- `campo_estado` ENUM('activo','inactivo') DEFAULT 'activo'
- `fk_referencia` INT, Foreign Key a tabla_referencia(id)

-- Índices
- Índice en (campo1, campo_estado) para búsquedas comunes

-- Comentarios
- Esta tabla almacena [descripción de negocio]
- Relacionada con: tabla_a, tabla_b
- Volumen esperado: [pequeño <1K / medio 1K-100K / grande >100K]
```

#### 2. Alterar Tabla: `tabla_existente`
```sql
-- Añadir columna
- `nueva_columna` VARCHAR(255) NULL AFTER columna_referencia

-- Cambiar constraint
- Hacer `campo` NOT NULL (o NULL si aplica)

-- Añadir índice
- CREATE INDEX idx_busqueda ON tabla(campo1, campo2)
```

#### 3. Datos Iniciales (si aplica)
```sql
INSERT INTO tabla VALUES (1, 'Valor1', ...), (2, 'Valor2', ...)
```

### Solicitud Clara
- ¿Necesito solo el script de creación/alteración?
- ¿Necesito datos de inicialización?
- ¿Necesito script de rollback?
- ¿Necesito Flyway/Liquibase migration file?

### Validaciones Esperadas
- Constraints a nivel BD (FK, UNIQUE, CHECK)
- Triggers de auditoría (si aplica)
```

---

### 🔧 TEMPLATE: Cambios en Spring Boot Backend

```markdown
## Solicitud: [Nombre Descriptivo]

### Contexto
- Funcionalidad: [Crear / Actualizar / Eliminar departamentos]
- Tabla BD asociada: `departamentos`
- Módulo Angular que consume: [gestion-departamentos]
- Autenticación requerida: [SÍ / NO] → Rol: [ADMIN / USER / etc]

### Especificación Backend

#### 1. Entity JPA
```java
@Entity
@Table(name = "departamentos")
public class Departamento {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;
    
    @Column(nullable = false, unique = true, length = 100)
    private String nombre;
    
    @Enumerated(EnumType.STRING)
    @Column(columnDefinition = "ENUM('activo','inactivo')")
    private Estado estado;
    
    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime fechaCreacion;
    
    // Relaciones con otras entidades
    @OneToMany(mappedBy = "departamento")
    private Set<Empleado> empleados;
}
```

#### 2. DTO (Data Transfer Object)
```java
// DepartamentoDTO (para HTTP response)
public class DepartamentoDTO {
    private Integer id;
    private String nombre;
    private String estado;
    private LocalDateTime fechaCreacion;
}

// CrearDepartamentoRequest (para HTTP POST/PUT)
@Data
public class CrearDepartamentoRequest {
    @NotBlank(message = "El nombre es requerido")
    @Length(min = 3, max = 100)
    private String nombre;
    
    @NotNull(message = "El estado es requerido")
    private Estado estado;
}
```

#### 3. Repository
```java
public interface DepartamentoRepository extends JpaRepository<Departamento, Integer> {
    Optional<Departamento> findByNombre(String nombre);
    List<Departamento> findByEstado(Estado estado);
    // Custom queries si es necesario
}
```

#### 4. Service
```java
public interface DepartamentoService {
    List<DepartamentoDTO> listarTodos();
    DepartamentoDTO obtenerPorId(Integer id);
    DepartamentoDTO crear(CrearDepartamentoRequest request);
    DepartamentoDTO actualizar(Integer id, CrearDepartamentoRequest request);
    void eliminar(Integer id);
}

@Service
public class DepartamentoServiceImpl implements DepartamentoService {
    @Autowired
    private DepartamentoRepository repository;
    
    // Implementar cada método con:
    // - Validación de negocio
    // - Manejo de excepciones
    // - Logging
    // - Mapeo Entity <-> DTO
}
```

#### 5. Controller REST
```java
@RestController
@RequestMapping("/api/v1/departamentos")
@Api(tags = "Departamentos")
public class DepartamentoController {
    
    @GetMapping
    @ApiOperation("Listar todos los departamentos")
    public ResponseEntity<List<DepartamentoDTO>> listar() { }
    
    @GetMapping("/{id}")
    @ApiOperation("Obtener departamento por ID")
    public ResponseEntity<DepartamentoDTO> obtenerPorId(@PathVariable Integer id) { }
    
    @PostMapping
    @ApiOperation("Crear nuevo departamento")
    public ResponseEntity<DepartamentoDTO> crear(@Valid @RequestBody CrearDepartamentoRequest req) { }
    
    @PutMapping("/{id}")
    @ApiOperation("Actualizar departamento")
    public ResponseEntity<DepartamentoDTO> actualizar(@PathVariable Integer id, @Valid @RequestBody CrearDepartamentoRequest req) { }
    
    @DeleteMapping("/{id}")
    @ApiOperation("Eliminar departamento")
    public ResponseEntity<Void> eliminar(@PathVariable Integer id) { }
}
```

#### 6. Exception Handler (Opcional pero recomendado)
```java
@RestControllerAdvice
public class GlobalExceptionHandler {
    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleNotFound(ResourceNotFoundException ex) { }
    
    @ExceptionHandler(ValidationException.class)
    public ResponseEntity<ErrorResponse> handleValidation(ValidationException ex) { }
}
```

#### 7. Documentación Swagger
- Cada endpoint debe tener @ApiOperation, @ApiResponses
- DTOs documentados con @ApiModelProperty

### Solicitud Clara
- ¿Necesito Entity + Repository + Service + Controller?
- ¿Necesito validaciones de negocio específicas?
- ¿Necesito integración con otros servicios?
- ¿Necesito auditoría/logging?
- ¿Necesito tests unitarios?
```

---

### 🎨 TEMPLATE: Cambios en Angular 17 Frontend

```markdown
## Solicitud: [Nombre Descriptivo]

### Contexto
- Módulo Angular: [gestion-administrativa/departamentos]
- Endpoint Backend consumido: GET/POST/PUT/DELETE /api/v1/departamentos
- Tipo de componente: [Listado / Formulario / Detalle / Dashboard]
- Requisitos especiales: [Exportar Excel / Gráficos / Filtros avanzados]

### Especificación Frontend

#### 1. Modelo/Interfaz TypeScript
```typescript
// src/app/models/departamento.model.ts
export interface Departamento {
    id: number;
    nombre: string;
    estado: 'activo' | 'inactivo';
    fechaCreacion: Date;
}

export interface CrearDepartamentoRequest {
    nombre: string;
    estado: 'activo' | 'inactivo';
}
```

#### 2. Service
```typescript
// src/app/services/departamento.service.ts
@Injectable({ providedIn: 'root' })
export class DepartamentoService {
    private apiUrl = 'http://localhost:8080/api/v1/departamentos';
    
    constructor(private http: HttpClient) {}
    
    listarTodos(): Observable<Departamento[]> { }
    obtenerPorId(id: number): Observable<Departamento> { }
    crear(req: CrearDepartamentoRequest): Observable<Departamento> { }
    actualizar(id: number, req: CrearDepartamentoRequest): Observable<Departamento> { }
    eliminar(id: number): Observable<void> { }
}
```

#### 3. Componentes

##### 3.1 Componente de Listado
```typescript
@Component({
    selector: 'app-departamento-lista',
    templateUrl: './departamento-lista.component.html',
    styleUrls: ['./departamento-lista.component.scss']
})
export class DepartamentoListaComponent implements OnInit {
    departamentos$: Observable<Departamento[]>;
    filtro = new FormControl('');
    
    constructor(private service: DepartamentoService, private router: Router) {}
    
    ngOnInit() {
        // Cargar listado con filtros
        this.departamentos$ = this.filtro.valueChanges.pipe(
            startWith(''),
            switchMap(filtro => this.service.listarTodos()) // Aplicar filtro
        );
    }
    
    crearNuevo() { this.router.navigate(['/departamentos/nuevo']); }
    editar(id: number) { this.router.navigate(['/departamentos', id, 'editar']); }
    eliminar(id: number) { /* confirmación + llamada a service */ }
}
```

##### 3.2 Componente de Formulario
```typescript
@Component({
    selector: 'app-departamento-form',
    templateUrl: './departamento-form.component.html',
    styleUrls: ['./departamento-form.component.scss']
})
export class DepartamentoFormComponent implements OnInit {
    form: FormGroup;
    cargando = false;
    
    constructor(
        private fb: FormBuilder,
        private service: DepartamentoService,
        private router: Router,
        private route: ActivatedRoute
    ) {
        this.form = this.fb.group({
            nombre: ['', [Validators.required, Validators.minLength(3)]],
            estado: ['activo', Validators.required]
        });
    }
    
    ngOnInit() {
        // Si es edición, cargar datos existentes
        const id = this.route.snapshot.paramMap.get('id');
        if (id) {
            this.service.obtenerPorId(+id).subscribe(data => {
                this.form.patchValue(data);
            });
        }
    }
    
    guardar() {
        if (this.form.invalid) return;
        // POST o PUT según corresponda
    }
}
```

##### 3.3 Template HTML (Listado)
```html
<div class="container">
    <h2>Gestión de Departamentos</h2>
    
    <div class="filtros">
        <input type="text" [formControl]="filtro" placeholder="Buscar...">
        <button (click)="crearNuevo()" class="btn-primary">+ Nuevo Departamento</button>
    </div>
    
    <table class="table" *ngIf="(departamentos$ | async) as list">
        <thead>
            <tr>
                <th>ID</th>
                <th>Nombre</th>
                <th>Estado</th>
                <th>Fecha Creación</th>
                <th>Acciones</th>
            </tr>
        </thead>
        <tbody>
            <tr *ngFor="let dept of list">
                <td>{{ dept.id }}</td>
                <td>{{ dept.nombre }}</td>
                <td>
                    <span [ngClass]="dept.estado === 'activo' ? 'badge-success' : 'badge-danger'">
                        {{ dept.estado }}
                    </span>
                </td>
                <td>{{ dept.fechaCreacion | date:'short' }}</td>
                <td>
                    <button (click)="editar(dept.id)" class="btn-sm">Editar</button>
                    <button (click)="eliminar(dept.id)" class="btn-sm btn-danger">Eliminar</button>
                </td>
            </tr>
        </tbody>
    </table>
</div>
```

#### 4. Guards y Interceptors (si aplica)
```typescript
// Guard: verificar rol de usuario
@Injectable()
export class AdminGuard implements CanActivate {
    canActivate(): boolean { /* verificar rol ADMIN */ }
}

// Interceptor: agregar token JWT a peticiones
@Injectable()
export class JwtInterceptor implements HttpInterceptor {
    intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> { }
}
```

#### 5. Estilos (SCSS)
```scss
.container {
    max-width: 1200px;
    margin: 0 auto;
    padding: 20px;
    
    h2 {
        color: #1B3A6B;
        margin-bottom: 20px;
    }
    
    .filtros {
        display: flex;
        gap: 10px;
        margin-bottom: 20px;
        
        input {
            flex: 1;
            padding: 10px;
            border: 1px solid #ddd;
            border-radius: 4px;
        }
    }
    
    .table {
        width: 100%;
        border-collapse: collapse;
        
        th { background-color: #D9E8F7; font-weight: bold; }
        td { padding: 12px; border-bottom: 1px solid #ddd; }
        
        .badge-success { background-color: #d4edda; color: #155724; }
        .badge-danger { background-color: #f8d7da; color: #721c24; }
    }
    
    .btn-sm {
        padding: 6px 12px;
        font-size: 12px;
        border: none;
        cursor: pointer;
    }
}
```

### Solicitud Clara
- ¿Necesito componentes CRUD completos?
- ¿Necesito validaciones de formulario en tiempo real?
- ¿Necesito gestión de estado (NgRx) o solo services con RxJS?
- ¿Necesito traducción i18n?
- ¿Necesito tests unitarios (Jasmine/Karma)?
- ¿Material Design o CSS custom?
```

---

## 5. EJEMPLOS PRÁCTICOS

### Ejemplo 1: Agregar Campo "Teléfono" a Tabla Empleados

#### Paso 1: BD MySQL
```sql
-- Script de migración (V20240521__add_telefono_to_empleados.sql)
ALTER TABLE empleados ADD COLUMN telefono VARCHAR(20) NULL AFTER email;
ALTER TABLE empleados ADD INDEX idx_telefono (telefono);

-- Rollback (si es necesario)
ALTER TABLE empleados DROP COLUMN telefono;
```

**Solicitud a Claude Code:**
```
"Necesito un script SQL para agregar un campo 'telefono' a la tabla 'empleados' en SEMANSAC.
- Campo: telefono VARCHAR(20), nullable
- Posición: después de email
- Índice: sí, para búsquedas por teléfono
- Nota: algunos empleados no tienen teléfono registrado
- Incluir script de rollback"
```

#### Paso 2: Backend Spring Boot

**Solicitud a Claude Code:**
```
"Actualiza la entidad Empleado en Spring Boot para incluir el campo telefono.
- Añade @Column(length = 20) private String telefono; en la entidad
- Actualiza EmpleadoDTO para incluir telefono
- Actualiza EmpleadoRepository si es necesario
- NO necesito cambios en endpoints (GET/POST/PUT ya existen)"
```

#### Paso 3: Frontend Angular

**Solicitud a Claude Code:**
```
"Actualiza el formulario de edición de empleado en Angular 17 para incluir campo teléfono.
- Añade campo input type='tel' en el formulario
- Validación: opcional pero si se ingresa, debe ser formato válido (10-20 dígitos)
- Añade el campo a la tabla de listado
- Actualiza la interfaz Empleado en TypeScript"
```

---

### Ejemplo 2: Nueva Funcionalidad: Módulo de Reportes

#### Paso 1: BD MySQL
```
"Crea las tablas para un módulo de Reportes en SEMANSAC:

1. Tabla 'reportes'
   - id (PK)
   - nombre (varchar 150, único)
   - descripcion (text)
   - tipo (enum: 'pdf', 'excel', 'json')
   - usuario_creador_id (FK a usuarios)
   - fecha_creacion (timestamp)
   - estado (enum: 'activo', 'inactivo')

2. Tabla 'reportes_parametros'
   - id (PK)
   - reporte_id (FK)
   - nombre_parametro (varchar 100)
   - tipo_parametro (enum: 'texto', 'fecha', 'numero')
   - obligatorio (boolean, default true)

3. Tabla 'reportes_ejecuciones'
   - id (PK)
   - reporte_id (FK)
   - usuario_id (FK a usuarios)
   - fecha_ejecucion (timestamp)
   - estado_ejecucion (enum: 'pendiente', 'en_proceso', 'completado', 'error')
   - ruta_archivo (varchar 500, nullable)
   - error_mensaje (text, nullable)

Incluir comentarios explicativos y relaciones FK apropiadas."
```

#### Paso 2: Backend Spring Boot
```
"Crea el backend para la funcionalidad de Reportes:

Entities:
- Reporte, ReporteParametro, ReporteEjecucion

Services:
- ReporteService: listar, crear, actualizar, eliminar, ejecutar reporte
- ReporteEjecucionService: consultar historia de ejecuciones

Controllers:
- ReporteController: CRUD + endpoint para ejecutar reporte
  POST /api/v1/reportes/{id}/ejecutar con parámetros

DTOs:
- ReporteDTO, CrearReporteRequest, ReporteEjecucionDTO

Validaciones:
- Nombre de reporte único
- Tipo de reporte válido
- Parámetros requeridos presentes

No incluyas generación de archivos PDF/Excel aún (eso es fase 2)"
```

#### Paso 3: Frontend Angular
```
"Crea componentes Angular 17 para gestionar Reportes:

Componentes:
1. reporte-lista: tabla de reportes disponibles, búsqueda, crear nuevo
2. reporte-editor: formulario para crear/editar reportes
3. reporte-ejecutor: formulario dinámico para parámetros y botón ejecutar
4. reporte-historial: tabla de ejecuciones previas

Funcionalidades:
- Listar reportes disponibles
- Crear nuevo reporte
- Editar parámetros de un reporte
- Ejecutar reporte (modal con formulario dinámico de parámetros)
- Ver historial de ejecuciones
- Descargar archivo resultado (si existe)

Usa RxJS + TypeScript, Bootstrap o Material Design"
```

---

## 6. VALIDACIÓN Y TESTING

### Testing en Spring Boot

**Solicitud a Claude Code:**
```
"Crea tests unitarios para DepartamentoService:

- Test para listar todos los departamentos
- Test para obtener por ID (caso exitoso y 404)
- Test para crear (válido e inválido)
- Test para actualizar (verificar que actualiza solo campos permitidos)
- Test para eliminar (verificar cascada si hay FK)

Usa JUnit 5, Mockito, y verifica:
- Métodos del repository fueron llamados correctamente
- DTOs se mapean bien
- Excepciones se lanzan correctamente"
```

### Testing en Angular

**Solicitud a Claude Code:**
```
"Crea tests en Jasmine para DepartamentoListaComponent:

- Test para ngOnInit (verifica que cargue departamentos)
- Test para filtro (verifica que busque por nombre)
- Test para crear nuevo (verifica que navegue a formulario)
- Test para editar (verifica que pase ID correcto)
- Test para eliminar (verifica confirmación)

Usa TestBed, HttpClientTestingModule, y MockService"
```

---

## 7. SCRIPTS SQL: CREACIÓN VS ALTERACIÓN

### 7.1 Script de CREACIÓN (Nueva Tabla)

```sql
-- V1__initial_schema.sql (Flyway migration)

/*
 * Tabla: usuarios
 * Descripción: Almacena usuarios del sistema SEMANSAC
 * Autor: SEMANSAC Team
 * Fecha: 2024-05-21
 * Versión: 1.0
 */

CREATE TABLE IF NOT EXISTS usuarios (
    id INT NOT NULL AUTO_INCREMENT,
    nombre_usuario VARCHAR(50) NOT NULL UNIQUE COMMENT 'Username único para login',
    email VARCHAR(120) NOT NULL UNIQUE COMMENT 'Email del usuario',
    contrasena_hash VARCHAR(255) NOT NULL COMMENT 'Password hasheado con bcrypt',
    nombre_completo VARCHAR(120) NOT NULL COMMENT 'Nombre y apellidos',
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Cuándo se creó la cuenta',
    fecha_ultima_acceso DATETIME NULL COMMENT 'Última fecha de login',
    estado ENUM('activo', 'inactivo', 'bloqueado') NOT NULL DEFAULT 'activo' COMMENT 'Estado de la cuenta',
    PRIMARY KEY (id),
    INDEX idx_email (email),
    INDEX idx_estado (estado),
    INDEX idx_fecha_creacion (fecha_creacion)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
COMMENT='Tabla de usuarios del sistema SEMANSAC';

-- Datos iniciales (opcional)
INSERT INTO usuarios (nombre_usuario, email, contrasena_hash, nombre_completo, estado) VALUES
('admin', 'admin@semansac.gob.pe', '$2a$10$...', 'Administrador Sistema', 'activo'),
('user001', 'user001@semansac.gob.pe', '$2a$10$...', 'Usuario Prueba', 'activo');
```

### 7.2 Script de ALTERACIÓN (Modificar Tabla Existente)

```sql
-- V2__add_telefono_to_usuarios.sql

/*
 * Alter Table: usuarios
 * Cambio: Añadir campo teléfono
 * Razón: Solicitud del usuario experto SEMANSAC en Sprint Review #5
 * Autor: SEMANSAC Team
 * Fecha: 2024-05-21
 */

-- PASO 1: Añadir la columna
ALTER TABLE usuarios 
ADD COLUMN telefono VARCHAR(20) NULL COMMENT 'Teléfono de contacto'
AFTER email;

-- PASO 2: Crear índice para búsquedas frecuentes
CREATE INDEX idx_telefono ON usuarios(telefono);

-- PASO 3: Verificar integridad
-- SELECT COUNT(*) FROM usuarios WHERE telefono IS NOT NULL;

-- Rollback (guardar para casos de emergencia)
-- ALTER TABLE usuarios DROP COLUMN telefono;
-- DROP INDEX idx_telefono ON usuarios;
```

### 7.3 Script de MIGRACIÓN COMPLEJA (Cambio Estructural)

```sql
-- V3__refactor_roles_permisos.sql

/*
 * Refactor: Sistema de Roles y Permisos
 * Cambio: Pasar de rol simple a tabla de roles con permisos granulares
 * Razón: Necesario para auditoría y control de acceso
 * Impacto: Tabla usuarios, tabla roles (nueva), tabla rol_permisos (nueva)
 */

-- PASO 1: Crear tabla de roles
CREATE TABLE IF NOT EXISTS roles (
    id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL UNIQUE,
    descripcion TEXT,
    fecha_creacion DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_nombre (nombre)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- PASO 2: Crear tabla de permisos
CREATE TABLE IF NOT EXISTS permisos (
    id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    codigo VARCHAR(100) NOT NULL UNIQUE COMMENT 'Ej: CREAR_EMPLEADO, EDITAR_REPORTE',
    descripcion VARCHAR(255),
    modulo VARCHAR(50) COMMENT 'Módulo al que pertenece',
    INDEX idx_modulo (modulo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- PASO 3: Crear tabla de relación rol-permisos
CREATE TABLE IF NOT EXISTS rol_permisos (
    id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    rol_id INT NOT NULL,
    permiso_id INT NOT NULL,
    fecha_asignacion DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (rol_id) REFERENCES roles(id) ON DELETE CASCADE,
    FOREIGN KEY (permiso_id) REFERENCES permisos(id) ON DELETE CASCADE,
    UNIQUE KEY uq_rol_permiso (rol_id, permiso_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- PASO 4: Crear tabla de asignación usuario-roles
CREATE TABLE IF NOT EXISTS usuario_roles (
    id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,
    rol_id INT NOT NULL,
    fecha_asignacion DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (rol_id) REFERENCES roles(id) ON DELETE CASCADE,
    UNIQUE KEY uq_usuario_rol (usuario_id, rol_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- PASO 5: Insertar roles estándar
INSERT INTO roles (nombre, descripcion) VALUES
('ADMIN', 'Administrador del sistema con acceso completo'),
('GESTOR', 'Usuario gestor con permisos limitados'),
('CONSULTA', 'Usuario de solo lectura'),
('AUDITOR', 'Usuario de auditoría');

-- PASO 6: Insertar permisos iniciales
INSERT INTO permisos (codigo, descripcion, modulo) VALUES
('CREAR_EMPLEADO', 'Crear nuevo empleado', 'RRHH'),
('EDITAR_EMPLEADO', 'Editar datos de empleado', 'RRHH'),
('ELIMINAR_EMPLEADO', 'Eliminar empleado', 'RRHH'),
('VER_REPORTES', 'Ver reportes del sistema', 'REPORTES'),
('CREAR_REPORTE', 'Crear nuevos reportes', 'REPORTES');

-- PASO 7: Asignar permisos a roles
INSERT INTO rol_permisos (rol_id, permiso_id)
SELECT r.id, p.id FROM roles r, permisos p
WHERE r.nombre = 'ADMIN';  -- Admin tiene todos

INSERT INTO rol_permisos (rol_id, permiso_id)
SELECT r.id, p.id FROM roles r, permisos p
WHERE r.nombre = 'GESTOR' AND p.codigo IN ('CREAR_EMPLEADO', 'EDITAR_EMPLEADO', 'VER_REPORTES');

-- PASO 8: Migrar datos existentes (si existen usuarios con rol anterior)
-- Nota: esto depende de cómo estaba estructurado antes

-- PASO 9: Verificación
SELECT 
    u.nombre_usuario,
    GROUP_CONCAT(r.nombre) as roles,
    GROUP_CONCAT(p.codigo) as permisos
FROM usuarios u
LEFT JOIN usuario_roles ur ON u.id = ur.usuario_id
LEFT JOIN roles r ON ur.rol_id = r.id
LEFT JOIN rol_permisos rp ON r.id = rp.rol_id
LEFT JOIN permisos p ON rp.permiso_id = p.id
GROUP BY u.id;

-- ROLLBACK (si es necesario)
-- DROP TABLE IF EXISTS usuario_roles;
-- DROP TABLE IF EXISTS rol_permisos;
-- DROP TABLE IF EXISTS permisos;
-- DROP TABLE IF EXISTS roles;
```

---

## 8. CHECKLIST: ANTES DE PEDIR CAMBIOS A CLAUDE CODE

### ✅ Preparación

- [ ] He documentado el cambio solicitado en el Sprint Review
- [ ] Tengo claridad en las 3 capas afectadas (BD / Backend / Frontend)
- [ ] He definido validaciones en cada capa
- [ ] He documentado las relaciones entre entidades
- [ ] Tengo ejemplos de datos de prueba

### ✅ Solicitud

- [ ] Mi solicitud es específica y contextual
- [ ] He proporcionado nombres de tablas, campos, endpoints
- [ ] He mencionado módulos Angular y controladores Spring
- [ ] He solicitado validaciones y manejo de excepciones
- [ ] He pedido documentación Swagger/OpenAPI

### ✅ Entrega de Claude Code

- [ ] El script SQL es compatible con Flyway (migrations)
- [ ] Las entities JPA están bien anotadas
- [ ] Los endpoints REST siguen REST conventions
- [ ] Los DTOs tienen Bean Validation @Valid
- [ ] Los componentes Angular usan RxJS Observables
- [ ] Hay validaciones en formularios HTML5

### ✅ Testing

- [ ] He generado tests unitarios en Backend (JUnit 5)
- [ ] He generado tests en Frontend (Jasmine)
- [ ] He probado los endpoints con Postman/Insomnia
- [ ] He verificado que las validaciones funcionan

### ✅ Documentación

- [ ] El código tiene comentarios en español
- [ ] He documentado la URL de endpoints en Swagger
- [ ] He actualizado el README del proyecto
- [ ] He documentado cambios en Git (commits descriptivos)

---

## 9. REFERENCIAS Y MEJORES PRÁCTICAS

### Base de Datos MySQL

- **Naming**: tablas en plural snake_case (`usuarios`, `empleados`)
- **Campos**: snake_case, siempre con tipo explícito (INT, VARCHAR)
- **Keys**: PK auto_increment, FK con ON DELETE CASCADE/RESTRICT
- **Índices**: en columnas de búsqueda frecuente
- **Charset**: utf8mb4_unicode_ci para soportar caracteres especiales

### Spring Boot

- **Layers**: Controller → Service → Repository
- **DTOs**: separar Entity de los objetos que viajan por HTTP
- **Validación**: @Valid en controller + Bean Validation en DTO
- **Exceptions**: excepciones personalizadas + GlobalExceptionHandler
- **Documentación**: Swagger @Api @ApiOperation en controllers

### Angular 17

- **Services**: inyectar HttpClient, exponer Observables
- **Components**: dumb/smart pattern, usar OnPush change detection
- **Validación**: Reactive Forms (FormGroup + FormBuilder)
- **RxJS**: usar operators como switchMap, startWith, tap
- **Testing**: TestBed para componentes, HttpClientTestingModule para services

---

## 10. CONTACTO Y PREGUNTAS FRECUENTES

### P: ¿Debo pedir toda la funcionalidad de una vez?
**R:** Mejor en partes. Ejemplo: primero BD + Entity + Repository, luego Service + Controller, finalmente Frontend.

### P: ¿Qué pasa si Claude Code genera código incompleto?
**R:** Continúa la conversación: "Falta implementar [funcionalidad], agregalo al código anterior"

### P: ¿Necesito aprobar cada script SQL antes de ejecutarlo?
**R:** **SÍ, siempre.** Revisa:
- ¿Tiene rollback?
- ¿Está respaldada la BD?
- ¿Se ejecuta en ambiente de DEV primero?

### P: ¿Cómo manejamos cambios en la BD cuando ya hay datos en producción?
**R:** Siempre usa migrations (Flyway), no DDL directo.

---

**Documento Versión:** 1.0  
**Última Actualización:** Mayo 21, 2024  
**Proyecto:** semanAppv7GitHub - SEMANSAC  
**Autor:** SEMANSAC Technical Team
