export class Usuario {
  id: number = 0;
  personalId: number | null = null;
  username: string = '';
  password_hash: string = '';
  email: string = '';
  nombre: string = '';
  apellido: string = '';
  rol: string = 'usuario';
  activo: boolean = true;
  fechaRegistro: string = '';
  telefono: string = '';
  departamento: string = '';
  departamento2: string = '';
  dni: string = '';
}
