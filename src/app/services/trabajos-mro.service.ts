import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { TrabajosMro } from '../models/trabajos-mro';
import { TareasMro } from '../models/tareas-mro';

@Injectable({
  providedIn: 'root'
})
export class TrabajosMroService {

  private apiUrl = '/api/v1/trabajos-mro';

  constructor(private http: HttpClient) {}

  // ── Trabajos MRO ──────────────────────────────────────────
  getTrabajosMroList(): Observable<TrabajosMro[]> {
    return this.http.get<TrabajosMro[]>(this.apiUrl);
  }

  getTrabajosMroById(id: number): Observable<TrabajosMro> {
    return this.http.get<TrabajosMro>(`${this.apiUrl}/${id}`);
  }

  createTrabajo(trabajo: TrabajosMro): Observable<TrabajosMro> {
    return this.http.post<TrabajosMro>(this.apiUrl, trabajo);
  }

  updateTrabajo(id: number, trabajo: TrabajosMro): Observable<TrabajosMro> {
    return this.http.put<TrabajosMro>(`${this.apiUrl}/${id}`, trabajo);
  }

  deleteTrabajo(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, { responseType: 'text' });
  }

  // ── Tareas MRO (anidadas bajo un trabajo) ─────────────────
  getTareasByTrabajoId(idTrabajoMro: number): Observable<TareasMro[]> {
    return this.http.get<TareasMro[]>(`${this.apiUrl}/${idTrabajoMro}/tareas`);
  }

  createTarea(idTrabajo: number, tarea: TareasMro): Observable<TareasMro> {
    return this.http.post<TareasMro>(`${this.apiUrl}/${idTrabajo}/tareas`, tarea);
  }

  updateTarea(idTrabajo: number, idTarea: number, tarea: TareasMro): Observable<TareasMro> {
    return this.http.put<TareasMro>(`${this.apiUrl}/${idTrabajo}/tareas/${idTarea}`, tarea);
  }

  deleteTarea(idTrabajo: number, idTarea: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${idTrabajo}/tareas/${idTarea}`, { responseType: 'text' });
  }
}
