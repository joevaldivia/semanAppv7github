# Guía de Proceso — Spec Driven Development
## SemanApp v7 — SEMANSAC MRO

---

## ¿Por qué SDD en este proyecto?

Sin especificación previa, los bugs más costosos aparecen en la **integración**:
- Angular envía `password` → Java espera `password_hash` → 2 horas perdidas
- MySQL tiene `ENUM('usuario')` → Angular envía `'user'` → error en producción
- `GenerationType.AUTO` → busca tabla `_seq` que no existe → 500 inexplicable

**Regla:** Si tardas más en depurar que en especificar, fallaste en el proceso.

---

## Los 4 documentos del proceso

### Documento 1: Module Spec (uno por módulo)
**Archivo:** `docs/spec-[nombre-modulo].md`
**Plantilla:** `docs/sdd-plantilla-modulo.md`
**Cuándo:** Antes de escribir la primera línea de código
**Quién lo llena:** Tú (desarrollador) + Claude juntos

---

### Documento 2: Field Contract (el más importante)
**Es la tabla de la sección 3 de la plantilla.**

Ejemplo real de lo que hubiera evitado los bugs de hoy:

```
| Angular (.ts)   | Java (entity)   | MySQL           | Nullable |
|-----------------|-----------------|-----------------|----------|
| password_hash   | password_hash   | password_hash   | NO       |
| personalId      | personalId      | personal_id     | SÍ ✓    |
| rol = 'usuario' | rol             | ENUM('usuario') | NO       |
```

**Sin este contrato → bugs garantizados.**

---

### Documento 3: API Contract (rápido, 5 minutos)
**Es la tabla de la sección 4 de la plantilla.**

La pregunta clave antes de codificar:
> "¿Qué URL exacta llama Angular y qué URL mapea Spring Boot?"

```
Angular llama:    POST /api/v1/usuarios
Spring Boot:      @RequestMapping("/api/v1/usuarios") en la CLASE
                  @PostMapping  en el método
                  → mapea a: POST /api/v1/usuarios  ✓
```

---

### Documento 4: Spec de un módulo ya construido (referencia)
Ver `docs/spec-usuarios.md` como ejemplo completo ya documentado.

---

## Flujo de trabajo recomendado

```
1. ESPECIFICAR (30 min)
   └── Llenar sdd-plantilla-modulo.md
   └── Ejecutar DESCRIBE tabla en MySQL
   └── Verificar ENUM values
   └── Completar Field Contract

2. REVISAR CON CLAUDE (10 min)
   └── Pegar la spec completa
   └── Preguntar: "¿ves algún problema antes de codificar?"
   └── Ajustar si hay observaciones

3. CODIFICAR (el tiempo que sea)
   └── Backend primero (entity + controller)
   └── Probar con Postman/curl antes de tocar Angular
   └── Frontend después

4. INTEGRAR Y PROBAR
   └── Verificar cada endpoint con la tabla de Field Contract
   └── Probar casos edge: campos null, ENUMs incorrectos, IDs inexistentes

5. DOCUMENTAR LO APRENDIDO
   └── Completar sección 10 de la plantilla (bugs conocidos)
   └── Actualizar memory del proyecto
```

---

## Cómo darle instrucciones a Claude efectivamente

### Para un módulo nuevo:
```
"Vamos a crear el módulo X.
Tabla MySQL: [pegar resultado de DESCRIBE tabla]
Controller existe: SÍ/NO, se llama [nombre], tiene @RequestMapping [ruta]
Campos especiales: [ENUMs, FKs, campos calculados]
¿Puedes revisar mi spec antes de empezar?"
```

### Para un bug:
```
"Tengo error en [módulo].
Error navegador: [texto exacto]
Error Spring Boot: [stack trace]
Código relevante: [método específico]
Datos en BD: [SELECT relevante]"
```

### Para una duda técnica:
```
"Tengo duda sobre [tema específico].
Contexto: [una oración]
Mi opción A: [...]
Mi opción B: [...]
¿Cuál recomiendas para este proyecto?"
```

---

## Los 10 bugs más comunes en este stack (y cómo evitarlos)

| # | Bug | Causa | Prevención |
|---|-----|-------|------------|
| 1 | 405 Method Not Allowed | `@PostMapping` sin prefijo en controller sin `@RequestMapping` de clase | Siempre `@RequestMapping` a nivel de clase |
| 2 | Data truncated for column 'rol' | ENUM en MySQL no coincide con valor Angular | Documentar ENUM antes de codificar |
| 3 | rawPassword cannot be null | Campo en Angular no coincide con campo en Java | Field Contract completo |
| 4 | Table '_seq' doesn't exist | `GenerationType.AUTO` en MySQL | Siempre usar `GenerationType.IDENTITY` |
| 5 | not-null property references null | Campo `nullable=false` en entidad pero null en BD | Revisar nullable en contrato |
| 6 | Could not locate setter method | Getter público en entidad JPA sin `@Transient` ni setter | Getter no persistido → `@Transient` |
| 7 | 500 en login después de cambios | `getPassword()` sobreescribe UserDetails | Nunca agregar `getPassword()` a entidad Usuarios sin `@Transient` |
| 8 | Filtros no ejecutan | `(ngModelChange)` se dispara antes de actualizar variable | Usar `(change)="var=$any($event.target).value; filter()"` |
| 9 | Tabla no actualiza | MatTableDataSource no detecta cambios | Usar array plano, no MatTableDataSource |
| 10 | URL absoluta en servicio | `http://localhost:8080/api/...` en servicio Angular | Siempre `/api/v1/...` relativo |

---

## Plantillas de spec ya creadas

| Módulo | Archivo | Estado |
|--------|---------|--------|
| (plantilla base) | `docs/sdd-plantilla-modulo.md` | ✅ Lista |
| Próximo módulo | `docs/spec-[nombre].md` | Pendiente |
