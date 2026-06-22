import { Injectable } from '@nestjs/common';
import { mkdirSync, rmSync } from 'fs';
import { basename, join } from 'path';
import { FileUploadServiceInterface } from '../contracts/file-upload-service.interface';
import { AVATAR_DIR, AVATAR_PUBLIC_PREFIX } from '../utils/avatar-storage';

@Injectable()
export class FileUploadService implements FileUploadServiceInterface {
  constructor() {
    mkdirSync(AVATAR_DIR, { recursive: true });
  }

  getPublicUrl(file: Express.Multer.File): string {
    return `${AVATAR_PUBLIC_PREFIX}/${file.filename}`;
  }

  remove(publicUrl: string | null): void {
    if (!publicUrl) return;
    // basename evita cualquier path traversal: solo se borra dentro de AVATAR_DIR.
    // force:true no lanza si el archivo ya no existe.
    rmSync(join(AVATAR_DIR, basename(publicUrl)), { force: true });
  }
}
