import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, Observable } from 'rxjs';
import { Personal } from './personal';


@Injectable({
  providedIn: 'root'
})
export class PersonalService {

 private apiUrl = 'http://localhost:8080/api/v1/personal';
 private apiSaveUrl = 'http://localhost:8080/personal';
 private apiUrlById = 'http://localhost:8080/personal';
 
  constructor(private http: HttpClient) { }

  getPersonal(id: number): Observable<Object> {
    return this.http.get(`${this.apiUrlById}/${id}`);
  }

  // VERSIÓN 2: Específica para edit-personal.component.ts
  getPersonalById(id: number): Observable<Personal> {
    return this.http.get<Personal>(`${this.apiUrlById}/${id}`);
   
  }

  getEstadisticasPorPersona(id: number): Observable<Personal> {
    return this.http.get<Personal>(`${this.apiUrlById}/${id}`);
   
  }

  createPersonal(persona: Personal): Observable<Object> {
    //return this.http.post(`${this.apiUrl}`, persona);
    console.log('📤 Enviando POST a:', this.apiUrl);
    console.log('📤 Datos:', persona);
    return this.http.post(`${this.apiSaveUrl}`, persona);
  }

  updatePersonal(id: number, value: any): Observable<Object> {
    return this.http.put(`${this.apiUrl}/${id}`, value);
  }

  deletePersonal(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, { responseType: 'text' });
  }

  getPersonalList(): Observable<any> {
    //return this.http.get(`${this.baseUrl}`);
    //return this.http.get('http://localhost:8080/employees');
    //return this.http.get<Employee[]>('http://localhost:8080/employees')
    return this.http.get<any>(this.apiUrl);
    //.pipe(
      //catchError(error => {
        //console.error('Error al obtener la lista de empleados:', error);
        //return throwError(() => new Error('Error al obtener empleados'));
      //})
    //);
  }
}