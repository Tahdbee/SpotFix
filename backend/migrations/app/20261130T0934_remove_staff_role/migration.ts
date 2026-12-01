#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/4a04b71de1d70f0a8be4618a6a6fa0c083926b21f4f594970925eb0505c8e332/contract';
import startContract from '../../snapshots/4a04b71de1d70f0a8be4618a6a6fa0c083926b21f4f594970925eb0505c8e332/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/94f4abaa98dd116051968a131ee1ac8a776b069ac9bd05731201aece8bf78562/contract';
import endContract from '../../snapshots/94f4abaa98dd116051968a131ee1ac8a776b069ac9bd05731201aece8bf78562/contract.json' with { type: 'json' };
import { asNamespaceId } from '@prisma/orm-postgres/contract';
import { Migration, MigrationCLI, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropCheckConstraint({
        schema: 'public',
        table: 'users',
        constraint: 'users_role_check_2bc2d566',
      }),
      this.removeStoredValue({
        schema: 'public',
        table: 'users',
        column: 'role',
        value: 'staff',
        codecRef: { codecId: 'pg/text@1' },
        enumValue: { namespaceId: asNamespaceId('public'), enum: 'Role', member: 'staff' },
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'users',
        constraint: 'users_role_check_57617734',
        expression: sql`"role" IN ('reporter', 'technician', 'unit_head')`,
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
