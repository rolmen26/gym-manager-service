import {
  NotFoundDomainException,
  BadRequestDomainException,
} from '../../../shared/exceptions/domain.exception';
import { DisciplineSnapshot } from '../repositories/discipline-snapshot.interface';

const ACTIVE_DISCIPLINE_STATUS = 'active';

/**
 * Valida que la disciplina exista, esté activa y que el rango pertenezca a su
 * catálogo de cinturones. Compartido por member-rank e instructor-rank (DRY).
 */
export function assertRankBelongsToDiscipline(
  discipline: DisciplineSnapshot | null,
  disciplineUuid: string,
  rank: string,
): void {
  if (!discipline) {
    throw new NotFoundDomainException(
      `Discipline with uuid ${disciplineUuid} not found`,
    );
  }
  if (discipline.status !== ACTIVE_DISCIPLINE_STATUS) {
    throw new BadRequestDomainException('Discipline is not active');
  }
  if (discipline.ranks.length === 0) {
    throw new BadRequestDomainException(
      `Discipline '${discipline.name}' has no rank catalog configured`,
    );
  }
  if (!discipline.ranks.includes(rank)) {
    throw new BadRequestDomainException(
      `Rank '${rank}' is not valid for discipline '${discipline.name}'`,
    );
  }
}

export function todayIsoDate(): string {
  // Componentes locales (no UTC) para evitar el off-by-one cerca de medianoche
  // según la zona horaria del servidor.
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
