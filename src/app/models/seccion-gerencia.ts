export class SeccionGerencia {
  id?: number;
  gerencia?: { id: number; codigoGerencia: string; nombreGerencia: string };
  codigoSeccion: string = '';
  nombreSeccion: string = '';
  descripcion: string = '';
  responsable: string = '';
  workshop: string = '';
  capacidadMaxima?: number;
  activo: boolean = true;
  fechaCreacion?: string;
  fechaModificacion?: string;
}
