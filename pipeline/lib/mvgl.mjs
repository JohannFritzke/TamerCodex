// Reads the file index of an MDB1 (.mvgl) archive without unpacking it.
// Layout (DSTS, little endian):
//   0x00 "MDB1" | u32 treeEntryCount | u32 nameCount | u32 dataEntryCount | u64 dataStart | u64 totalSize
//   0x20 tree entries, 16 bytes each
//   then name entries, 128 bytes each: 4-byte extension (space padded) + 124-byte path (NUL terminated)
import { openSync, readSync, closeSync } from 'node:fs';

export function listMvglFiles(archivePath) {
  const fd = openSync(archivePath, 'r');
  try {
    const header = Buffer.alloc(0x20);
    readSync(fd, header, 0, 0x20, 0);
    if (header.toString('ascii', 0, 4) !== 'MDB1') {
      throw new Error(`${archivePath} is not an MDB1 archive`);
    }
    const treeCount = header.readUInt32LE(4);
    const nameCount = header.readUInt32LE(8);
    const names = Buffer.alloc(nameCount * 128);
    readSync(fd, names, 0, names.length, 0x20 + treeCount * 16);

    const files = [];
    for (let i = 0; i < nameCount; i++) {
      const entry = names.subarray(i * 128, (i + 1) * 128);
      const ext = entry.toString('ascii', 0, 4).replace(/[\0 ]+$/, '');
      const end = entry.indexOf(0, 4);
      const name = entry.toString('ascii', 4, end === -1 ? 128 : end);
      if (!name) continue;
      // The archive uses backslashes; the CLI accepts forward slashes too.
      files.push({ path: `${name.replaceAll('\\', '/')}${ext ? '.' + ext : ''}`, ext });
    }
    return files;
  } finally {
    closeSync(fd);
  }
}
