const MODELS = {
  chair: {
    url: 'https://sketchfab.com/models/87a8de3461bf44848f3629fa8a8dcd68/embed?autostart=1&preload=1&ui_infos=0&ui_controls=0&ui_stop=0&ui_watermark=0&transparent=1&autospin=0.18',
    creator: 'Tytan', name: 'Office Chair', license: 'CC BY',
    page: 'https://sketchfab.com/3d-models/office-chair-87a8de3461bf44848f3629fa8a8dcd68'
  },
  track: {
    url: 'https://sketchfab.com/models/b40628339fde4b2fbe41711edc7c7a93/embed?autostart=1&preload=1&ui_infos=0&ui_controls=0&ui_stop=0&ui_watermark=0&transparent=1&autospin=0.12',
    creator: 'Quarks Studios', name: 'Low poly race track', license: 'CC BY',
    page: 'https://sketchfab.com/3d-models/low-poly-race-track-b40628339fde4b2fbe41711edc7c7a93'
  }
};

function initOfficeRushExperience() {
  const intro = document.querySelector('#intro');
  const topbar = document.querySelector('.topbar');
  const game = document.querySelector('#game');
  if (!intro || !topbar || !game) return;

  const preview = document.createElement('aside');
  preview.className = 'garage-preview';
  preview.innerHTML = '<div class="garage-head"><div><span class="garage-kicker">ASSET GARAGE / SKETCHFAB</span><strong id="garageName">OFFICE CHAIR</strong></div><span class="garage-index">3D / 01</span></div><div class="garage-view"><iframe id="sketchfabFrame" title="Sketchfab 3D asset preview" allow="autoplay; fullscreen; xr-spatial-tracking" allowfullscreen></iframe><div class="garage-loading">LOADING 3D MODEL</div></div><div class="garage-foot"><div class="garage-tabs"><button class="garage-tab active" data-model="chair">CHAIR</button><button class="garage-tab" data-model="track">TRACK</button></div><a id="garageCredit" href="' + MODELS.chair.page + '" target="_blank" rel="noreferrer">MODEL BY TYTAN · CC BY ↗</a></div>';
  intro.appendChild(preview);

  const garageToggle = document.createElement('button');
  garageToggle.className = 'garage-toggle';
  garageToggle.type = 'button';
  garageToggle.textContent = '3D ASSETS';
  topbar.appendChild(garageToggle);
  const closeGarage = document.createElement('button');
  closeGarage.className = 'garage-close';
  closeGarage.type = 'button';
  closeGarage.textContent = '×';
  closeGarage.setAttribute('aria-label', 'Close 3D asset preview');
  preview.querySelector('.garage-head').appendChild(closeGarage);
  garageToggle.addEventListener('click', () => preview.classList.toggle('mobile-open'));
  closeGarage.addEventListener('click', () => preview.classList.remove('mobile-open'));

  const frame = preview.querySelector('#sketchfabFrame');
  const name = preview.querySelector('#garageName');
  const credit = preview.querySelector('#garageCredit');
  let activeModel = 'chair';
  frame.src = MODELS.chair.url;
  frame.addEventListener('load', () => preview.classList.add('loaded'));
  preview.querySelectorAll('[data-model]').forEach((button) => {
    button.addEventListener('click', () => {
      const key = button.dataset.model;
      if (!MODELS[key] || key === activeModel) return;
      activeModel = key;
      preview.classList.remove('loaded');
      preview.querySelectorAll('[data-model]').forEach((tab) => tab.classList.toggle('active', tab === button));
      frame.src = MODELS[key].url;
      name.textContent = MODELS[key].name.toUpperCase();
      credit.href = MODELS[key].page;
      credit.textContent = 'MODEL BY ' + MODELS[key].creator.toUpperCase() + ' · ' + MODELS[key].license + ' ↗';
    });
  });

  const soundButton = document.createElement('button');
  soundButton.className = 'sound-toggle';
  soundButton.type = 'button';
  soundButton.innerHTML = '<span class="sound-dot"></span><span>SOUND ON</span>';
  soundButton.setAttribute('aria-label', 'Toggle game sound');
  topbar.appendChild(soundButton);

  let audioContext, master, engine, engineFilter, engineGain, windSource, windFilter, windGain;
  let muted = false, audioReady = false;

  function setupAudio() {
    if (audioReady) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    audioContext = new AudioCtx();
    master = audioContext.createGain();
    master.gain.value = muted ? 0 : 0.72;
    master.connect(audioContext.destination);
    engine = audioContext.createOscillator();
    engine.type = 'sawtooth';
    engine.frequency.value = 42;
    engineFilter = audioContext.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 180;
    engineGain = audioContext.createGain();
    engineGain.gain.value = 0.0001;
    engine.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(master);
    engine.start();

    const buffer = audioContext.createBuffer(1, audioContext.sampleRate * 2, audioContext.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.35;
    windSource = audioContext.createBufferSource();
    windSource.buffer = buffer;
    windSource.loop = true;
    windFilter = audioContext.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 350;
    windGain = audioContext.createGain();
    windGain.gain.value = 0;
    windSource.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    windSource.start();
    audioReady = true;
  }

  function updateAudio() {
    if (!audioReady || !audioContext) return;
    const speed = Number(document.querySelector('#speed')?.textContent || 0);
    const active = !document.querySelector('#hud')?.classList.contains('hidden');
    const t = audioContext.currentTime;
    const factor = Math.min(speed / 125, 1);
    engine.frequency.setTargetAtTime(38 + factor * 94, t, 0.08);
    engineFilter.frequency.setTargetAtTime(170 + factor * 780, t, 0.12);
    engineGain.gain.setTargetAtTime(active ? 0.025 + factor * 0.045 : 0.0001, t, 0.16);
    windFilter.frequency.setTargetAtTime(280 + factor * 1800, t, 0.2);
    windGain.gain.setTargetAtTime(active ? factor * 0.12 : 0, t, 0.18);
  }

  function toggleSound() {
    muted = !muted;
    soundButton.classList.toggle('muted', muted);
    soundButton.querySelector('span:last-child').textContent = muted ? 'SOUND OFF' : 'SOUND ON';
    if (audioContext && master) master.gain.setTargetAtTime(muted ? 0 : 0.72, audioContext.currentTime, 0.06);
  }
  soundButton.addEventListener('click', toggleSound);
  window.addEventListener('keydown', (event) => {
    if (event.code === 'KeyM' && !event.repeat) toggleSound();
  });

  ['#startBtn', '#againBtn'].forEach((selector) => {
    document.querySelector(selector)?.addEventListener('click', () => {
      setupAudio();
      audioContext?.resume();
      updateAudio();
    });
  });

  const speedNode = document.querySelector('#speed');
  if (speedNode) {
    new MutationObserver(() => {
      const speed = Number(speedNode.textContent || 0);
      game.classList.toggle('high-speed', speed > 82);
      game.style.setProperty('--speed-intensity', String(Math.min(speed / 150, 1)));
      updateAudio();
    }).observe(speedNode, { childList: true, characterData: true, subtree: true });
  }

  const toast = document.querySelector('#toast');
  if (toast) {
    new MutationObserver(() => {
      if (toast.textContent.includes('OOF')) {
        game.classList.remove('impact');
        void game.offsetWidth;
        game.classList.add('impact');
        setTimeout(() => game.classList.remove('impact'), 420);
      }
    }).observe(toast, { childList: true, characterData: true, subtree: true });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && audioContext) audioContext.suspend();
    else if (!document.hidden && audioContext && !muted) audioContext.resume();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initOfficeRushExperience, { once: true });
} else {
  requestAnimationFrame(initOfficeRushExperience);
}
