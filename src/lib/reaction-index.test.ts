import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { indexReactions } from "./reaction-index";
import { isNearBottom, shouldFollowTail } from "./note-scroll";

describe("long conversation rendering", () => {
  it("groups reactions by their own note and kind without mixing participants", () => {
    const rows = Array.from({ length: 2000 }, (_, i) => ({ note_id: `note-${Math.floor(i / 2)}`, reaction: "heart", account_id: `person-${i}` }));
    const index = indexReactions(rows);
    assert.equal(index.size, 1000);
    assert.deepEqual(index.get("note-999")?.get("heart")?.map((row) => row.account_id), ["person-1998", "person-1999"]);
    assert.equal(index.get("note-999")?.get("smiley"), undefined);
  });
  it("does not follow arriving content when reading older notes", () => {
    assert.equal(isNearBottom(300, 8000, 600), false);
    assert.equal(shouldFollowTail("previous", "next", false), false);
    assert.equal(shouldFollowTail("previous", "next", true), true);
  });
});