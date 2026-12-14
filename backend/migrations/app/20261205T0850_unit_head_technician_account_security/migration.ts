#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/11fb759f92ba7efe9929856add3a18ce888004eff48d257273a29d38fab19db7/contract';
import endContract from '../../snapshots/11fb759f92ba7efe9929856add3a18ce888004eff48d257273a29d38fab19db7/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/db745875a9a1268e7b002b5107517134f3c75d0fb23357abc49e09c0a2f653d5/contract';
import startContract from '../../snapshots/db745875a9a1268e7b002b5107517134f3c75d0fb23357abc49e09c0a2f653d5/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'users',
        column: col('password_change_required', 'bool', {
          notNull: true,
          default: lit(false),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'users',
        column: col('session_version', 'int4', {
          notNull: true,
          default: lit(0),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
