<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue';
import { NeonEngine, getPreset } from 'neonengine';

const canvas = ref<HTMLCanvasElement>();
let engine:NeonEngine|undefined;
onMounted(() => {
  if (!canvas.value) return;
  engine = new NeonEngine(canvas.value);
  const preset = getPreset('classic')!;
  engine.add(preset.object);
  engine.configure({ lighting:preset.lighting });
});
onBeforeUnmount(() => engine?.dispose());
</script>
<template>
  <canvas ref="canvas" class="material" aria-label="Press the neon tube to send a pulse" />
</template>
<style scoped>
.material { display:block; width:100%; height:380px; touch-action:none }
</style>
