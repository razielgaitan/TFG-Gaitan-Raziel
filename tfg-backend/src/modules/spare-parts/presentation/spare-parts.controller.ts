import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { AuthGuard } from '@nestjs/passport';
import { SparePartsService } from '../application/services/spare-parts.service';
import { CreateSparePartDto } from '../dto/create-spare-part.dto';
import { UpdateSparePartDto } from '../dto/update-spare-part.dto';
import { QuerySparePartsDto } from '../dto/query-spare-parts.dto';

@UseGuards(AuthGuard('jwt'))
@Controller('spare-parts')
export class SparePartsController {
  constructor(private readonly sparePartsService: SparePartsService) {}

  @Post()
  create(@Body() dto: CreateSparePartDto) {
    return this.sparePartsService.create(dto);
  }

  @Get()
  findAll(@Query() query: QuerySparePartsDto) {
    return this.sparePartsService.findAll(query);
  }

  @Get('categories')
  findAllCategories() {
    return this.sparePartsService.findAllCategories();
  }

  @Get('export')
  async exportToExcel(
    @Query() query: QuerySparePartsDto,
    @Res() res: Response,
  ) {
    const buffer = await this.sparePartsService.exportToExcel(query);
    const today = new Date().toISOString().slice(0, 10);
    const filename = `${today}-listado-repuestos.xlsx`;

    res.set({
      'Content-Type':
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': buffer.length,
    });
    res.end(buffer);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.sparePartsService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSparePartDto,
  ) {
    return this.sparePartsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.sparePartsService.remove(id);
  }
}
