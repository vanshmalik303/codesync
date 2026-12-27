import { describe, expect, it } from 'vitest';
import { getTreeRows } from './fileTree.js';

const files = [
  { id: '1', name: 'readme.txt' },
  { id: '2', name: 'src/pages/home.js' },
  { id: '3', name: 'src/app.js' },
];

function describeRows(rows) {
  return rows.map((row) => `${row.depth} ${row.type} ${row.name}`);
}

describe('getTreeRows', () => {
  it('puts files inside their folders, folders first', () => {
    expect(describeRows(getTreeRows(files, []))).toEqual([
      '0 folder src',
      '1 folder pages',
      '2 file home.js',
      '1 file app.js',
      '0 file readme.txt',
    ]);
  });

  it('hides everything inside a closed folder', () => {
    expect(describeRows(getTreeRows(files, ['src/']))).toEqual([
      '0 folder src',
      '0 file readme.txt',
    ]);
  });

  it('shows an empty folder but hides its marker file', () => {
    const rows = getTreeRows([{ id: '1', name: 'docs/.gitkeep' }], []);
    expect(describeRows(rows)).toEqual(['0 folder docs']);
    expect(rows[0].isEmpty).toBe(true);
  });
});
