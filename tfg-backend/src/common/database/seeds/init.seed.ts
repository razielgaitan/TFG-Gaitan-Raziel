import 'reflect-metadata';
import * as dotenv from 'dotenv';
import { DataSource } from 'typeorm';
import { genSalt, hash } from 'bcrypt';
import { Usuario } from '../../../modules/iam/domain/entities/usuario.entity';
import { UserRole } from '../../../modules/iam/domain/enums/user-role.enum';
import { Etapa } from '../../../modules/work-orders/domain/entities/etapa.entity';
import { TipoTarea } from '../../../modules/settings/domain/entities/tipo-tarea.entity';
import { UbicacionTaller } from '../../../modules/settings/domain/entities/ubicacion-taller.entity';
import { PuntoInspeccionConfig } from '../../../modules/settings/domain/entities/punto-inspeccion-config.entity';

dotenv.config();

const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  entities: [Usuario, Etapa, TipoTarea, UbicacionTaller, PuntoInspeccionConfig],
  synchronize: false,
});

interface SeedUser {
  nombre_completo: string;
  correo: string;
  nombre_usuario: string;
  rol: UserRole;
}

interface SeedEtapa {
  nombre: string;
  color: string;
  orden: number;
  es_predeterminada: boolean;
  es_bloqueante: boolean;
  notifica_cliente: boolean;
}

interface SeedTipoTarea {
  nombre: string;
  abreviatura: string;
  color: string;
  orden: number;
  etapaNombre: string;
}

