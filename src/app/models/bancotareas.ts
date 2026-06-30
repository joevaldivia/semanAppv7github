export interface BancoTareas {
  id: number;
  codigo   : string;
  nombre_tarea: string;
  descTarea: string;
  horasProgramadas: number;
  pctFactor: number;
  estado: string;
  workshop?: string;
}