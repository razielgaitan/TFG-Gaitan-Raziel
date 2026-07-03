import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { ConfigService } from '@nestjs/config';
import { readFile, access, unlink } from 'fs/promises';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Tarea } from '../domain/entities/tarea.entity';

interface ImageJobData {
  workOrderId: string;
  taskId?: string;
  originalName: string;
  tempFilePath: string;
  mimeType: string;
}

@Processor('image-queue')
export class ImageProcessor extends WorkerHost {
  private readonly logger = new Logger(ImageProcessor.name);
  private s3Client: S3Client;
  private bucketName: string;

  constructor(
    @InjectRepository(Tarea)
    private readonly tareaRepository: Repository<Tarea>,
    private configService: ConfigService,
  ) {
    super();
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

  async process(job: Job<ImageJobData>) {
    const { workOrderId, taskId, tempFilePath, originalName, mimeType } =
      job.data;

    this.logger.log(`Procesando imagen para la orden ${workOrderId}...`);

    try {
      const fileBuffer = await readFile(tempFilePath);
      const key = `orders/${workOrderId}/${Date.now()}_${originalName}`;

      await this.s3Client.send(
        new PutObjectCommand({
          Bucket: this.bucketName,
          Key: key,
          Body: fileBuffer,
          ContentType: mimeType,
          ACL: 'public-read',
        }),
      );

      const photoUrl = `https://${this.bucketName}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;

      if (taskId) {
        try {
          await this.tareaRepository
            .createQueryBuilder()
            .update(Tarea)
            .set({
              urls_evidencia: () =>
                `COALESCE("urls_evidencia", '[]'::jsonb) || jsonb_build_array('${photoUrl}'::text)`,
            })
            .where('id = :id', { id: taskId })
            .execute();
        } catch (e) {
          this.logger.error(`No se pudo guardar la URL en Tarea ${taskId}:`, e);
        }
      }

      await this.safeDelete(tempFilePath);
      this.logger.log(`Imagen subida a S3 con éxito: ${photoUrl}`);
    } catch (error) {
      this.logger.error(`Error al procesar imagen: ${error}`);
      const maxAttempts = job.opts.attempts || 1;
      if (job.attemptsMade >= maxAttempts) {
        this.logger.error(
          `Se agotaron los intentos (${maxAttempts}). Borrando archivo corrupto/problemático.`,
        );
        await this.safeDelete(tempFilePath);
      } else {
        this.logger.log(`Conservando archivo para el siguiente reintento...`);
      }
      throw error;
    }
  }

  private async safeDelete(path: string) {
    try {
      await access(path);
      await unlink(path);
    } catch (e) {
      this.logger.error('Error menor al intentar borrar archivo temporal:', e);
    }
  }
}
