<script lang="ts">
  /** What a mistyped or outdated address shows, in the teacher's language. */

  import { page } from "$app/state";
  import DocPage from "$lib/components/DocPage.svelte";
  import { t } from "$lib/i18n/index.svelte";

  const missing = $derived(page.status === 404);
  const title = $derived(t(missing ? "error.missing" : "error.failed"));
</script>

<svelte:head>
  <title>{title} – FlüsterWelt</title>
</svelte:head>

<DocPage {title} lede={t(missing ? "error.missingHint" : "error.failedHint")} />
