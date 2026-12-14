#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/11fb759f92ba7efe9929856add3a18ce888004eff48d257273a29d38fab19db7/contract';
import startContract from '../../snapshots/11fb759f92ba7efe9929856add3a18ce888004eff48d257273a29d38fab19db7/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/95312d1aa5152be2ca7e48e6a9956ff299be37f49d0f0b84461929ac767c0b18/contract';
import endContract from '../../snapshots/95312d1aa5152be2ca7e48e6a9956ff299be37f49d0f0b84461929ac767c0b18/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'users',
        column: col('failed_login_attempts', 'int4', {
          notNull: true,
          default: lit(0),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'users',
        column: col('locked_until', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
