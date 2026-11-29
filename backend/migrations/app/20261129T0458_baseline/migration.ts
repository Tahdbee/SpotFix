#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/4a04b71de1d70f0a8be4618a6a6fa0c083926b21f4f594970925eb0505c8e332/contract';
import endContract from '../../snapshots/4a04b71de1d70f0a8be4618a6a6fa0c083926b21f4f594970925eb0505c8e332/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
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
        table: 'buildings',
        columns: [
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'categories',
        columns: [
          col('icon', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('sla_hours', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'complaint_attachments',
        columns: [
          col('complaint_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('file_name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('file_size_bytes', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('file_url', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('mime_type', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('uploaded_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('uploaded_by_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'complaint_events',
        columns: [
          col('actor_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('complaint_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('created_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('event_type', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('from_status', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('note', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('to_status', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'complaint_events_event_type_check_4b39e329',
            sql`"event_type" IN ('submitted', 'assigned', 'priority_changed', 'status_changed', 'note_added', 'closed')`,
          ),
          checkExpression(
            'complaint_events_from_status_check_152828bb',
            sql`"from_status" IN ('submitted', 'assigned', 'in_progress', 'resolved', 'closed')`,
          ),
          checkExpression(
            'complaint_events_to_status_check_080735e3',
            sql`"to_status" IN ('submitted', 'assigned', 'in_progress', 'resolved', 'closed')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'complaints',
        columns: [
          col('assigned_at', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('assigned_by_id', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('assigned_technician_id', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('building_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('category_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('closed_at', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('closed_by_id', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('created_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('priority', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('reporter_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('resolution_note', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('resolved_at', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('room_id', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('room_label', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('started_at', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('status', 'text', {
            notNull: true,
            default: lit('submitted'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('ticket_no', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('title', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updated_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('verification_note', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'complaints_priority_check_4fb75310',
            sql`"priority" IN ('low', 'medium', 'high', 'urgent')`,
          ),
          checkExpression(
            'complaints_status_check_ca56002f',
            sql`"status" IN ('submitted', 'assigned', 'in_progress', 'resolved', 'closed')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'rooms',
        columns: [
          col('building_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'technician_profiles',
        columns: [
          col('default_category_id', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('specialty', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('user_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['user_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'users',
        columns: [
          col('affiliation', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('created_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('email', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('full_name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('is_active', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('job_title', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('last_login_at', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('password_hash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('role', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'users_affiliation_check_8003f7fd',
            sql`"affiliation" IN ('student', 'lecturer')`,
          ),
          checkExpression(
            'users_role_check_2bc2d566',
            sql`"role" IN ('reporter', 'staff', 'technician', 'unit_head')`,
          ),
        ],
      }),
      this.addUnique({
        schema: 'public',
        table: 'buildings',
        constraint: 'buildings_name_key',
        columns: ['name'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'categories',
        constraint: 'categories_name_key',
        columns: ['name'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'complaints',
        constraint: 'complaints_ticket_no_key',
        columns: ['ticket_no'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'rooms',
        constraint: 'rooms_building_id_name_key',
        columns: ['building_id', 'name'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'users',
        constraint: 'users_email_key',
        columns: ['email'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'complaint_attachments',
        index: 'complaint_attachments_complaint_id_idx_6698401d',
        columns: ['complaint_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'complaint_attachments',
        index: 'complaint_attachments_uploaded_by_id_idx_3b353c4a',
        columns: ['uploaded_by_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'complaint_events',
        index: 'complaint_events_actor_id_idx_69a2164d',
        columns: ['actor_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'complaint_events',
        index: 'complaint_events_complaint_id_created_at_idx_1c65234f',
        columns: ['complaint_id', 'created_at'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'complaint_events',
        index: 'complaint_events_complaint_id_idx_6698401d',
        columns: ['complaint_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'complaints',
        index: 'complaints_assigned_by_id_idx_0eaeea51',
        columns: ['assigned_by_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'complaints',
        index: 'complaints_assigned_technician_id_idx_5fd8c3da',
        columns: ['assigned_technician_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'complaints',
        index: 'complaints_assigned_technician_id_status_idx_25c7f4f6',
        columns: ['assigned_technician_id', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'complaints',
        index: 'complaints_building_id_idx_ff27b70d',
        columns: ['building_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'complaints',
        index: 'complaints_category_id_idx_da7213d4',
        columns: ['category_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'complaints',
        index: 'complaints_category_id_status_idx_68e342c8',
        columns: ['category_id', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'complaints',
        index: 'complaints_closed_by_id_idx_faa103f9',
        columns: ['closed_by_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'complaints',
        index: 'complaints_created_at_idx_225d8c0f',
        columns: ['created_at'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'complaints',
        index: 'complaints_reporter_id_idx_3eeed9a0',
        columns: ['reporter_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'complaints',
        index: 'complaints_room_id_idx_c32a1e8c',
        columns: ['room_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'complaints',
        index: 'complaints_status_idx_e98638ab',
        columns: ['status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'rooms',
        index: 'rooms_building_id_idx_ff27b70d',
        columns: ['building_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'technician_profiles',
        index: 'technician_profiles_default_category_id_idx_3efcd8c6',
        columns: ['default_category_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'complaint_attachments',
        foreignKey: {
          name: 'complaint_attachments_complaint_id_fkey',
          columns: ['complaint_id'],
          references: { schema: 'public', table: 'complaints', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'complaint_attachments',
        foreignKey: {
          name: 'complaint_attachments_uploaded_by_id_fkey',
          columns: ['uploaded_by_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'complaint_events',
        foreignKey: {
          name: 'complaint_events_complaint_id_fkey',
          columns: ['complaint_id'],
          references: { schema: 'public', table: 'complaints', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'complaint_events',
        foreignKey: {
          name: 'complaint_events_actor_id_fkey',
          columns: ['actor_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'complaints',
        foreignKey: {
          name: 'complaints_reporter_id_fkey',
          columns: ['reporter_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'complaints',
        foreignKey: {
          name: 'complaints_assigned_technician_id_fkey',
          columns: ['assigned_technician_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'complaints',
        foreignKey: {
          name: 'complaints_assigned_by_id_fkey',
          columns: ['assigned_by_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'complaints',
        foreignKey: {
          name: 'complaints_closed_by_id_fkey',
          columns: ['closed_by_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'complaints',
        foreignKey: {
          name: 'complaints_category_id_fkey',
          columns: ['category_id'],
          references: { schema: 'public', table: 'categories', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'complaints',
        foreignKey: {
          name: 'complaints_building_id_fkey',
          columns: ['building_id'],
          references: { schema: 'public', table: 'buildings', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'complaints',
        foreignKey: {
          name: 'complaints_room_id_fkey',
          columns: ['room_id'],
          references: { schema: 'public', table: 'rooms', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'rooms',
        foreignKey: {
          name: 'rooms_building_id_fkey',
          columns: ['building_id'],
          references: { schema: 'public', table: 'buildings', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'technician_profiles',
        foreignKey: {
          name: 'technician_profiles_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'technician_profiles',
        foreignKey: {
          name: 'technician_profiles_default_category_id_fkey',
          columns: ['default_category_id'],
          references: { schema: 'public', table: 'categories', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
