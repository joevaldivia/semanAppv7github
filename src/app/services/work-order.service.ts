import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class WorkOrderService {

  private apiUrl = 'http://localhost:8080/api/work-orders';

  constructor(private http: HttpClient) { }


   // Nuevo: Obtener work order completa por código
  getWorkOrderPorCodigo(codigo: string): Observable<any> {
    const url = `${this.apiUrl}/codigo/${codigo}`;
    return this.http.get(url);
  }

  // Actualizar desviación cuando se registran nuevas horas
  actualizarDesviacion(workOrderId: number): Observable<any> {
    const url = `${this.apiUrl}/${workOrderId}/actualizar-desviacion`;
    return this.http.post(url, {  });
  }

   // Nueva: Actualizar desviación por código (workOrderNo)
  actualizarDesviacionPorCodigo(workOrderNo: string): Observable<any> {
    const url = `${this.apiUrl}/codigo/${workOrderNo}/actualizar-desviacion`;
    return this.http.put(url, {}); // PUT sin body
  }

  // Obtener desviación actual
  getDesviacionActual(workOrderId: number): Observable<any> {
    const url = `${this.apiUrl}/${workOrderId}/desviacion`;
    return this.http.get(url);
  }

  // Obtener desviación actual por código
  getDesviacionActualPorCodigo(workOrderNo: string): Observable<any> {
    const url = `${this.apiUrl}/codigo/${workOrderNo}/desviacion`;
    return this.http.get(url);
  }

  // Obtener historial de desviaciones
  getHistorialDesviaciones(workOrderId: number): Observable<any[]> {
    const url = `${this.apiUrl}/${workOrderId}/historial-desviaciones`;
    return this.http.get<any[]>(url);
  }

  // Obtener estado actual de work order
  getEstadoWorkOrder(workOrderId: number): Observable<any> {
    const url = `${this.apiUrl}/${workOrderId}/estado`;
    return this.http.get(url);
  }

  // Obtener estado por código
  getEstadoWorkOrderPorCodigo(codigo: string): Observable<any> {
    const url = `${this.apiUrl}/codigo/${codigo}/estado`;
    return this.http.get(url);
  }
}
