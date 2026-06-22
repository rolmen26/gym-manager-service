/**
 * Proyección de solo lectura de una disciplina, obtenida cross-module por
 * nombre de tabla (regla 3b). El módulo Rank nunca importa la entidad
 * Discipline; solo consume estas columnas estables.
 */
export interface DisciplineSnapshot {
  name: string;
  status: string;
  ranks: string[];
}
