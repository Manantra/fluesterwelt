import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "bun:test";
import type { Note } from "$lib/notes/note";
import { standIn, storage } from "$lib/testing/browserStandIns";
import {
  parseBackup,
  planRestore,
  type Backup,
  type ClassData,
} from "./backup";

const zebra = { id: 1, slug: "zebra", depth: 0.5, spawnX: 0.1, spawnY: 0.2 };
const note: Note = {
  id: 1,
  x: 0.1,
  y: 0.1,
  width: 0.3,
  height: 0.3,
  text: "Seite 12",
  ink: "dark",
  strokes: [{ ink: "red", points: [0.1, 0.2] }],
  mode: "type",
};
const data: ClassData = {
  savanna: [zebra],
  sightings: { "savanna:zebra": 4 },
  arrived: 1,
  notes: [note],
};
const backup: Backup = {
  app: "fluesterwelt",
  version: 1,
  classes: [{ id: "a", name: "3a", data }],
};
const text = (value: unknown) => JSON.stringify(value);

describe("parseBackup", () => {
  it("reads back what was saved", () => {
    expect(parseBackup(text(backup))).toEqual(backup);
  });

  it("refuses files that are not a backup", () => {
    for (const other of [
      "not json",
      "null",
      "[]",
      text({ classes: backup.classes }),
      text({ ...backup, app: "other" }),
      text({ ...backup, version: 2 }),
      text({ ...backup, classes: [] }),
      text({ ...backup, classes: [{ id: "../x", name: "3a", data }] }),
    ])
      expect(parseBackup(other)).toBeNull();
  });

  it("leaves out whatever would break the app, and keeps the rest", () => {
    const damaged = {
      savanna: [null, zebra, { ...zebra, depth: "near" }, zebra],
      sightings: { "savanna:zebra": 4, "savanna:lion": -1, bad: "x" },
      arrived: "many",
      notes: [null, { ...note, strokes: [null, note.strokes[0]] }, note],
      unknown: [1],
    };
    const classes = [{ id: "a", name: "3a", data: damaged }];
    expect(parseBackup(text({ ...backup, classes }))?.classes[0].data).toEqual({
      // Ids are what the page tells things apart by, so never two the same.
      savanna: [zebra, { ...zebra, id: 2 }],
      sightings: { "savanna:zebra": 4 },
      notes: [note, { ...note, id: 2 }],
    });
  });

  it("leaves out drawings and notes that could not be shown", () => {
    const stroke = note.strokes[0];
    const strokes = [
      stroke,
      { ...stroke, ink: "purple" },
      { ...stroke, points: [0.1, 0.2, 0.3] },
    ];
    // 1e400 is valid JSON, and reads as Infinity.
    const file = text({
      ...backup,
      classes: [
        { id: "a", name: "3a", data: { notes: [{ ...note, strokes }, note] } },
      ],
    }).replace(/"x":0.1(?!.*"x":0.1)/, '"x":1e400');
    expect(file).toContain("1e400");
    expect(parseBackup(file)?.classes[0].data).toEqual({ notes: [note] });
  });

  it("never lists the same Class twice", () => {
    const classes = [backup.classes[0], backup.classes[0]];
    expect(parseBackup(text({ ...backup, classes }))?.classes).toHaveLength(1);
  });
});

describe("planRestore", () => {
  const copy = (name: string) => `${name} (Kopie)`;
  const freshId = () => "fresh";

  it("adds a Class this computer does not have", () => {
    expect(planRestore([], backup, freshId, copy)).toEqual({
      add: backup.classes,
      same: 0,
    });
  });

  it("skips one that is already here just as it was saved", () => {
    expect(planRestore(backup.classes, backup, freshId, copy)).toEqual({
      add: [],
      same: 1,
    });
  });

  it("adds a copy, rather than overwrite one that has moved on", () => {
    const here = [{ ...backup.classes[0], data: { arrived: 9 } }];
    expect(planRestore(here, backup, freshId, copy)).toEqual({
      add: [{ id: "fresh", name: "3a (Kopie)", data }],
      same: 0,
    });
  });
});

