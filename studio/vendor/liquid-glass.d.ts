export function mediaBackground(element:HTMLCanvasElement,options:{dynamic:boolean}):unknown;
export class LiquidGlassEngine {
  constructor(canvas:HTMLCanvasElement,options:{autoStart:boolean;preserveDrawingBuffer:boolean;background:unknown});
  add(config:Record<string,unknown>):{update(config:Record<string,unknown>):void};
  setLights(lights:unknown[]):void;
  refreshBackground():void;
  render(time:number):void;
  dispose():void;
}
