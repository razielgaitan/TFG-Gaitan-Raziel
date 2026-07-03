import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import {
  CopyObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { ConfigService } from '@nestjs/config';
import { FotoInspeccion } from '../../domain/entities/foto-inspeccion.entity';
import { Presupuesto } from '../../domain/entities/presupuesto.entity';
import { EstadoPresupuesto } from '../../domain/enums/estado-presupuesto.enum';
import { CreateFotoInspeccionDto } from '../../dto/create-foto-inspeccion.dto';
import { ActiveUserData } from 'src/modules/iam/interfaces/active-user-data.interface';

@Injectable()
export class QuoteFotosService {
  private readonly logger = new Logger(QuoteFotosService.name);
  private readonly s3Client: S3Client;
  private readonly bucketName: string;

  constructor(
    @InjectRepository(FotoInspeccion)
    private readonly fotoRepository: Repository<FotoInspeccion>,
    @InjectRepository(Presupuesto)
    private readonly presupuestoRepository: Repository<Presupuesto>,
    private readonly configService: ConfigService,
  ) {
    this.bucketName = this.configService.getOrThrow<string>('AWS_BUCKET_NAME');
    this.s3Client = new S3Client({
      region: this.configService.getOrThrow<string>('AWS_REGION'),
      credentials: {
        accessKeyId: this.configService.getOrThrow<string>('AWS_ACCESS_KEY_ID'),
        secretAccessKey: this.configService.getOrThrow<string>(
          'AWS_SECRET_ACCESS_KEY',
        ),
      },
    });
  }

  async uploadTempFoto(
    file: Express.Multer.File,
  ): Promise<{ tempKey: string; url: string }> {
    const sessionId = randomUUID();
    const safeFilename = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const key = `temp/${sessionId}/${Date.now()}_${safeFilename}`;

    await this.s3Client.send(
      new PutObjectCommand({
        Bucket: this.bucketName,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
        ACL: 'public-read',
      }),
    );

    const url = `https://${this.bucketName}.s3.${this.configService.getOrThrow('AWS_REGION')}.amazonaws.com/${key}`;
    return { tempKey: key, url };
  }

  async addFoto(
    presupuestoId: string,
    dto: CreateFotoInspeccionDto,
    user: ActiveUserData,
  ): Promise<FotoInspeccion> {
    const presupuesto = await this.presupuestoRepository.findOne({
      where: { id: presupuestoId },
    });
    if (!presupuesto) throw new NotFoundException('Presupuesto no encontrado');
    if (presupuesto.estado !== EstadoPresupuesto.BORRADOR) {
      throw new BadRequestException(
        'Solo se pueden modificar fotos de presupuestos en estado BORRADOR.',
      );
    }

    const foto = this.fotoRepository.create({
      presupuesto_id: presupuestoId,
      subida_por: user.sub,
      url: dto.url,
    });
    return this.fotoRepository.save(foto);
  }

  async getFotos(
    presupuestoId: string,
  ): Promise<(FotoInspeccion & { signedUrl: string })[]> {
    const presupuesto = await this.presupuestoRepository.findOne({
      where: { id: presupuestoId },
    });
    if (!presupuesto) throw new NotFoundException('Presupuesto no encontrado');

    const fotos = await this.fotoRepository.find({
      where: { presupuesto_id: presupuestoId },
      order: { fecha_creacion: 'ASC' },
    });

    return Promise.all(
      fotos.map(async (foto) => {
        const key = foto.url.split('.amazonaws.com/')[1];
        const signedUrl = key
          ? await getSignedUrl(
              this.s3Client,
              new GetObjectCommand({ Bucket: this.bucketName, Key: key }),
              { expiresIn: 3600 },
            )
          : foto.url;
        return { ...foto, signedUrl };
      }),
    );
  }

  async removeFoto(presupuestoId: string, fotoId: string): Promise<void> {
    const presupuesto = await this.presupuestoRepository.findOne({
      where: { id: presupuestoId },
    });
    if (!presupuesto) throw new NotFoundException('Presupuesto no encontrado');
    if (presupuesto.estado !== EstadoPresupuesto.BORRADOR) {
      throw new BadRequestException(
        'Solo se pueden modificar fotos de presupuestos en estado BORRADOR.',
      );
    }

    const foto = await this.fotoRepository.findOne({
      where: { id: fotoId, presupuesto_id: presupuestoId },
    });
    if (!foto) throw new NotFoundException('Foto no encontrada');
    await this.fotoRepository.remove(foto);
  }

  async procesarFotosTemporal(
    tempKeys: string[],
    presupuestoId: string,
    user: ActiveUserData,
  ): Promise<void> {
    for (const tempKey of tempKeys) {
      if (!tempKey.startsWith('temp/') || tempKey.includes('..')) {
        this.logger.warn(`Clave temporal inválida ignorada: ${tempKey}`);
        continue;
      }

      try {
        const rawFilename = tempKey.split('/').pop()!;
        const finalKey = `presupuestos/${presupuestoId}/${rawFilename}`;

        await this.s3Client.send(
          new CopyObjectCommand({
            Bucket: this.bucketName,
            CopySource: `${this.bucketName}/${tempKey}`,
            Key: finalKey,
          }),
        );

        await this.s3Client.send(
          new DeleteObjectCommand({
            Bucket: this.bucketName,
            Key: tempKey,
          }),
        );

        const url = `https://${this.bucketName}.s3.${this.configService.getOrThrow('AWS_REGION')}.amazonaws.com/${finalKey}`;

        const foto = this.fotoRepository.create({
          presupuesto_id: presupuestoId,
          subida_por: user.sub,
          url,
        });
        await this.fotoRepository.save(foto);
      } catch (error) {
        this.logger.error(
          `Error procesando foto temporal ${tempKey}: ${String(error)}`,
        );
      }
    }
  }
}
