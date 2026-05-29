import { User } from '../entities/user.entity';

export const USER_REPOSITORY = 'USER_REPOSITORY';

export interface UserRepositoryInterface {
  findByUuid(uuid: string): Promise<User | null>;
  findByEmailWithPassword(email: string): Promise<User | null>;
  save(user: User): Promise<User>;
}
