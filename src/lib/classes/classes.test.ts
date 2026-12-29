import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { standIn, storage } from "$lib/testing/browserStandIns";

const KEY = "class-noise-level:classes";
let classes: typeof import("./classes.svelte").classes;
let takeAway: () => void;

beforeAll(async () => {
  takeAway = standIn();
  ({ classes } = await import("./classes.svelte"));
});
afterAll(() => takeAway());

const names = () =>
  JSON.parse(storage.getItem(KEY)!).classes.map(
    ({ name }: { name: string }) => name,
  );

/** What another tab does: writes the list without this one knowing. */
function elsewhere(ids: string[], currentId: string) {
  const list = { classes: ids.map((id) => ({ id, name: id })), currentId };
  storage.setItem(KEY, JSON.stringify(list));
}

describe("two tabs open", () => {
  it("never loses a Class added in the other one", () => {
    elsewhere(["a", "b"], "a");
    classes.sync();
    elsewhere(["a", "b", "new"], "a");
    classes.select("b");
    expect(names()).toEqual(["a", "b", "new"]);
    expect(classes.currentId).toBe("b");
    elsewhere(["a", "b", "new", "newer"], "a");
    classes.add("mine");
    expect(names()).toEqual(["a", "b", "new", "newer", "mine"]);
  });

  it("shows the other tab's changes without switching Class", () => {
    elsewhere(["a", "b", "c"], "c");
    classes.sync();
    expect(classes.all.map(({ id }) => id)).toEqual(["a", "b", "c"]);
    expect(classes.currentId).toBe("b");
  });

  it("moves on when its own Class was deleted in the other one", () => {
    expect(classes.currentDeletedElsewhere).toBe(false);
    elsewhere(["a", "c"], "c");
    expect(classes.currentDeletedElsewhere).toBe(true);
    storage.setItem("class-noise-level:class:b:timer", "{}");
    classes.remove("b");
    expect(classes.currentId).toBe("c");
    expect(names()).toEqual(["a", "c"]);
    expect(storage.getItem("class-noise-level:class:b:timer")).toBeNull();
  });
});
