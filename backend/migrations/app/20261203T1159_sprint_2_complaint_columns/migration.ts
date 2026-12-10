#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/8c80143819495f3800c8acc68b6b551b2fefffbf2157b1105b3d14eba46f6eb2/contract';
import startContract from '../../snapshots/8c80143819495f3800c8acc68b6b551b2fefffbf2157b1105b3d14eba46f6eb2/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/db745875a9a1268e7b002b5107517134f3c75d0fb23357abc49e09c0a2f653d5/contract';
import endContract from '../../snapshots/db745875a9a1268e7b002b5107517134f3c75d0fb23357abc49e09c0a2f653d5/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      ...this.renameColumn({
        schema: 'public',
        table: 'complaints',
        column: 'assigned_technician_id',
        to: 'assigned_to',
      }),
      ...this.renameColumn({
        schema: 'public',
        table: 'status_history',
        column: 'note',
        to: 'notes',
      }),
      this.addColumn({
        schema: 'public',
        table: 'complaints',
        column: col('photo_url', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
