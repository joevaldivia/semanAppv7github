import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, Observable, throwError } from 'rxjs';
import { HorasHombre } from '../models/horashombre';

@Injectable({
  providedIn: 'root'
})
export class HorashombreService {

  private apiUrl = 'http://localhost:8080/api/v1/horas-hombre';
  private apiUrlById = 'http://localhost:8080/horas-hombre';
  constructor(private http: HttpClient) { }

 getHorasHombre(id: number): Observable<Object> {
    return this.http.get(`${this.apiUrl}/${id}`);
  }

  getHorasHombreById(id: number): Observable<HorasHombre> {
      return this.http.get<HorasHombre>(`${this.apiUrlById}/${id}`);
     
    }

    getEstadisticasPorPersona(id: number): Observable<HorasHombre> {
      return this.http.get<HorasHombre>(`${this.apiUrlById}/${id}`);
     
    }

  createHorasHombre(horashombre: HorasHombre): Observable<Object> {
    return this.http.post(`${this.apiUrlById}`, horashombre);
  }

  updateHorasHombre(id: number, value: any): Observable<Object> {
    return this.http.put(`${this.apiUrlById}/${id}`, value);
  }

  deleteHorasHombre(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, { responseType: 'text' });
  }

  getHorasHombreList(): Observable<any> {
    
    return this.http.get<any>(this.apiUrl);
    //.pipe(
      //catchError(error => {
        //console.error('Error al obtener la lista de empleados:', error);
        //return throwError(() => new Error('Error al obtener empleados'));
      //})
    //);
  }
}


