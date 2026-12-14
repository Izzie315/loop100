/** Build once per reaction update rather than scanning every reaction per row. */
export function indexReactions<T extends { note_id: string; reaction: string }>(rows: T[]) {
  const index = new Map<string, Map<string, T[]>>();
  for (const row of rows) {
    let note = index.get(row.note_id);
    if (!note) { note = new Map(); index.set(row.note_id, note); }
    const hits = note.get(row.reaction);
    if (hits) hits.push(row);
    else note.set(row.reaction, [row]);
  }
  return index;
}