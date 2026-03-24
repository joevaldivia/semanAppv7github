import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, Observable, throwError } from 'rxjs';
import { BancoTareas } from '../models/bancotareas';
import { HorasHombre } from '../models/horashombre';

@Injectable({
  providedIn: 'root'
})
export class BancotareasService {
 private apiUrl = 'http://localhost:8080/api/v1/banco-tareas';
 private apiUrlbyId = 'http://localhost:8080';
  constructor(private http: HttpClient) { }

  getBancoTareas(id: number): Observable<Object> {
    return this.http.get(`${this.apiUrl}/${id}`);
  }
 

  createBancoTareas(employee: BancoTareas): Observable<Object> {
    return this.http.post(`${this.apiUrl}`, employee);
  }

  updateBancoTareas(id: number, value: any): Observable<Object> {
    return this.http.put(`${this.apiUrl}/${id}`, value);
  }

  deleteBancoTareas(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, { responseType: 'text' });
  }

  getBancoTareasList(): Observable<any> {
    
    return this.http.get<any>(this.apiUrl);
    //.pipe(
      //catchError(error => {
        //console.error('Error al obtener la lista de empleados:', error);
        //return throwError(() => new Error('Error al obtener empleados'));
      //})
    //);
  }

   // Método para obtener task codes y descripción por código
  getTaskInfoByCodigo(codigo: string): Observable<any> {
    const params = new HttpParams().set('codigo', codigo);
    return this.http.get(`${this.apiUrlbyId}/banco-tareas/task-info`, { params });
  }
}
