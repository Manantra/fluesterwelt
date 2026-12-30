<script lang="ts">
  /**
   * Save every Class as a file, or add the Classes from one: the only way to
   * keep them safe or take them to another computer, since nothing the app
   * remembers ever leaves this browser by itself.
   */

  import { MAX_BACKUP_BYTES, parseBackup } from "$lib/classes/backup";
  import { classes } from "$lib/classes/classes.svelte";
  import { className, t } from "$lib/i18n/index.svelte";

  let files: HTMLInputElement;
  let message = $state<{ text: string; failed: boolean } | null>(null);

  const say = (text: string) => (message = { text, failed: false });
  const fail = (text: string) => (message = { text, failed: true });

  /** The teacher's own date, for the file's name. */
  function dateStamp() {
    const now = new Date();
    const two = (value: number) => String(value).padStart(2, "0");
    return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
  }

  function save() {
    const file = new Blob([JSON.stringify(classes.backup(), null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = `fluesterwelt-${dateStamp()}.json`;
    link.click();
    // Not at once: some browsers only start reading it after the click.
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    say(t("backup.saved"));
  }

  async function load() {
    const file = files.files?.[0];
    if (!file) return;
    try {
      const backup =
        file.size <= MAX_BACKUP_BYTES ? parseBackup(await file.text()) : null;
      if (!backup) {
        fail(t("backup.invalid"));
        return;
      }
      const { added, same } = classes.restore(backup, (name) =>
        // Short enough that the class name's own limit never cuts the ending.
        t("backup.copy", { name: className(name).slice(0, 24).trim() }),
      );
      say(
        [
          added > 0 && t("backup.added", { count: added }),
          same > 0 && t("backup.same", { count: same }),
        ]
          .filter(Boolean)
          .join(" "),
      );
    } catch {
      fail(t("backup.failed"));
    } finally {
      // So choosing the same file again counts as a change.
      files.value = "";
    }
  }

  const button =
    "rounded-md border border-slate-400 px-3 py-1.5 text-sm font-medium hover:bg-slate-50";
</script>

<section class="mt-4 border-t border-slate-200 pt-4">
  <h2 class="text-sm font-semibold text-slate-900">{t("backup.title")}</h2>
  <p class="mt-1 text-xs text-slate-600">{t("backup.hint")}</p>
  <div class="mt-3 flex flex-wrap gap-2">
    <button type="button" class={button} onclick={save}
      >{t("backup.save")}</button
    >
    <button type="button" class={button} onclick={() => files.click()}
      >{t("backup.load")}</button
    >
    <input
      bind:this={files}
      type="file"
      accept=".json,application/json"
      class="hidden"
      onchange={load}
    />
  </div>
  <p
    class="mt-2 text-sm {message?.failed
      ? 'text-rose-700'
      : 'text-emerald-700'}"
    role="status"
  >
    {message?.text ?? ""}
  </p>
</section>
