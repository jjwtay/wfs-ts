<script setup lang="ts">
import { type FilterSample, linesOf } from "./filter-samples.ts";

defineProps<{ samples: readonly FilterSample[] }>();
</script>

<template>
  <div v-for="{ code, filter } in samples" :key="code" class="sample">
    <pre class="code" tabindex="0"><code>{{ code }}</code></pre>
    <pre class="xml" tabindex="0"><code>{{ linesOf(filter) }}</code></pre>
  </div>
</template>

<style scoped>
.sample {
  margin: 16px 0;
  overflow: hidden;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
}
pre {
  margin: 0;
  padding: 12px 16px;
  overflow-x: auto;
  font-size: 13px;
  line-height: 1.6;
}
.sample code {
  padding: 0;
  background: none;
  color: var(--vp-c-text-1);
}
.code {
  background: var(--vp-code-block-bg);
}
.code code {
  font-weight: 600;
}
.xml code {
  color: var(--vp-c-text-2);
}
</style>
