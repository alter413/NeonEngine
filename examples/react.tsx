import React, { useEffect, useRef } from 'react';
import { NeonEngine,getPreset } from 'neonengine';

export function LiquidMaterial() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const engine = new NeonEngine(ref.current);
    const preset = getPreset('chem-blue')!;
    engine.add(preset.object);
    engine.configure({ lighting: preset.lighting });
    return () => engine.dispose();
  }, []);
  return <canvas ref={ref} aria-label="Drag to stir the material"
    style={{ display:'block', width:'100%', height:380, touchAction:'none' }} />;
}

