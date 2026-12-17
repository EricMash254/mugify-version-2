document.addEventListener('DOMContentLoaded', () => {
  if (typeof MUG_VESSELS === 'undefined') return;

  const params = new URLSearchParams(window.location.search);
  const initialVesselId = params.get('vessel') || MUG_VESSELS[0].id;
  const initialMode = params.get('mode') === 'design' ? 'design' : 'upload';

  const vesselSelect = document.getElementById('vessel-select');
  const studioBadge = document.getElementById('studio-badge');
  const studioName = document.getElementById('studio-vessel-name');
  const studioSpecs = document.getElementById('studio-vessel-specs');
  const studioUnitPrice = document.getElementById('studio-unit-price');
  const studioTotalPrice = document.getElementById('studio-total-price');

  const tabs = document.querySelectorAll('.studio-tab');
  const uploadForm = document.getElementById('upload-form');
  const designForm = document.getElementById('design-form');
  const modePill = document.getElementById('preview-mode-pill');
  const proofBadge = document.getElementById('proof-stage-badge');

  const wrapCanvas = document.getElementById('wrap-canvas');
  const emptyHint = document.getElementById('wrap-empty-hint');
  const placementPills = document.querySelectorAll('.placement-pill');
  const dropzone = document.getElementById('art-dropzone');
  const fileInput = document.getElementById('art-file-input');
  const uploadedList = document.getElementById('uploaded-list');

  const qtyInput = document.getElementById('qty-input');
  const qtyMinus = document.getElementById('qty-minus');
  const qtyPlus = document.getElementById('qty-plus');
  const addToCartBtn = document.getElementById('add-to-cart-btn');

  const briefDropzone = document.getElementById('brief-dropzone');
  const briefFileInput = document.getElementById('brief-file-input');
  const briefUploadedList = document.getElementById('brief-uploaded-list');

  let briefFiles = [];

  let currentVessel = MUG_VESSELS.find(m => m.id === initialVesselId) || MUG_VESSELS[0];
  let currentMode = initialMode;
  let activeSlot = 'left';
  let placedArtworks = [];

  // Edge-to-edge slot layout matching 20cm x 8.5cm mug wrap
  const SLOT_LAYOUT = {
    left:   { left: '0%',  width: '50%',  label: 'Left Side' },
    center: { left: '25%', width: '50%',  label: 'Center' },
    right:  { left: '50%', width: '50%',  label: 'Right Side' },
    full:   { left: '0%',  width: '100%', label: 'Full Wrap' }
  };

  // Populate Vessel Dropdown
  vesselSelect.innerHTML = MUG_VESSELS.map(m =>
    `<option value="${m.id}" ${m.id === currentVessel.id ? 'selected' : ''}>${m.name} — KES ${m.price.toLocaleString()}</option>`
  ).join('');

  function updateVesselUI() {
    studioBadge.textContent = currentVessel.badge;
    studioName.textContent = currentVessel.name;
    studioSpecs.textContent = `${currentVessel.capacity} • ${currentVessel.finish}`;
    studioUnitPrice.textContent = `KES ${currentVessel.price.toLocaleString()}`;
    updateTotalPrice();
  }

  function updateTotalPrice() {
    const qty = Math.max(1, parseInt(qtyInput.value, 10) || 1);
    qtyInput.value = qty;
    studioTotalPrice.textContent = `KES ${(currentVessel.price * qty).toLocaleString()}`;
  }

  function setMode(mode) {
    currentMode = mode;
    tabs.forEach(tab => {
      const isActive = tab.dataset.mode === mode;
      tab.classList.toggle('active', isActive);
      tab.setAttribute('aria-selected', String(isActive));
    });

    if (mode === 'upload') {
      uploadForm.hidden = false;
      designForm.hidden = true;
      modePill.textContent = 'Path A: Flat Wrap Template';
      proofBadge.hidden = true;
      proofBadge.style.display = 'none';
    } else {
      uploadForm.hidden = true;
      designForm.hidden = false;
      modePill.textContent = 'Path B: Design For Me';
      proofBadge.hidden = false;
      proofBadge.style.display = 'flex';
    }
  }

  function setActivePill(slotKey) {
    activeSlot = slotKey;
    placementPills.forEach(p => {
      p.classList.toggle('active', p.dataset.slot === slotKey);
    });
  }

  function renderPlacedArt() {
    wrapCanvas.querySelectorAll('.wrap-art-item').forEach(el => el.remove());
    emptyHint.hidden = placedArtworks.length > 0;

    placedArtworks.forEach(item => {
      const el = document.createElement('div');
      el.className = 'wrap-art-item';
      el.style.left = item.left;
      el.style.width = item.width;
      el.dataset.id = item.id;

      el.innerHTML = `
        <img src="${item.src}" alt="${item.name}" />
        <button type="button" class="wrap-art-remove" aria-label="Remove ${item.name}">×</button>
        <span class="wrap-art-label">${item.label}</span>
      `;

      // Remove button
      el.querySelector('.wrap-art-remove').addEventListener('click', (e) => {
        e.stopPropagation();
        placedArtworks = placedArtworks.filter(a => a.id !== item.id);
        renderPlacedArt();
      });

      // Horizontal Drag-to-Reposition inside wrap canvas
      el.addEventListener('pointerdown', (e) => {
        if (e.target.classList.contains('wrap-art-remove')) return;
        const canvasRect = wrapCanvas.getBoundingClientRect();
        const elRect = el.getBoundingClientRect();
        const offsetX = e.clientX - elRect.left;

        function onMove(ev) {
          let newLeft = ev.clientX - canvasRect.left - offsetX;
          newLeft = Math.max(0, Math.min(canvasRect.width - elRect.width, newLeft));
          const pct = (newLeft / canvasRect.width) * 100;
          el.style.left = `${pct}%`;
          item.left = `${pct}%`;
        }

        function onUp() {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
        }

        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      });

      wrapCanvas.appendChild(el);
    });

    // Update compact chip list in the right panel
    uploadedList.innerHTML = placedArtworks.map(item => `
      <div class="uploaded-chip">
        <span><strong>${item.label}:</strong> ${item.name}</span>
        <button type="button" class="link-btn" data-remove-chip="${item.id}">Remove</button>
      </div>
    `).join('');

    uploadedList.querySelectorAll('[data-remove-chip]').forEach(btn => {
      btn.addEventListener('click', () => {
        placedArtworks = placedArtworks.filter(a => a.id !== btn.dataset.removeChip);
        renderPlacedArt();
      });
    });
  }

  function handleFile(file) {
    if (!file) return;
    const reader = new FileReader();

    reader.onload = (e) => {
      const src = file.type.startsWith('image/') ? e.target.result : '';
      if (!src) {
        const layout = SLOT_LAYOUT[activeSlot];
        placedArtworks = placedArtworks.filter(a => a.slot !== activeSlot);
        placedArtworks.push({
          id: Date.now() + '-' + Math.random().toString(16).slice(2),
          slot: activeSlot,
          label: layout.label,
          left: layout.left,
          width: layout.width,
          name: file.name,
          src: ''
        });
        renderPlacedArt();
        return;
      }

      const img = new Image();
      img.onload = () => {
        const aspect = img.naturalWidth / img.naturalHeight;
        // Auto-snap wide full-wrap designs (like 20 x 8.5 cm) to Full Wrap edge-to-edge
        const slotKey = aspect >= 1.6 ? 'full' : activeSlot;
        const layout = SLOT_LAYOUT[slotKey];

        if (slotKey === 'full') {
          placedArtworks = [];
          setActivePill('full');
        } else {
          placedArtworks = placedArtworks.filter(a => a.slot !== slotKey && a.slot !== 'full');
        }

        placedArtworks.push({
          id: Date.now() + '-' + Math.random().toString(16).slice(2),
          slot: slotKey,
          label: layout.label,
          left: layout.left,
          width: layout.width,
          name: file.name,
          src
        });
        renderPlacedArt();
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  }

  function renderBriefFiles() {
    if (!briefUploadedList) return;
    briefUploadedList.innerHTML = briefFiles.map(file => `
      <div class="uploaded-chip">
        <span><strong>Ref:</strong> ${file.name}</span>
        <button type="button" class="link-btn" data-remove-brief="${file.id}">Remove</button>
      </div>
    `).join('');

    briefUploadedList.querySelectorAll('[data-remove-brief]').forEach(btn => {
      btn.addEventListener('click', () => {
        briefFiles = briefFiles.filter(f => f.id !== btn.dataset.removeBrief);
        renderBriefFiles();
      });
    });
  }

  function handleBriefFiles(fileList) {
    Array.from(fileList || []).forEach(file => {
      briefFiles.push({
        id: Date.now() + '-' + Math.random().toString(16).slice(2),
        name: file.name,
        size: file.size
      });
    });
    renderBriefFiles();
  }

  if (briefDropzone && briefFileInput) {
    briefDropzone.addEventListener('click', () => briefFileInput.click());
    briefFileInput.addEventListener('change', () => {
      handleBriefFiles(briefFileInput.files);
      briefFileInput.value = '';
    });
    briefDropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      briefDropzone.classList.add('dragover');
    });
    briefDropzone.addEventListener('dragleave', () => briefDropzone.classList.remove('dragover'));
    briefDropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      briefDropzone.classList.remove('dragover');
      handleBriefFiles(e.dataTransfer.files);
    });
  }

  // Events
  vesselSelect.addEventListener('change', () => {
    currentVessel = MUG_VESSELS.find(m => m.id === vesselSelect.value) || MUG_VESSELS[0];
    updateVesselUI();
  });

  tabs.forEach(tab => tab.addEventListener('click', () => setMode(tab.dataset.mode)));

  placementPills.forEach(pill => {
    pill.addEventListener('click', () => setActivePill(pill.dataset.slot));
  });

  dropzone.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    handleFile(fileInput.files[0]);
    fileInput.value = '';
  });
  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('dragover');
  });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    handleFile(e.dataTransfer.files[0]);
  });

  qtyMinus.addEventListener('click', () => {
    qtyInput.value = Math.max(1, (parseInt(qtyInput.value, 10) || 1) - 1);
    updateTotalPrice();
  });
  qtyPlus.addEventListener('click', () => {
    qtyInput.value = Math.min(500, (parseInt(qtyInput.value, 10) || 1) + 1);
    updateTotalPrice();
  });
  qtyInput.addEventListener('input', updateTotalPrice);

  addToCartBtn.addEventListener('click', () => {
    const qty = Math.max(1, parseInt(qtyInput.value, 10) || 1);
    let detail = '';

    if (currentMode === 'upload') {
      const canvaLink = document.getElementById('canva-link-input').value.trim();
      detail = placedArtworks.length > 0
        ? placedArtworks.map(a => `${a.label}: ${a.name}`).join(' | ')
        : (canvaLink ? 'Canva/Drive Link Attached' : 'Artwork pending');
    } else {
      const leftIdea = document.getElementById('brief-left').value.trim();
      const rightIdea = document.getElementById('brief-right').value.trim();
      const occasion = document.getElementById('brief-occasion').value;
      const whatsapp = document.getElementById('brief-whatsapp').value.trim();
      const refs = briefFiles.length > 0
        ? ` • Files: ${briefFiles.map(f => f.name).join(', ')}`
        : '';

      detail = `${occasion}`
        + (leftIdea ? ` • L: ${leftIdea}` : '')
        + (rightIdea ? ` • R: ${rightIdea}` : '')
        + (whatsapp ? ` • WA: ${whatsapp}` : '')
        + refs;
    }

    MugifyCart.addItem({
      id: currentVessel.id,
      name: currentVessel.name,
      unitPrice: currentVessel.price,
      quantity: qty,
      modeLabel: currentMode === 'upload' ? 'Flat Wrap Upload' : '24h Designer Proof',
      detail
    });
  });

  updateVesselUI();
  setMode(initialMode);
});