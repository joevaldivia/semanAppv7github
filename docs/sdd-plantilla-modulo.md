# SPEC — Módulo: [NOMBRE DEL MÓDULO]

> Completa esta ficha ANTES de escribir cualquier código.
> Si no puedes completar una sección, investígala primero.

---

## 1. RESUMEN

| Campo | Valor |
|-------|-------|
| Nombre del módulo | |
| Tabla MySQL principal | |
| Controller Spring Boot | |
| URL base del API | `/api/v1/` |
| Componente Angular | `src/app/[nombre]/` |
| Fecha | |

**Descripción en una línea:**
> ¿Qué hace este módulo? ¿Para quién?

---

## 2. CONTRATO DE BASE DE DATOS

> Ejecuta `DESCRIBE semanmro.[tabla];` y copia el resultado aquí.

```sql
DESCRIBE semanmro.[tabla];
```

| Columna | Tipo MySQL | Nullable | Default | Notas |
|---------|-----------|----------|---------|-------|
| id | BIGINT | NO | AUTO_INCREMENT | PK |
| ... | | | | |

**ENUMs y valores permitidos:**
```
columna_rol: ENUM('admin','supervisor','usuario','invitado')
columna_estado: ENUM('ACTIVO','INACTIVO')
```

**Claves foráneas:**
```
personal_id → personal_mro.id  (nullable: SÍ/NO)
```

---

## 3. CONTRATO DE CAMPOS (Angular ↔ Java ↔ MySQL)

> Esta tabla evita el 90% de los bugs de integración.

| Campo Angular (modelo .ts) | Campo Java (entity) | Columna MySQL | Tipo Angular | Tipo Java | Nullable |
|---------------------------|---------------------|---------------|-------------|-----------|----------|
| `id` | `id` | `id` | `number = 0` | `Long` | NO |
| `password_hash` | `password_hash` | `password_hash` | `string = ''` | `String` | NO |
| `personalId` | `personalId` | `personal_id` | `number \| null = null` | `Integer` | SÍ |
| ... | | | | | |

**Regla de oro:** Si el nombre del campo difiere entre capas, documéntalo aquí.

---

## 4. ENDPOINTS DEL API

| Método | URL | Body (Angular envía) | Respuesta | Notas |
|--------|-----|---------------------|-----------|-------|
| GET | `/api/v1/[recurso]` | — | `[Modelo][]` | Lista completa |
| GET | `/api/v1/[recurso]/{id}` | — | `[Modelo]` | Por ID |
| POST | `/api/v1/[recurso]` | `[Modelo]` | `[Modelo]` | Crear |
| PUT | `/api/v1/[recurso]/{id}` | `[Modelo]` | `[Modelo]` | Editar |
| DELETE | `/api/v1/[recurso]/{id}` | — | `{ deleted: true }` | Eliminar |

**Anotaciones Spring Boot requeridas:**
```java
@RestController
@CrossOrigin(origins = "http://localhost:4200")
@RequestMapping("/api/v1/[recurso]")   // ← SIEMPRE a nivel de clase
public class [Nombre]Controller { ... }
```

---

## 5. MODELO ANGULAR

```typescript
// src/app/models/[nombre].ts
export class [Nombre] {
  id: number = 0;
  // Copiar campos del contrato sección 3
  // Usar inicializadores, NUNCA field!: type
}
```

---

## 6. LÓGICA DE NEGOCIO

**Campos calculados / procesados en backend:**

| Campo | Quién lo calcula | Cómo |
|-------|-----------------|------|
| `password_hash` | Backend | `passwordService.hashPassword(textoPlano)` |
| `fecha_registro` | Backend | `LocalDateTime.now()` al crear |
| `id` | MySQL | `AUTO_INCREMENT` |

**Validaciones requeridas (antes de guardar):**
- [ ] Campo X es obligatorio
- [ ] Campo Y debe ser único (verificar con `existsByX()`)
- [ ] Campo Z debe estar en el ENUM

---

## 7. COMPONENTE ANGULAR

**Archivos a crear:**
```
src/app/[nombre]/
  [nombre]-list/
    [nombre]-list.component.ts
    [nombre]-list.component.html
    [nombre]-list.component.css
  [nombre].service.ts    → en src/app/services/
```

**Ruta a agregar en `app.routes.ts`:**
```typescript
{ path: '[nombre]', component: [Nombre]ListComponent, canActivate: [authGuard] }
```

**¿Aparece en el menú lateral?**
- [ ] Sí → agregar en `app.component.ts` navItems
- [ ] No → solo accesible por ruta directa

**Filtros necesarios:**
- [ ] Búsqueda por texto libre
- [ ] Filtro por [campo]: valores posibles `[...]`

---

## 8. CHECKLIST ANTES DE EMPEZAR A CODIFICAR

### Base de datos
- [ ] La tabla existe en MySQL
- [ ] Los tipos de columna están verificados (`DESCRIBE tabla`)
- [ ] Los ENUMs tienen los valores exactos documentados
- [ ] Los campos nullable/not-null están identificados
- [ ] El script SQL de creación/alteración está listo

### Spring Boot
- [ ] El Controller tiene `@RequestMapping` a nivel de CLASE
- [ ] La entidad usa `GenerationType.IDENTITY` (no AUTO)
- [ ] Los campos nullable en MySQL son `nullable = true` en la entidad
- [ ] Los getters de campos NO persistidos tienen `@Transient`
- [ ] El método `update` actualiza TODOS los campos necesarios

### Angular
- [ ] El modelo usa inicializadores (`campo: string = ''`), no `campo!: string`
- [ ] Los valores de ENUMs en el template coinciden EXACTAMENTE con MySQL
- [ ] El servicio usa URLs relativas (`/api/v1/...`), nunca absolutas
- [ ] Los campos del modelo coinciden con los nombres que espera el backend

---

## 9. HISTORIAL DE DECISIONES

> Documenta por qué elegiste una solución sobre otra.

| Fecha | Decisión | Alternativa descartada | Razón |
|-------|----------|----------------------|-------|
| | | | |

---

## 10. BUGS CONOCIDOS / NOTAS POST-IMPLEMENTACIÓN

> Completa esta sección después de implementar.

- 
