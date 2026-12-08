import brandImage from './neon.svg?url';
const paths:Record<string,string>={
  drop:'M12 3c3 4 7 8.3 7 12a7 7 0 1 1-14 0c0-3.7 4-8 7-12z',
  bolt:'m13 2-8 12h6l-1 8 9-12h-6l1-8z',
  layers:'m12 3 9 5-9 5-9-5 9-5z M3 12l9 5 9-5 M3 16l9 5 9-5',
  plus:'M12 5v14M5 12h14',
  chevron:'m9 6 6 6-6 6',
  arrow:'M7 17 17 7M7 7h10v10',
  chevronDown:'m6 9 6 6 6-6',
  download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  upload:'M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4',
  play:'m9 5 11 7-11 7z',
  pause:'M9 5v14m6-14v14',
  step:'M17 5v14m-11-14 9 7-9 7z',
  reset:'M4 11a8 8 0 1 1 1.8 6M4 4v7h7',
  undo:'M9 5 4 10l5 5M4 10h10a5 5 0 0 1 5 5v3',
  redo:'m15 5 5 5-5 5m5-5H10a5 5 0 0 0-5 5v3',
  expand:'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
  eye:'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  sun:'M12 2v3m0 14v3M2 12h3m14 0h3m-3-7-2 2M7 17l-2 2m0-14 2 2m10 10 2 2m-3-7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z',
  grid:'M3 3h7v7H3z m11 0h7v7h-7zM3 14h7v7H3z m11 0h7v7h-7z',
  target:'M12 3v3m0 12v3M3 12h3m12 0h3 M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0z',
  hand:'M9 13V5a1.5 1.5 0 0 1 3 0v5-6a1.5 1.5 0 0 1 3 0v6-4a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v5a7 7 0 0 1-7 7h-2c-2.5 0-4-1.6-5.8-4l-2.4-3a1.7 1.7 0 0 1 2.5-2.2l2.7 2.2z',
  move:'M12 2v20M2 12h20m-13-7 3-3 3 3m-6 14 3 3 3-3m-10-10-3 3 3 3m14-6 3 3-3 3',
  copy:'M8 8h12v12H8z M16 8V4H4v12h4',
  trash:'M4 6h16M9 6V3h6v3m3 0-1 15H7L6 6m4 4v7m4-7v7',
  link:'m10 14 4-4m-5 6-2 2a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0m2 6a3.5 3.5 0 0 0 5 0l4-4a3.5 3.5 0 0 0-5-5l-2 2',
  terminal:'m5 7 5 5-5 5m8 0h6M3 4h18v16H3z',
  scene:'M4 5h16v14H4z m0 12 5-5 3 3 3-5 5 7M8 9h.01',
  sliders:'M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-5 2v4',
  x:'m6 6 12 12M6 18 18 6',
  dots:'M5 12h.01M12 12h.01M19 12h.01',
};
export function icon(name:string){
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]??paths.target}"/></svg>`;
}
const pill=(action:string,label:string,img:string,content='',extra='')=>
  `<button type="button" class="${content?'action':'icon-button'} ${extra}" data-action="${action}" title="${label}" aria-label="${label}">${icon(img)}${content?'<span>'+content+'</span>':''}</button>`;
