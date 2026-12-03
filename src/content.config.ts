import fs from 'node:fs';
import path from 'node:path';
import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { load } from 'js-yaml';

const temas = load(
  fs.readFileSync(path.join(process.cwd(), 'src/data/temas.yaml'), 'utf8'),
) as Record<string, string>;
const slugsTema = Object.keys(temas);

const nivelEvidencia = z.enum([
  'revision-sistematica',
  'experimental',
  'longitudinal',
  'transversal',
  'consenso-expertos',
  'opinion',
]);

const recursos = defineCollection({
  loader: glob({
    pattern: '**/*.yaml',
    base: './src/content/recursos',
  }),
  schema: z
    .object({
      id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'El id tiene que ser un slug.'),
      titulo: z.string().min(1),
      tipo: z.enum([
        'libro',
        'estudio',
        'informe',
        'guia',
        'herramienta',
        'audiovisual',
        'podcast',
        'organizacion',
      ]),
      autoria: z.array(z.string()).default([]),
      anio: z.number().int().nullable(),
      idioma: z.enum(['es', 'eu', 'en', 'ca', 'gl', 'bilingue']),
      publico: z
        .array(z.enum(['familias', 'docentes', 'infancia', 'adolescencia', 'profesionales', 'adultos']))
        .min(1),
      edad_min: z.number().int().nonnegative().nullable(),
      temas: z
        .array(
          z.string().refine((tema) => slugsTema.includes(tema), {
            message: 'Hay un tema que no existe en src/data/temas.yaml.',
          }),
        )
        .min(1),
      resumen: z.string().min(1),
      fuente: z.enum(['guia-altxa-burua', 'ampliacion', 'contribucion']),
      verificar: z.boolean().default(false),
      hallazgo: z.string().optional(),
      referencia: z.string().optional(),
      doi: z.string().optional(),
      isbn: z.string().optional(),
      editorial: z.string().optional(),
      nivel_evidencia: nivelEvidencia.nullable().optional(),
      enlace: z.union([z.literal(''), z.string().url()]),
      imagen: z.union([z.literal(''), z.string().url()]).optional(),
      formato: z.string().optional(),
      plataforma: z.string().optional(),
      ambito: z.string().optional(),
      contacto: z.string().optional(),
      nota_verificacion: z.string().optional(),
      fecha_alta: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .default('2026-12-03'),
    })
    .strict(),
});

export const collections = { recursos };
