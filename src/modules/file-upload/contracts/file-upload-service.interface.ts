export const FILE_UPLOAD_SERVICE = 'FILE_UPLOAD_SERVICE';

export interface FileUploadServiceInterface {
  /** URL pública para un archivo recién subido por multer. */
  getPublicUrl(file: Express.Multer.File): string;

  /** Borra del disco el archivo apuntado por una URL pública. No-op si es null
   *  o si el archivo ya no existe. */
  remove(publicUrl: string | null): void;
}
