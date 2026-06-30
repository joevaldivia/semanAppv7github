import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface FilaPreview {
  numFila: number;
  personaMro: string;
  fecha: string;
  gerencia: string;
  cargo: string;
  tareaAsignada: string;
  descripcionTrabajo: string;
  horasEstimadas: string;
  horaInicio: string;
  horaFin: string;
  horasReales: string;
  diferencia: string;
  firma: string;
  observaciones: string;
  valida: boolean;
  errores: string[];
}

export interface PreviewResponse {
  totalFilas: number;
  filasValidas: number;
  filasConError: number;
  pendientesActuales: number;
  filas: FilaPreview[];
}

export interface MigracionResult {
  cargadas: number;
  insertados: number;
  omitidos: number;
  totalProcesados: number;
  mensaje: string;
}

export interface LogEntry {
  idLog: number;
  fechaLog: string;
  itId: number | null;
  resultado: string;
  mensaje: string;
}

export interface PersonaRef {
  id: number;
  nombre: string;
  apellido: string;
  cargo: string;
  gerencia: string;
  workshop: string;
}

@Injectable({ providedIn: 'root' })
export class MigrationService {
  private api = '/api/v1/migracion';

  constructor(private http: HttpClient) {}

  previewCSV(file: File): Observable<PreviewResponse> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<PreviewResponse>(`${this.api}/preview`, form);
  }

  contarPendientes(): Observable<number> {
    return this.http.get<number>(`${this.api}/pendientes`);
  }

  ejecutar(file: File): Observable<MigracionResult> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<MigracionResult>(`${this.api}/ejecutar`, form);
  }

  obtenerLog(): Observable<LogEntry[]> {
    return this.http.get<LogEntry[]>(`${this.api}/log`);
  }

  obtenerPersonas(): Observable<PersonaRef[]> {
    return this.http.get<PersonaRef[]>(`${this.api}/personas`);
  }

  descargarPlantilla(): void {
    window.open(`${this.api}/plantilla`, '_blank');
  }
}
