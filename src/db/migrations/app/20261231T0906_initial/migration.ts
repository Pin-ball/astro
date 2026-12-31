#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/2a7138ffbddee81735a4c3b7d015c4fa099d919adab8a8e1341dd878a6b789df/contract';
import endContract from '../../snapshots/2a7138ffbddee81735a4c3b7d015c4fa099d919adab8a8e1341dd878a6b789df/contract.json' with { type: 'json' };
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
        table: 'deployments',
        columns: [
          col('address', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('commit', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('commitUrl', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('deployedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('environment', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('isProduction', 'bool', { notNull: true, codecRef: { codecId: 'pg/bool@1' } }),
          col('repositoryId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'deployments_status_check_6f5d4d72',
            sql`"status" IN ('pending', 'succeeded', 'failed', 'replaced')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'evidence',
        columns: [
          col('commit', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('file', 'text', { codecRef: { codecId: 'pg/text@1' } }),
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
            'evidence_kind_check_27d8ffd0',
            sql`"kind" IN ('package', 'variable', 'file', 'deployment', 'repository')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'failed_workflows',
        columns: [
          col('detectedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('failedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('path', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('repositoryId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('url', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'flagged_files',
        columns: [
          col('detectedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('kind', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('path', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('repositoryId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('url', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'flagged_files_kind_check_991ef423',
            sql`"kind" IN ('committedEnv', 'competingLockfile')`,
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
          col('missingSince', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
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
        table: 'platform_tokens',
        columns: [
          col('expiresAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('platform', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['platform'])],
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
          col('color', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('detectedAddress', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('detectedDescription', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('detectedKind', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('manualAddress', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('manualDescription', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('manualKind', 'text', { codecRef: { codecId: 'pg/text@1' } }),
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
            'projects_color_check_8d0a652d',
            sql`"color" IN ('yellow', 'green', 'teal', 'sky', 'blue', 'violet', 'pink', 'red')`,
          ),
          checkExpression(
            'projects_detectedKind_check_dbcff4ca',
            sql`"detectedKind" IN ('website', 'webApp', 'mobileApp', 'api', 'cli', 'game', 'other')`,
          ),
          checkExpression(
            'projects_manualKind_check_ac28e705',
            sql`"manualKind" IN ('website', 'webApp', 'mobileApp', 'api', 'cli', 'game', 'other')`,
          ),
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
          col('areWorkflowsRead', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('comparisonUrl', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('defaultBranch', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('externalId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('fullName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('isAudited', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('isTracked', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('platform', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('pushedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('unreleasedCount', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'scan_steps',
        columns: [
          col('failure', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('finishedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('hasNewCode', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('hasNewVersion', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('isPartial', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('missingLinks', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('newLinks', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('repositoryId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('resolvedActions', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('scanId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('startedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('state', 'text', {
            notNull: true,
            default: lit('pending'),
            codecRef: { codecId: 'pg/text@1' },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'scan_steps_failure_check_00a639c9',
            sql`"failure" IN ('unauthorized', 'forbidden', 'not-found', 'rate-limited', 'unavailable', 'unexpected-response', 'unexpected')`,
          ),
          checkExpression(
            'scan_steps_state_check_daf82d99',
            sql`"state" IN ('pending', 'running', 'done', 'failed')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'scans',
        columns: [
          col('finishedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('startedAt', 'timestamptz(3)', {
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
      this.createTable({
        schema: 'public',
        table: 'set_asides',
        columns: [
          col('actionId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('handledAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('isFoundAgain', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('knownAdvisories', 'text[]', {
            notNull: true,
            codecRef: { codecId: 'pg/text@1', many: true },
          }),
          col('level', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('reason', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('until', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['actionId']),
          checkExpression(
            'set_aside_outcome_ca2f7d77',
            sql`num_nonnulls("until", "reason", "handledAt") = 1`,
          ),
          checkExpression(
            'set_asides_knownAdvisories_elem_not_null_d916ccd3',
            sql`array_position("knownAdvisories", NULL) IS NULL`,
          ),
          checkExpression(
            'set_asides_level_check_600134b9',
            sql`"level" IN ('critical', 'high', 'moderate', 'low', 'info')`,
          ),
          checkExpression(
            'set_asides_reason_check_ccd0a1cd',
            sql`"reason" IN ('acceptedRisk', 'falseAlarm', 'notConcerned')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'support_ends',
        columns: [
          col('advisedVersion', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('endsAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('product', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('repositoryId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('url', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('version', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'support_ends_product_check_215e9f25',
            sql`"product" IN ('nodejs', 'nextjs')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'unreleased_commits',
        columns: [
          col('commit', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('committedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('repositoryId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('title', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('url', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'variable_questions',
        columns: [
          col('commit', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('dismissedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('file', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('line', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('linkId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('projectId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('repositoryId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('url', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('variable', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'vulnerabilities',
        columns: [
          col('advisory', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('cve', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('detectedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('fixedVersion', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('isPendingFix', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('isProduction', 'bool', { notNull: true, codecRef: { codecId: 'pg/bool@1' } }),
          col('manager', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('package', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('path', 'text[]', { notNull: true, codecRef: { codecId: 'pg/text@1', many: true } }),
          col('repositoryId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('severity', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('title', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('url', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('version', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'vulnerabilities_manager_check_7045a6f3',
            sql`"manager" IN ('npm', 'pnpm')`,
          ),
          checkExpression(
            'vulnerabilities_path_elem_not_null_afae3f60',
            sql`array_position("path", NULL) IS NULL`,
          ),
          checkExpression(
            'vulnerabilities_severity_check_70fa1cb5',
            sql`"severity" IN ('critical', 'high', 'moderate', 'low')`,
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
        table: 'failed_workflows',
        constraint: 'failed_workflows_repositoryId_path_key',
        columns: ['repositoryId', 'path'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'flagged_files',
        constraint: 'flagged_files_repositoryId_kind_path_key',
        columns: ['repositoryId', 'kind', 'path'],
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
        table: 'scan_steps',
        constraint: 'scan_steps_scanId_repositoryId_key',
        columns: ['scanId', 'repositoryId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'services',
        constraint: 'services_catalogKey_key',
        columns: ['catalogKey'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'variable_questions',
        constraint: 'variable_questions_projectId_variable_key',
        columns: ['projectId', 'variable'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'vulnerabilities',
        constraint: 'vulnerabilities_repositoryId_isPendingFix_package_version_advis',
        columns: ['repositoryId', 'isPendingFix', 'package', 'version', 'advisory'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'deployments',
        index: 'deployments_repositoryId_idx_dce7a8ba',
        columns: ['repositoryId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'evidence',
        index: 'evidence_repositoryId_idx_dce7a8ba',
        columns: ['repositoryId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'failed_workflows',
        index: 'failed_workflows_repositoryId_idx_dce7a8ba',
        columns: ['repositoryId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'flagged_files',
        index: 'flagged_files_repositoryId_idx_dce7a8ba',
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
        table: 'scan_steps',
        index: 'scan_steps_repositoryId_idx_dce7a8ba',
        columns: ['repositoryId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'scans',
        index: 'scans_active_key_0c2ae03c',
        expression: sql`("finishedAt" IS NULL)`,
        extras: { where: sql`"finishedAt" IS NULL`, unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'services',
        index: 'services_name_key_e40b0be1',
        expression: sql`lower(name)`,
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'support_ends',
        index: 'support_ends_repositoryId_idx_dce7a8ba',
        columns: ['repositoryId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'unreleased_commits',
        index: 'unreleased_commits_repositoryId_idx_dce7a8ba',
        columns: ['repositoryId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'variable_questions',
        index: 'variable_questions_linkId_idx_09c902f6',
        columns: ['linkId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'variable_questions',
        index: 'variable_questions_repositoryId_idx_dce7a8ba',
        columns: ['repositoryId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'vulnerabilities',
        index: 'vulnerabilities_repositoryId_idx_dce7a8ba',
        columns: ['repositoryId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'deployments',
        foreignKey: {
          name: 'deployments_repositoryId_fkey',
          columns: ['repositoryId'],
          references: { schema: 'public', table: 'repositories', columns: ['id'] },
          onDelete: 'cascade',
        },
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
        table: 'failed_workflows',
        foreignKey: {
          name: 'failed_workflows_repositoryId_fkey',
          columns: ['repositoryId'],
          references: { schema: 'public', table: 'repositories', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'flagged_files',
        foreignKey: {
          name: 'flagged_files_repositoryId_fkey',
          columns: ['repositoryId'],
          references: { schema: 'public', table: 'repositories', columns: ['id'] },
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
      this.addForeignKey({
        schema: 'public',
        table: 'scan_steps',
        foreignKey: {
          name: 'scan_steps_repositoryId_fkey',
          columns: ['repositoryId'],
          references: { schema: 'public', table: 'repositories', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'scan_steps',
        foreignKey: {
          name: 'scan_steps_scanId_fkey',
          columns: ['scanId'],
          references: { schema: 'public', table: 'scans', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'support_ends',
        foreignKey: {
          name: 'support_ends_repositoryId_fkey',
          columns: ['repositoryId'],
          references: { schema: 'public', table: 'repositories', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'unreleased_commits',
        foreignKey: {
          name: 'unreleased_commits_repositoryId_fkey',
          columns: ['repositoryId'],
          references: { schema: 'public', table: 'repositories', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'variable_questions',
        foreignKey: {
          name: 'variable_questions_linkId_fkey',
          columns: ['linkId'],
          references: { schema: 'public', table: 'links', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'variable_questions',
        foreignKey: {
          name: 'variable_questions_repositoryId_fkey',
          columns: ['repositoryId'],
          references: { schema: 'public', table: 'repositories', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'variable_questions',
        foreignKey: {
          name: 'variable_questions_projectId_fkey',
          columns: ['projectId'],
          references: { schema: 'public', table: 'projects', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'vulnerabilities',
        foreignKey: {
          name: 'vulnerabilities_repositoryId_fkey',
          columns: ['repositoryId'],
          references: { schema: 'public', table: 'repositories', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
