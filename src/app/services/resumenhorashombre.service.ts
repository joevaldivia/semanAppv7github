import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ResumenhorashombreService {
private apiUrl = 'http://localhost:8080/api/v1/resumenhorasmes';
  constructor(private http: HttpClient) { }

  getResumenHorasHombreMesList(): Observable<any> {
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
