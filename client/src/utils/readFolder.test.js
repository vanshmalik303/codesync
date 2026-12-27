import { describe, expect, it } from 'vitest';
import { readFolder } from './readFolder.js';

/** A stand-in for the File objects the browser gives us. */
function fakeFile(path, content = 'code', size = content.length) {
  return {
    name: path.split('/').pop(),
    webkitRelativePath: path,
    size,
    text: async () => content,
  };
}

describe('readFolder', () => {
  it('keeps code and skips secrets, images, large files and node_modules', async () => {
    const result = await readFolder([
      fakeFile('app/src/index.js', 'hello'),
      fakeFile('app/node_modules/react/index.js'),
      fakeFile('app/.env'),
      fakeFile('app/.env.local'),
      fakeFile('app/server.key'),
      fakeFile('app/logo.png', 'PNG\0data'),
      fakeFile('app/huge.js', 'x', 5000000),
    ]);

    expect(result.files).toEqual([
      { name: 'app/src/index.js', content: 'hello' },
    ]);
    expect(result.skippedCount).toBe(5);
  });

  it('refuses a folder with too many files', async () => {
    const manyFiles = Array.from({ length: 201 }, (_, i) =>
      fakeFile(`app/file${i}.js`)
    );
    await expect(readFolder(manyFiles)).rejects.toThrow('too big');
  });
});
