export class HorasHombre {
  id!: number;
  codigoTarea!  : string;
  descTrabajo!: string;
  desviacionHoras!: number;
  estadoTarea!: string;
  fechaRegistro!: Date;
  fechaTrabajo!: Date;
  horasProgramadas!: number;
  horasReales!: number;
  observaciones!: string;
  personaMro!: string;
  workshop!: string;
  taskCode!: string;
  descTaskCode!: string;
  trabajosPorTaller!: number;

  
  constructor() {
    this.fechaRegistro = new Date(); // ¡ESTO ES CLAVE!
  }
  
}