#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/d048aa945f084b541a3550cee65f923b3948471ec93249646faaaf7be710465b/contract';
import endContract from '../../snapshots/d048aa945f084b541a3550cee65f923b3948471ec93249646faaaf7be710465b/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createTable({
        schema: 'public',
        table: 'evidence',
        columns: [
          col('commit', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('file', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('kind', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('line', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('linkId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('repositoryId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('signal', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('url', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'evidence_kind_check_141c6a56',
            sql`"kind" IN ('package', 'variable', 'file')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'links',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('detectedEnvironment', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('detectedResource', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('detectedUsage', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('detectionKey', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('manualEnvironment', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('manualResource', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('manualUsage', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('projectId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('rejectedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('serviceId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'links_detectedEnvironment_check_3734cf15',
            sql`"detectedEnvironment" IN ('all', 'production', 'preview')`,
          ),
          checkExpression(
            'links_detectedUsage_check_fdc09a4f',
            sql`"detectedUsage" IN ('repository', 'hosting', 'database', 'auth', 'email', 'domain', 'storage', 'payment', 'errorTracking', 'analytics', 'other')`,
          ),
          checkExpression(
            'links_manualEnvironment_check_e11770aa',
            sql`"manualEnvironment" IN ('all', 'production', 'preview')`,
          ),
          checkExpression(
            'links_manualUsage_check_9c3ff274',
            sql`"manualUsage" IN ('repository', 'hosting', 'database', 'auth', 'email', 'domain', 'storage', 'payment', 'errorTracking', 'analytics', 'other')`,
          ),
          checkExpression(
            'manual_link_usage_45ead321',
            sql`"detectionKey" IS NOT NULL OR "manualUsage" IS NOT NULL`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'project_repositories',
        columns: [
          col('path', 'text', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('projectId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('repositoryId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['projectId', 'repositoryId', 'path'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'projects',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('detectedAddress', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('detectedDescription', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('manualAddress', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('manualDescription', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('state', 'text', {
            notNull: true,
            default: lit('active'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'projects_state_check_01783ec9',
            sql`"state" IN ('active', 'paused', 'archived')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'repositories',
        columns: [
          col('analyzedCommit', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('defaultBranch', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('externalId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('fullName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('platform', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'services',
        columns: [
          col('catalogKey', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('name', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('usage', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'service_origin_6c6901f5',
            sql`num_nonnulls("catalogKey", name) = 1 AND (name IS NULL) = (usage IS NULL)`,
          ),
          checkExpression(
            'services_usage_check_298471af',
            sql`"usage" IN ('repository', 'hosting', 'database', 'auth', 'email', 'domain', 'storage', 'payment', 'errorTracking', 'analytics', 'other')`,
          ),
        ],
      }),
      this.addUnique({
        schema: 'public',
        table: 'evidence',
        constraint: 'evidence_linkId_repositoryId_file_kind_signal_key',
        columns: ['linkId', 'repositoryId', 'file', 'kind', 'signal'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'links',
        constraint: 'links_projectId_detectionKey_key',
        columns: ['projectId', 'detectionKey'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'repositories',
        constraint: 'repositories_platform_externalId_key',
        columns: ['platform', 'externalId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'services',
        constraint: 'services_catalogKey_key',
        columns: ['catalogKey'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'evidence',
        index: 'evidence_repositoryId_idx_dce7a8ba',
        columns: ['repositoryId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'links',
        index: 'links_serviceId_idx_b5d9acbf',
        columns: ['serviceId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'project_repositories',
        index: 'project_repositories_repositoryId_idx_dce7a8ba',
        columns: ['repositoryId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'projects',
        index: 'projects_name_key_e40b0be1',
        expression: sql`lower(name)`,
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'services',
        index: 'services_name_key_e40b0be1',
        expression: sql`lower(name)`,
        extras: { unique: true },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'evidence',
        foreignKey: {
          name: 'evidence_repositoryId_fkey',
          columns: ['repositoryId'],
          references: { schema: 'public', table: 'repositories', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'evidence',
        foreignKey: {
          name: 'evidence_linkId_fkey',
          columns: ['linkId'],
          references: { schema: 'public', table: 'links', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'links',
        foreignKey: {
          name: 'links_serviceId_fkey',
          columns: ['serviceId'],
          references: { schema: 'public', table: 'services', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'links',
        foreignKey: {
          name: 'links_projectId_fkey',
          columns: ['projectId'],
          references: { schema: 'public', table: 'projects', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'project_repositories',
        foreignKey: {
          name: 'project_repositories_repositoryId_fkey',
          columns: ['repositoryId'],
          references: { schema: 'public', table: 'repositories', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'project_repositories',
        foreignKey: {
          name: 'project_repositories_projectId_fkey',
          columns: ['projectId'],
          references: { schema: 'public', table: 'projects', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
