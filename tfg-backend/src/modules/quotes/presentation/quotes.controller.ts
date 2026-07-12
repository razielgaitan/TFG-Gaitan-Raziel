import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  MaxFileSizeValidator,
  Param,
  ParseFilePipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { AuthGuard } from '@nestjs/passport';
import { CustomImageValidator } from 'src/common/validators/image-file.validator';
import { ActiveUser } from '../../iam/infrastructure/authentication/decorators/active-user.decorator';
import { Roles } from '../../iam/infrastructure/authentication/decorators/active-user.decorator';
import type { ActiveUserData } from '../../iam/interfaces/active-user-data.interface';
import { RolesGuard } from '../../iam/infrastructure/authentication/guards/roles.guard';
import { UserRole } from '../../iam/domain/enums/user-role.enum';
import { QuotesService } from '../application/services/quotes.service';
import { QuoteFotosService } from '../application/services/quote-fotos.service';
import { QuoteRepuestosService } from '../application/services/quote-repuestos.service';
import { QuoteTareasService } from '../application/services/quote-tareas.service';
import { CreateQuoteDto } from '../dto/create-quote.dto';
import { UpdateQuoteDto } from '../dto/update-quote.dto';
import { QueryQuotesDto } from '../dto/query-quotes.dto';
import { UpdateQuoteStatusDto } from '../dto/update-quote-status.dto';
import { CreateFotoInspeccionDto } from '../dto/create-foto-inspeccion.dto';
import { CreateRepuestoPresupuestoDto } from '../dto/create-repuesto-presupuesto.dto';
import { CreateTareasPresupuestoDto } from '../dto/create-tareas-presupuesto.dto';
import { PdfService } from 'src/common/services/pdf.service';
import type { Response } from 'express';

@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('quotes')
export class QuotesController {
  constructor(
    private readonly quotesService: QuotesService,
    private readonly quoteFotosService: QuoteFotosService,
    private readonly quoteRepuestosService: QuoteRepuestosService,
    private readonly quoteTareasService: QuoteTareasService,
    private readonly pdfService: PdfService,
  ) {}

  @Post()
  @Roles(UserRole.DUEÑO, UserRole.ADMINISTRADOR)
  create(@Body() dto: CreateQuoteDto, @ActiveUser() user: ActiveUserData) {
    return this.quotesService.create(dto, user);
  }

  @Get()
  @Roles(UserRole.DUEÑO, UserRole.ADMINISTRADOR, UserRole.JEFE_TALLER)
  findAll(@Query() query: QueryQuotesDto) {
    return this.quotesService.findAll(query);
  }

  @Get('matriz-presupuesto')
  @Roles(UserRole.DUEÑO, UserRole.ADMINISTRADOR, UserRole.JEFE_TALLER)
  getMatrizPresupuesto() {
    return this.quotesService.getMatrizPresupuesto();
  }

  @Get(':id')
  @Roles(UserRole.DUEÑO, UserRole.ADMINISTRADOR, UserRole.JEFE_TALLER)
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.quotesService.findOne(id);
  }

  @Patch(':id')
  @Roles(UserRole.DUEÑO, UserRole.ADMINISTRADOR)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateQuoteDto,
    @ActiveUser() user: ActiveUserData,
  ) {
    return this.quotesService.update(id, dto, user);
  }

  @Delete(':id')
  @Roles(UserRole.DUEÑO, UserRole.ADMINISTRADOR)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.quotesService.remove(id);
  }

  @Patch(':id/status')
  @Roles(UserRole.DUEÑO, UserRole.ADMINISTRADOR)
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateQuoteStatusDto,
    @ActiveUser() user: ActiveUserData,
  ) {
    return this.quotesService.updateStatus(id, dto, user);
  }

  @Post('fotos/upload-temp')
  @Roles(UserRole.DUEÑO, UserRole.ADMINISTRADOR)
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage() }))
  uploadTempFoto(
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 1024 * 1024 * 10 }),
          new CustomImageValidator({}),
        ],
        fileIsRequired: true,
      }),
    )
    file: Express.Multer.File,
  ) {
    return this.quoteFotosService.uploadTempFoto(file);
  }

  @Post(':id/fotos')
  @Roles(UserRole.DUEÑO, UserRole.ADMINISTRADOR)
  addFoto(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateFotoInspeccionDto,
    @ActiveUser() user: ActiveUserData,
  ) {
    return this.quoteFotosService.addFoto(id, dto, user);
  }

  @Get(':id/fotos')
  @Roles(UserRole.DUEÑO, UserRole.ADMINISTRADOR, UserRole.JEFE_TALLER)
  getFotos(@Param('id', ParseUUIDPipe) id: string) {
    return this.quoteFotosService.getFotos(id);
  }

  @Delete(':id/fotos/:fotoId')
  @Roles(UserRole.DUEÑO, UserRole.ADMINISTRADOR)
  @HttpCode(HttpStatus.NO_CONTENT)
  removeFoto(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('fotoId', ParseUUIDPipe) fotoId: string,
  ) {
    return this.quoteFotosService.removeFoto(id, fotoId);
  }

  @Post(':id/repuestos')
  @Roles(UserRole.DUEÑO, UserRole.ADMINISTRADOR)
  addRepuesto(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateRepuestoPresupuestoDto,
  ) {
    return this.quoteRepuestosService.addRepuesto(id, dto);
  }

  @Get(':id/repuestos')
  @Roles(UserRole.DUEÑO, UserRole.ADMINISTRADOR, UserRole.JEFE_TALLER)
  getRepuestos(@Param('id', ParseUUIDPipe) id: string) {
    return this.quoteRepuestosService.getRepuestos(id);
  }

  @Patch(':id/repuestos/:repuestoId')
  @Roles(UserRole.DUEÑO, UserRole.ADMINISTRADOR)
  updateRepuesto(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('repuestoId', ParseUUIDPipe) repuestoId: string,
    @Body() dto: CreateRepuestoPresupuestoDto,
  ) {
    return this.quoteRepuestosService.updateRepuesto(id, repuestoId, dto);
  }

  @Delete(':id/repuestos/:repuestoId')
  @Roles(UserRole.DUEÑO, UserRole.ADMINISTRADOR)
  @HttpCode(HttpStatus.NO_CONTENT)
  removeRepuesto(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('repuestoId', ParseUUIDPipe) repuestoId: string,
  ) {
    return this.quoteRepuestosService.removeRepuesto(id, repuestoId);
  }

  @Post(':id/tareas')
  @Roles(UserRole.DUEÑO, UserRole.ADMINISTRADOR)
  crearTareasDesdeMatriz(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateTareasPresupuestoDto,
  ) {
    return this.quoteTareasService.crearTareasDesdeMatriz(id, dto);
  }

  @Get(':id/tareas')
  @Roles(UserRole.DUEÑO, UserRole.ADMINISTRADOR, UserRole.JEFE_TALLER)
  getTareasPresupuesto(@Param('id', ParseUUIDPipe) id: string) {
    return this.quoteTareasService.getTareasPresupuesto(id);
  }

  @Get(':id/pdf')
  @Roles(UserRole.DUEÑO, UserRole.ADMINISTRADOR, UserRole.JEFE_TALLER)
  async getPdf(@Param('id', ParseUUIDPipe) id: string, @Res() res: Response) {
    const presupuesto = await this.quotesService.findOne(id);
    this.pdfService.generateQuotePdf(presupuesto, res);
  }
}
