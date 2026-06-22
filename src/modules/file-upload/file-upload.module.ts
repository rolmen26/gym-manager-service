import { Module } from '@nestjs/common';
import { FILE_UPLOAD_SERVICE } from './contracts/file-upload-service.interface';
import { FileUploadService } from './services/file-upload.service';

@Module({
  providers: [{ provide: FILE_UPLOAD_SERVICE, useClass: FileUploadService }],
  exports: [FILE_UPLOAD_SERVICE],
})
export class FileUploadModule {}
