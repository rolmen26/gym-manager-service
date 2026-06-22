import { BadRequestDomainException } from '../../../shared/exceptions/domain.exception';
import { randomUUID } from 'crypto';
import { diskStorage } from 'multer';
import { extname, join } from 'path';

/** Directorio físico donde se guardan los avatares subidos. */
export const AVATAR_DIR = join(process.cwd(), 'uploads', 'avatars');

/** Prefijo público bajo el que se sirven (ver useStaticAssets en main.ts). */
export const AVATAR_PUBLIC_PREFIX = '/uploads/avatars';

/** Tamaño máximo aceptado por archivo. */
export const AVATAR_SIZE_LIMIT = 2 * 1024 * 1024; // 2 MB

export const avatarDiskStorage = diskStorage({
  destination: AVATAR_DIR,
  filename: (_req, file, cb) => {
    const ext = extname(file.originalname).toLowerCase();
    cb(null, `${randomUUID()}${ext}`);
  },
});

export function imageFileFilter(
  _req: Express.Request,
  file: Express.Multer.File,
  cb: (error: Error | null, acceptFile: boolean) => void,
): void {
  if (!file.mimetype.match(/^image\/(jpeg|png|webp)$/)) {
    cb(
      new BadRequestDomainException(
        'Only JPEG, PNG and WebP images are allowed',
      ),
      false,
    );
    return;
  }
  cb(null, true);
}
