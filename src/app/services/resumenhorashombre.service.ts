import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ResumenhorashombreService {
  private apiUrl = '/api/v1/resumenhorasmes';

  constructor(private http: HttpClient) { }

  getResumenHorasHombreMesList(): Observable<any> {
    return this.http.get<any>(this.apiUrl);
  }

  /**
   * Llama al endpoint del backend que ejecuta sp_actualizar_resumen_mes(p_mes).
   * @param mes formato 'YYYY-MM'
   */
  actualizarResumenMes(mes: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/actualizar/${mes}`, {});
  }

  /**
   * Ejecuta sp_backfill_resumen_mes(p_fecha_inicio) desde una fecha de inicio.
   * @param fechaInicio formato 'YYYY-MM-DD'
   */
  backfill(fechaInicio: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/backfill/${fechaInicio}`, {});
  }
}