async function seed() {
  await AppDataSource.initialize();

  const ownerEmail = process.env.SEED_OWNER_EMAIL;
  const ownerPassword = process.env.SEED_OWNER_PASSWORD;
  const ownerUsername = process.env.SEED_OWNER_USERNAME;
  const defaultPassword = process.env.SEED_DEFAULT_PASSWORD;

  if (!ownerEmail || !ownerPassword || !ownerUsername) {
    console.error(
      'Faltan variables de entorno: SEED_OWNER_EMAIL, SEED_OWNER_PASSWORD, SEED_OWNER_USERNAME',
    );
    process.exit(1);
  }

  if (!defaultPassword) {
    console.error('Falta variable de entorno: SEED_DEFAULT_PASSWORD');
    process.exit(1);
  }

  const usuarioRepo = AppDataSource.getRepository(Usuario);
  const etapaRepo = AppDataSource.getRepository(Etapa);

  // ── Usuarios ──────────────────────────────────────────────────────────────

  const seedUsers: SeedUser[] = [
    {
      nombre_completo: 'usuario prueba',
      correo: ownerEmail,
      nombre_usuario: ownerUsername,
      rol: UserRole.DUEÑO,
    },
    {
      nombre_completo: 'administrador prueba',
      correo: 'administrador@taller.com',
      nombre_usuario: 'administrador',
      rol: UserRole.ADMINISTRADOR,
    },
    {
      nombre_completo: 'jefe taller prueba',
      correo: 'jefetaller@taller.com',
      nombre_usuario: 'jefetaller',
      rol: UserRole.JEFE_TALLER,
    },
    {
      nombre_completo: 'encargado area prueba',
      correo: 'encargadoarea@taller.com',
      nombre_usuario: 'encargadoarea',
      rol: UserRole.ENCARGADO_AREA,
    },
    {
      nombre_completo: 'operario prueba',
      correo: 'operario@taller.com',
      nombre_usuario: 'operario',
      rol: UserRole.OPERARIO,
    },
  ];

  console.log('\n── Usuarios ──');
  for (const data of seedUsers) {
    const existe = await usuarioRepo.findOne({
      where: { correo: data.correo },
    });
    if (existe) {
      console.log(`[OMITIDO] ${data.rol} — correo ya existe: ${data.correo}`);
      continue;
    }

    const contrasenaPlana =
      data.rol === UserRole.DUEÑO ? ownerPassword : defaultPassword;
    const salt = await genSalt();
    const contrasena = await hash(contrasenaPlana, salt);

    const usuario = usuarioRepo.create({
      nombre_completo: data.nombre_completo,
      correo: data.correo,
      nombre_usuario: data.nombre_usuario,
      contrasena,
      rol: data.rol,
      activo: true,
    });

    await usuarioRepo.save(usuario);
    console.log(
      `[CREADO]  ${data.rol} — ${data.correo} / @${data.nombre_usuario}`,
    );
  }

  // ── Etapas ────────────────────────────────────────────────────────────────

  const encargado = await usuarioRepo.findOne({
    where: { correo: 'encargadoarea@taller.com' },
  });

  const seedEtapas: SeedEtapa[] = [
    {
      nombre: 'RECIBIDO',
      color: '#EAB308',
      orden: 1,
      es_predeterminada: true,
      es_bloqueante: false,
      notifica_cliente: true,
    },
    {
      nombre: 'BLOQUEADO',
      color: '#EF4444',
      orden: 2,
      es_predeterminada: false,
      es_bloqueante: true,
      notifica_cliente: false,
    },
    {
      nombre: 'DESARMADO',
      color: '#F97316',
      orden: 3,
      es_predeterminada: false,
      es_bloqueante: false,
      notifica_cliente: true,
    },
    {
      nombre: 'CHAPA',
      color: '#92400E',
      orden: 4,
      es_predeterminada: false,
      es_bloqueante: false,
      notifica_cliente: true,
    },
    {
      nombre: 'PINTURA',
      color: '#8B5CF6',
      orden: 5,
      es_predeterminada: false,
      es_bloqueante: false,
      notifica_cliente: true,
    },
    {
      nombre: 'ARMADO',
      color: '#6B7280',
      orden: 6,
      es_predeterminada: false,
      es_bloqueante: false,
      notifica_cliente: true,
    },
    {
      nombre: 'LISTO PARA ENTREGA',
      color: '#22C55E',
      orden: 7,
      es_predeterminada: false,
      es_bloqueante: false,
      notifica_cliente: true,
    },
  ];

  console.log('\n── Etapas ──');
  for (const data of seedEtapas) {
    const existe = await etapaRepo.findOne({ where: { nombre: data.nombre } });
    if (existe) {
      console.log(`[OMITIDO] Etapa ya existe: ${data.nombre}`);
      continue;
    }

    const etapa = etapaRepo.create({
      ...data,
      encargado_id: encargado?.id ?? null,
    });

    await etapaRepo.save(etapa);
    console.log(`[CREADO]  Etapa ${data.orden} — ${data.nombre}`);
  }

  // ── Tipos de tarea ────────────────────────────────────────────────────────

  const tipoTareaRepo = AppDataSource.getRepository(TipoTarea);

  const seedTiposTarea: SeedTipoTarea[] = [
    {
      nombre: 'DESARMAR',
      abreviatura: 'DES',
      color: '#F97316',
      orden: 1,
      etapaNombre: 'DESARMADO',
    },
    {
      nombre: 'CAMBIAR',
      abreviatura: 'CAMB',
      color: '#6B7280',
      orden: 2,
      etapaNombre: 'DESARMADO',
    },
    {
      nombre: 'REPARAR',
      abreviatura: 'REP',
      color: '#92400E',
      orden: 3,
      etapaNombre: 'CHAPA',
    },
    {
      nombre: 'PINTAR',
      abreviatura: 'PINT',
      color: '#8B5CF6',
      orden: 4,
      etapaNombre: 'PINTURA',
    },
  ];

  console.log('\n── Tipos de tarea ──');
  for (const data of seedTiposTarea) {
    const existe = await tipoTareaRepo.findOne({
      where: { nombre: data.nombre },
    });
    if (existe) {
      console.log(`[OMITIDO] Tipo de tarea ya existe: ${data.nombre}`);
      continue;
    }

    const etapa = await etapaRepo.findOne({
      where: { nombre: data.etapaNombre },
    });

    const tipoTarea = tipoTareaRepo.create({
      nombre: data.nombre,
      abreviatura: data.abreviatura,
      color: data.color,
      orden: data.orden,
      etapa_id: etapa?.id ?? null,
    });

    await tipoTareaRepo.save(tipoTarea);
    console.log(
      `[CREADO]  ${data.nombre} (${data.abreviatura}) → ${data.etapaNombre}`,
    );
  }

  // ── Ubicaciones ───────────────────────────────────────────────────────────

  const ubicacionRepo = AppDataSource.getRepository(UbicacionTaller);

  console.log('\n── Ubicaciones ──');
  const existeUbicacion = await ubicacionRepo.findOne({
    where: { nombre: 'Taller Principal' },
  });

  if (existeUbicacion) {
    console.log('[OMITIDO] Ubicación ya existe: Taller Principal');
  } else {
    const ubicacion = ubicacionRepo.create({
      nombre: 'Taller Principal',
      direccion: 'Av. Armada Argentina',
      descripcion: 'Sede principal',
    });
    await ubicacionRepo.save(ubicacion);
    console.log('[CREADO]  Taller Principal');
  }

  // ── Puntos de inspección ──────────────────────────────────────────────────

  const puntoRepo = AppDataSource.getRepository(PuntoInspeccionConfig);

  const seedPuntos = [
    {
      descripcion: 'Que todas las luces y guiños enciendan correctamente',
      orden: 1,
    },
    { descripcion: 'Que los vidrios funcionen correctamente', orden: 2 },
    { descripcion: 'Que las piezas cambiadas estén alineadas', orden: 3 },
    { descripcion: 'Que esté lavado y pulido', orden: 4 },
  ];

  console.log('\n── Puntos de inspección ──');
  for (const data of seedPuntos) {
    const existe = await puntoRepo.findOne({
      where: { descripcion: data.descripcion },
    });
    if (existe) {
      console.log(`[OMITIDO] Punto ya existe: ${data.descripcion}`);
      continue;
    }

    const punto = puntoRepo.create({ ...data, activo: true });
    await puntoRepo.save(punto);
    console.log(`[CREADO]  Punto ${data.orden} — ${data.descripcion}`);
  }

  console.log('\nSeed completado.\n');
  await AppDataSource.destroy();
}

seed().catch((err) => {
  console.error('Error en el seed:', err);
  process.exit(1);
});