export function shell(local:boolean){
  return `
  <header class="topbar">
    <a class="brand" href="${local?'/local-lab/':'/'}"><img src="${brandImage}" width="32" height="32" alt=""><span>NeonEngine <small>Laboratory</small></span></a>
    <div class="top-scenes">${pill('scenes','Open demonstration scenes','grid','Scenes')}</div>
    <nav aria-label="Workspace actions" class="header-actions">
      <span class="backend" id="backend"><i></i><span>Starting canvas</span></span>
      ${pill('import','Import configuration','upload','Import','quiet')}
      ${pill('code','Copy integration code','terminal')}
      ${pill('export','Export scene configuration','download','Export','strong')}
    </nav>
  </header>
  <div class="workspace" id="workspace">
    <aside class="library" aria-label="Material library and objects">
      <div class="section library-start">
        <h2>Material library</h2>
        <div class="mode-group" role="group" aria-label="Neon mode">
          <button data-action="liquid" type="button" aria-pressed="true">${icon('drop')}Liquid</button>
          <button data-action="solid" type="button" aria-pressed="false">${icon('bolt')}Solid</button>
        </div>
      </div>
      <div class="local-presets" id="presets"></div>
      <section class="scene-list">
        <div class="section row"><h2>Scene objects</h2>${pill('add','Add material','plus')}</div>
        <div id="objects"></div>
        <div class="layer-actions" aria-label="Object actions">
          ${pill('duplicate','Duplicate selection','copy')}
          ${pill('connect','Connect the selected liquid to another liquid','link')}
          ${pill('delete','Delete selection','trash')}
        </div>
      </section>
    </aside>
    <main class="stage-shell" aria-label="Neon scene">
      <div class="stage-header">
        <div class="scene-title"><span class="stage-tag">Viewport</span><strong id="stage-title">Chemical Blue</strong></div>
        <div class="stage-tools">
          ${pill('stir','Stir or illuminate material','hand')}
          ${pill('move','Move scene objects','move')}
          <span class="separator"></span>
          ${pill('theme','Toggle light / dark scene','sun')}
          ${pill('presentation','Hide the editor','eye')}
          ${pill('fullscreen','Toggle fullscreen','expand')}
        </div>
      </div>
      <div id="viewport" class="viewport">
        <div class="backdrop" id="backdrop"></div><div class="stage-grid" aria-hidden="true"></div>
        <span class="crosshair top-left" aria-hidden="true"></span><span class="crosshair top-right" aria-hidden="true"></span>
        <span class="crosshair bottom-left" aria-hidden="true"></span><span class="crosshair bottom-right" aria-hidden="true"></span>
        <canvas id="canvas" aria-label="Interactive neon material. Use arrow keys to stir and Space to pause." tabindex="0"></canvas>
        <div id="empty-view" hidden><span>Empty scene</span>${pill('add','Add a material','plus','Add material','strong')}</div>
        <div id="fallback-message" class="viewport-notice" hidden>Simplified Canvas 2D preview</div>
        <div class="viewport-caption" id="viewport-caption"><span>${icon('hand')} Drag to stir</span><span><kbd>Shift</kbd> Quench</span></div>
        <div class="viewport-key" id="viewport-key">Liquid simulation</div>
      </div>
      <div class="timeline" aria-label="Playback and performance">
        <div class="playback">
          ${pill('play','Pause simulation','pause','Pause','play-action')}
          ${pill('step','Step one frame','step')}
          ${pill('reset','Reset simulation','reset')}
          <span class="separator"></span>
          ${pill('undo','Undo edit','undo')}
          ${pill('redo','Redo edit','redo')}
        </div>
        <div class="performance"><span id="metrics">— FPS</span><span id="frame">— ms</span></div>
      </div>
    </main>
    <aside class="inspector" aria-label="Inspector">
      <header class="inspector-head"><div class="row"><h2>Inspector</h2>${icon('sliders')}</div><span id="inspector-name">Chemical Blue</span></header>
      <div class="tabs" id="tabs" role="group" aria-label="Settings category"></div>
      <div class="settings" id="settings"></div>
      <footer class="inspector-footer">
        ${pill('save-preset','Save selected material as a local preset','plus','Save preset')}
        ${pill('reset-settings','Reset inspector settings','reset')}
      </footer>
    </aside>
  </div>
  <button type="button" data-action="presentation" id="show-editor" class="action floating" hidden>${icon('eye')}<span>Show editor</span></button>
  <dialog id="dialog"><form method="dialog" class="row dialog-head"><h2 id="dialog-title">Dialog</h2><button class="icon-button" aria-label="Close">${icon('x')}</button></form><div id="dialog-body"></div></dialog>
  <output id="message" aria-live="polite"></output>
  <input id="import-file" type="file" accept=".json,application/json" hidden>
  <input id="background-file" type="file" accept="image/*" hidden>
  <input id="svg-file" type="file" accept=".svg,image/svg+xml" hidden>
  `;
}
export const escape=(value:unknown)=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]??char));
