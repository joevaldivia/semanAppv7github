export class HorasHombre {
  id!: number;
  codigoTarea!  : string;
  codigoTrabajo: string = '';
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
  tipoTrabajo: string = 'INICIAL';
  tareasMroIds: number[] = [];
  usernameRegistro: string = '';
  horaInicio: string | null = null;
  horaFin: string | null = null;


  constructor() {
    this.fechaRegistro = new Date(); // ¡ESTO ES CLAVE!
  }
  
}