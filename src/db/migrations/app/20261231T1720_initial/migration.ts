#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/fc2d6331ee2f5588ebbb36e366836293304624e55593481423d9e8cf6e8cef12/contract';
import endContract from '../../snapshots/fc2d6331ee2f5588ebbb36e366836293304624e55593481423d9e8cf6e8cef12/contract.json' with { type: 'json' };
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
        table: 'action_decisions',
        columns: [
          col('action_id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('created_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('handled_at', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('is_found_again', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('known_advisories', 'text[]', {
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
          primaryKey(['action_id']),
          checkExpression(
            'action_decision_outcome_f5c0ee4a',
            sql`num_nonnulls("until", "reason", "handled_at") = 1`,
          ),
          checkExpression(
            'action_decisions_known_advisories_elem_not_null_f7de9d37',
            sql`array_position("known_advisories", NULL) IS NULL`,
          ),
          checkExpression(
            'action_decisions_level_check_600134b9',
            sql`"level" IN ('critical', 'high', 'moderate', 'low', 'info')`,
          ),
          checkExpression(
            'action_decisions_reason_check_ccd0a1cd',
            sql`"reason" IN ('acceptedRisk', 'falseAlarm', 'notConcerned')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'connectors',
        columns: [
          col('is_disabled', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('platform', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('token_expires_at', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['platform'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'deployments',
        columns: [
          col('commit', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('commit_url', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('deployed_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('environment', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('is_production', 'bool', { notNull: true, codecRef: { codecId: 'pg/bool@1' } }),
          col('repository_id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('url', 'text', { codecRef: { codecId: 'pg/text@1' } }),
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
          col('project_service_id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('repository_id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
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
          col('detected_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('failed_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('path', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('repository_id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('url', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'flagged_files',
        columns: [
          col('detected_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('kind', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('path', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('repository_id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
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
        table: 'measures',
        columns: [
          col('limit', 'float8', { codecRef: { codecId: 'pg/float8@1' } }),
          col('metric', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('read_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('resets_at', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('resource_id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('value', 'float8', { notNull: true, codecRef: { codecId: 'pg/float8@1' } }),
        ],
        constraints: [
          primaryKey(['resource_id', 'metric']),
          checkExpression(
            'measures_metric_check_f31fc67a',
            sql`"metric" IN ('computeTime', 'egress', 'databaseSize', 'storageSize', 'users')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'project_repositories',
        columns: [
          col('folder', 'text', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('project_id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('repository_id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['project_id', 'repository_id', 'folder'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'project_services',
        columns: [
          col('created_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('detected_environment', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('detected_usage', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('detection_key', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('manual_environment', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('manual_resource', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('manual_usage', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('missing_since', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('project_id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('rejected_at', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('resource_id', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('service_id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updated_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'manual_service_usage_ab497172',
            sql`"detection_key" IS NOT NULL OR "manual_usage" IS NOT NULL`,
          ),
          checkExpression(
            'project_services_detected_environment_check_e9f98ad0',
            sql`"detected_environment" IN ('all', 'production', 'preview')`,
          ),
          checkExpression(
            'project_services_detected_usage_check_15bba9cc',
            sql`"detected_usage" IN ('repository', 'hosting', 'database', 'auth', 'email', 'domain', 'storage', 'payment', 'errorTracking', 'analytics', 'other')`,
          ),
          checkExpression(
            'project_services_manual_environment_check_41aa2af4',
            sql`"manual_environment" IN ('all', 'production', 'preview')`,
          ),
          checkExpression(
            'project_services_manual_usage_check_659c54d9',
            sql`"manual_usage" IN ('repository', 'hosting', 'database', 'auth', 'email', 'domain', 'storage', 'payment', 'errorTracking', 'analytics', 'other')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'projects',
        columns: [
          col('color', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('created_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('detected_address', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('detected_description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('detected_kind', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('manual_address', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('manual_description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('manual_kind', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('state', 'text', {
            notNull: true,
            default: lit('active'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('updated_at', 'timestamptz(3)', {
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
            'projects_detected_kind_check_aa6a6be4',
            sql`"detected_kind" IN ('website', 'webApp', 'mobileApp', 'api', 'cli', 'game', 'other')`,
          ),
          checkExpression(
            'projects_manual_kind_check_0168ae97',
            sql`"manual_kind" IN ('website', 'webApp', 'mobileApp', 'api', 'cli', 'game', 'other')`,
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
          col('analyzed_commit', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('are_workflows_read', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('comparison_url', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('created_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('default_branch', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('external_id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('full_name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('is_audited', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('is_tracked', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('platform', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('pushed_at', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('unreleased_count', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('updated_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'resources',
        columns: [
          col('created_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('external_id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('last_active_at', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('missing_since', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('platform', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('read_at', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('region', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('stage', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('state', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('support_ends_at', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('updated_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('url', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('version', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'resources_stage_check_11d0bf01',
            sql`"stage" IN ('development', 'production')`,
          ),
          checkExpression(
            'resources_state_check_0694ba24',
            sql`"state" IN ('active', 'paused', 'blocked', 'unhealthy', 'unknown')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'scan_steps',
        columns: [
          col('failure', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('finished_at', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('has_new_code', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('has_new_version', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('is_partial', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('missing_services', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('new_services', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('platform', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('repository_id', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('resolved_actions', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('scan_id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('started_at', 'timestamptz(3)', {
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
            'scan_step_target_414a5736',
            sql`num_nonnulls("repository_id", platform) = 1`,
          ),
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
          col('finished_at', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('started_at', 'timestamptz(3)', {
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
          col('catalog_key', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('created_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('name', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('updated_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('usage', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'service_origin_74c181ed',
            sql`num_nonnulls("catalog_key", name) = 1 AND (name IS NULL) = (usage IS NULL)`,
          ),
          checkExpression(
            'services_usage_check_298471af',
            sql`"usage" IN ('repository', 'hosting', 'database', 'auth', 'email', 'domain', 'storage', 'payment', 'errorTracking', 'analytics', 'other')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'support_ends',
        columns: [
          col('advised_version', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('ends_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('product', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('repository_id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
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
          col('committed_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('repository_id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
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
          col('created_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('dismissed_at', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('file', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('line', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('project_id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('project_service_id', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('repository_id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('url', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('variable', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'vulnerabilities',
        columns: [
          col('advisory_id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('cve', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('dependency_path', 'text[]', {
            notNull: true,
            codecRef: { codecId: 'pg/text@1', many: true },
          }),
          col('detected_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('fixed_version', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('is_pending_fix', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('is_production', 'bool', { notNull: true, codecRef: { codecId: 'pg/bool@1' } }),
          col('manager', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('package', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('repository_id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('severity', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('title', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('url', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('version', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'vulnerabilities_dependency_path_elem_not_null_6f00c035',
            sql`array_position("dependency_path", NULL) IS NULL`,
          ),
          checkExpression(
            'vulnerabilities_manager_check_7045a6f3',
            sql`"manager" IN ('npm', 'pnpm')`,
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
        constraint: 'evidence_project_service_id_repository_id_file_kind_signal_key',
        columns: ['project_service_id', 'repository_id', 'file', 'kind', 'signal'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'failed_workflows',
        constraint: 'failed_workflows_repository_id_path_key',
        columns: ['repository_id', 'path'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'flagged_files',
        constraint: 'flagged_files_repository_id_kind_path_key',
        columns: ['repository_id', 'kind', 'path'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'project_services',
        constraint: 'project_services_project_id_detection_key_key',
        columns: ['project_id', 'detection_key'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'repositories',
        constraint: 'repositories_platform_external_id_key',
        columns: ['platform', 'external_id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'resources',
        constraint: 'resources_platform_external_id_key',
        columns: ['platform', 'external_id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'scan_steps',
        constraint: 'scan_steps_scan_id_platform_key',
        columns: ['scan_id', 'platform'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'scan_steps',
        constraint: 'scan_steps_scan_id_repository_id_key',
        columns: ['scan_id', 'repository_id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'services',
        constraint: 'services_catalog_key_key',
        columns: ['catalog_key'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'support_ends',
        constraint: 'support_ends_repository_id_product_version_key',
        columns: ['repository_id', 'product', 'version'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'unreleased_commits',
        constraint: 'unreleased_commits_repository_id_commit_key',
        columns: ['repository_id', 'commit'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'variable_questions',
        constraint: 'variable_questions_project_id_variable_key',
        columns: ['project_id', 'variable'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'vulnerabilities',
        constraint: 'vulnerabilities_repository_id_is_pending_fix_package_version_ad',
        columns: ['repository_id', 'is_pending_fix', 'package', 'version', 'advisory_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'deployments',
        index: 'deployments_repository_id_idx_a3747849',
        columns: ['repository_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'evidence',
        index: 'evidence_repository_id_idx_a3747849',
        columns: ['repository_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'failed_workflows',
        index: 'failed_workflows_repository_id_idx_a3747849',
        columns: ['repository_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'flagged_files',
        index: 'flagged_files_repository_id_idx_a3747849',
        columns: ['repository_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'project_repositories',
        index: 'project_repositories_repository_id_idx_a3747849',
        columns: ['repository_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'project_services',
        index: 'project_services_resource_id_idx_627572c9',
        columns: ['resource_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'project_services',
        index: 'project_services_service_id_idx_cd05e196',
        columns: ['service_id'],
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
        index: 'scan_steps_repository_id_idx_a3747849',
        columns: ['repository_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'scans',
        index: 'scans_active_key_b009464c',
        expression: sql`("finished_at" IS NULL)`,
        extras: { where: sql`"finished_at" IS NULL`, unique: true },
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
        index: 'support_ends_repository_id_idx_a3747849',
        columns: ['repository_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'unreleased_commits',
        index: 'unreleased_commits_repository_id_idx_a3747849',
        columns: ['repository_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'variable_questions',
        index: 'variable_questions_project_service_id_idx_81c35bdc',
        columns: ['project_service_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'variable_questions',
        index: 'variable_questions_repository_id_idx_a3747849',
        columns: ['repository_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'vulnerabilities',
        index: 'vulnerabilities_repository_id_idx_a3747849',
        columns: ['repository_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'deployments',
        foreignKey: {
          name: 'deployments_repository_id_fkey',
          columns: ['repository_id'],
          references: { schema: 'public', table: 'repositories', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'evidence',
        foreignKey: {
          name: 'evidence_repository_id_fkey',
          columns: ['repository_id'],
          references: { schema: 'public', table: 'repositories', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'evidence',
        foreignKey: {
          name: 'evidence_project_service_id_fkey',
          columns: ['project_service_id'],
          references: { schema: 'public', table: 'project_services', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'failed_workflows',
        foreignKey: {
          name: 'failed_workflows_repository_id_fkey',
          columns: ['repository_id'],
          references: { schema: 'public', table: 'repositories', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'flagged_files',
        foreignKey: {
          name: 'flagged_files_repository_id_fkey',
          columns: ['repository_id'],
          references: { schema: 'public', table: 'repositories', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'measures',
        foreignKey: {
          name: 'measures_resource_id_fkey',
          columns: ['resource_id'],
          references: { schema: 'public', table: 'resources', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'project_repositories',
        foreignKey: {
          name: 'project_repositories_repository_id_fkey',
          columns: ['repository_id'],
          references: { schema: 'public', table: 'repositories', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'project_repositories',
        foreignKey: {
          name: 'project_repositories_project_id_fkey',
          columns: ['project_id'],
          references: { schema: 'public', table: 'projects', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'project_services',
        foreignKey: {
          name: 'project_services_resource_id_fkey',
          columns: ['resource_id'],
          references: { schema: 'public', table: 'resources', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'project_services',
        foreignKey: {
          name: 'project_services_service_id_fkey',
          columns: ['service_id'],
          references: { schema: 'public', table: 'services', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'project_services',
        foreignKey: {
          name: 'project_services_project_id_fkey',
          columns: ['project_id'],
          references: { schema: 'public', table: 'projects', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'scan_steps',
        foreignKey: {
          name: 'scan_steps_repository_id_fkey',
          columns: ['repository_id'],
          references: { schema: 'public', table: 'repositories', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'scan_steps',
        foreignKey: {
          name: 'scan_steps_scan_id_fkey',
          columns: ['scan_id'],
          references: { schema: 'public', table: 'scans', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'support_ends',
        foreignKey: {
          name: 'support_ends_repository_id_fkey',
          columns: ['repository_id'],
          references: { schema: 'public', table: 'repositories', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'unreleased_commits',
        foreignKey: {
          name: 'unreleased_commits_repository_id_fkey',
          columns: ['repository_id'],
          references: { schema: 'public', table: 'repositories', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'variable_questions',
        foreignKey: {
          name: 'variable_questions_project_service_id_fkey',
          columns: ['project_service_id'],
          references: { schema: 'public', table: 'project_services', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'variable_questions',
        foreignKey: {
          name: 'variable_questions_repository_id_fkey',
          columns: ['repository_id'],
          references: { schema: 'public', table: 'repositories', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'variable_questions',
        foreignKey: {
          name: 'variable_questions_project_id_fkey',
          columns: ['project_id'],
          references: { schema: 'public', table: 'projects', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'vulnerabilities',
        foreignKey: {
          name: 'vulnerabilities_repository_id_fkey',
          columns: ['repository_id'],
          references: { schema: 'public', table: 'repositories', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
