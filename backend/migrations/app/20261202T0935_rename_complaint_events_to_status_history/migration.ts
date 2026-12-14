#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/8c80143819495f3800c8acc68b6b551b2fefffbf2157b1105b3d14eba46f6eb2/contract';
import endContract from '../../snapshots/8c80143819495f3800c8acc68b6b551b2fefffbf2157b1105b3d14eba46f6eb2/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/94f4abaa98dd116051968a131ee1ac8a776b069ac9bd05731201aece8bf78562/contract';
import startContract from '../../snapshots/94f4abaa98dd116051968a131ee1ac8a776b069ac9bd05731201aece8bf78562/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      ...this.renameTable({ schema: 'public', table: 'complaint_events', to: 'status_history' }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
