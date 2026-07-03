import { FileValidator } from '@nestjs/common';

export class CustomImageValidator extends FileValidator {
  buildErrorMessage(): string {
    return 'El archivo debe ser una imagen válida (jpg, jpeg, png, webp)';
  }

  isValid(file: Express.Multer.File): boolean {
    const allowedMimeTypes = [
      'image/jpeg',
      'image/png',
      'image/jpg',
      'image/webp',
    ];

    return allowedMimeTypes.includes(file.mimetype);
  }
}
