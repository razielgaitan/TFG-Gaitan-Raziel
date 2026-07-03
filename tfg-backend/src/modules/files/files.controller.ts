import { Controller, Get, Param, Res, NotFoundException } from '@nestjs/common';
import express from 'express';
import { existsSync } from 'fs';
import { join } from 'path';

@Controller('uploads')
export class FilesController {
  @Get(':filename')
  getFile(@Param('filename') filename: string, @Res() res: express.Response) {
    const path = join(process.cwd(), 'uploads', filename);
    if (!existsSync(path)) {
      throw new NotFoundException('Imagen no encontrada');
    }
    res.sendFile(filename, { root: join(process.cwd(), 'uploads') });
  }
}