describe("restoring the same file again", () => {
  it("does not add a second copy, whatever the first is called now", () => {
    const changed = { ...backup.classes[0], data: { arrived: 9 } };
    const copy = { id: "fresh", name: "3a alt", data };
    const plan = planRestore(
      [changed, copy],
      backup,
      () => "again",
      (name) => `${name} (Kopie)`,
    );
    expect(plan).toEqual({ add: [], same: 1 });
  });
});

describe("the teacher's Classes", () => {
  let classes: typeof import("./classes.svelte").classes;
  let takeAway: () => void;
  const PREFIX = "class-noise-level:class:";

  beforeAll(async () => {
    takeAway = standIn();
    ({ classes } = await import("./classes.svelte"));
  });
  afterAll(() => takeAway());
  beforeEach(() => {
    storage.clear();
    const list = { classes: [{ id: "a", name: "3a" }], currentId: "a" };
    storage.setItem("class-noise-level:classes", text(list));
    classes.sync();
    storage.setItem(`${PREFIX}a:savanna`, text(data.savanna));
    storage.setItem(`${PREFIX}a:sightings`, text(data.sightings));
    storage.setItem(`${PREFIX}a:arrived`, "1");
    storage.setItem(`${PREFIX}a:notes`, text(data.notes));
  });

  it("move to another computer whole, next to what is there", () => {
    const saved = parseBackup(text(classes.backup()))!;
    storage.clear();
    storage.setItem(
      "class-noise-level:classes",
      text({ classes: [{ id: "z", name: "4b" }], currentId: "z" }),
    );
    classes.sync();
    expect(classes.restore(saved, String)).toEqual({ added: 1, same: 0 });
    expect(classes.all.map(({ name }) => name)).toEqual(["4b", "3a"]);
    expect(classes.currentId).toBe("z");
    expect(JSON.parse(storage.getItem(`${PREFIX}a:notes`)!)).toEqual([note]);
    expect(storage.getItem(`${PREFIX}a:arrived`)).toBe("1");
    expect(classes.restore(saved, String)).toEqual({ added: 0, same: 1 });
  });

  it("are saved with what the browser had no room for", () => {
    const setItem = storage.setItem;
    storage.setItem = () => {
      throw new Error("QuotaExceededError");
    };
    try {
      classes.keep("arrived", 7);
    } finally {
      storage.setItem = setItem;
    }
    expect(storage.getItem(`${PREFIX}a:arrived`)).toBe("1");
    expect(classes.backup().classes[0].data.arrived).toBe(7);
    // Once there is room again, what is stored counts.
    classes.keep("arrived", 8);
    expect(storage.getItem(`${PREFIX}a:arrived`)).toBe("8");
    expect(classes.backup().classes[0].data.arrived).toBe(8);
    classes.keep("arrived", null);
    expect(storage.getItem(`${PREFIX}a:arrived`)).toBeNull();
    expect(classes.backup().classes[0].data.arrived).toBeUndefined();
  });

  it("are left as they were when there is no room", () => {
    const saved = classes.backup();
    saved.classes[0] = { ...saved.classes[0], id: "b" };
    const before = classes.all;
    const setItem = storage.setItem;
    storage.setItem = (key, value) => {
      if (key.endsWith("b:notes")) throw new Error("QuotaExceededError");
      setItem(key, value);
    };
    try {
      expect(() => classes.restore(saved, String)).toThrow();
    } finally {
      storage.setItem = setItem;
    }
    expect(classes.all).toBe(before);
    const keys = Array.from({ length: storage.length }, (_, i) =>
      storage.key(i),
    );
    expect(keys.filter((key) => key?.includes(":b:"))).toEqual([]);
  });
});
