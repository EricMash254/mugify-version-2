document.addEventListener('DOMContentLoaded', () => {
  const STUDIO_WA = '254712345678'; // Replace with your business WhatsApp number

  const vesselSelect = document.getElementById('bulk-vessel');
  const qtyInput = document.getElementById('bulk-qty');
  const printStyleSelect = document.getElementById('bulk-print-style');
  const form = document.getElementById('bulk-quote-form');
  const feedbackEl = document.getElementById('bulk-feedback');

  const dropzone = document.getElementById('bulk-dropzone');
  const fileInput = document.getElementById('bulk-file-input');
  const uploadedList = document.getElementById('bulk-uploaded-list');

  const summaryName = document.getElementById('summary-vessel-name');
  const summaryBase = document.getElementById('summary-base-price');
  const summaryQty = document.getElementById('summary-qty');
  const summaryDiscount = document.getElementById('summary-discount');
  const summaryUnitFinal = document.getElementById('summary-unit-final');
  const summaryTotal = document.getElementById('summary-total');

  const vessels = typeof MUG_VESSELS !== 'undefined' && MUG_VESSELS.length
    ? MUG_VESSELS
    : [{ id: 'classic-white', name: '11oz Classic White Ceramic', price: 500 }];

  let attachedFiles = [];

  // Populate Vessel Dropdown
  vesselSelect.innerHTML = vessels
    .map(m => `<option value="${m.id}">${m.name} — KES ${m.price.toLocaleString()}</option>`)
    .join('');

  function getDiscountRate(qty) {
    if (qty >= 100) return 0.22;
    if (qty >= 50) return 0.15;
    if (qty >= 20) return 0.10;
    return 0;
  }

  function updateSummary() {
    const vessel = vessels.find(m => m.id === vesselSelect.value) || vessels[0];
    const qty = Math.max(10, parseInt(qtyInput.value, 10) || 10);
    const rate = getDiscountRate(qty);
    const unitFinal = Math.round(vessel.price * (1 - rate));
    const total = unitFinal * qty;

    summaryName.textContent = vessel.name;
    summaryBase.textContent = `KES ${vessel.price.toLocaleString()}`;
    summaryQty.textContent = `${qty} mugs`;
    summaryDiscount.textContent = rate > 0 ? `${Math.round(rate * 100)}% off` : 'Standard rate (20+ for discount)';
    summaryUnitFinal.textContent = `KES ${unitFinal.toLocaleString()}`;
    summaryTotal.textContent = `KES ${total.toLocaleString()}`;

    return { vessel, qty, rate, unitFinal, total };
  }

  function renderFiles() {
    uploadedList.innerHTML = attachedFiles.map(file => `
      <div class="uploaded-chip">
        <span><strong>Logo:</strong> ${file.name}</span>
        <button type="button" class="link-btn" data-remove-file="${file.id}">Remove</button>
      </div>
    `).join('');

    uploadedList.querySelectorAll('[data-remove-file]').forEach(btn => {
      btn.addEventListener('click', () => {
        attachedFiles = attachedFiles.filter(f => f.id !== btn.dataset.removeFile);
        renderFiles();
      });
    });
  }

  function handleFiles(fileList) {
    Array.from(fileList || []).forEach(file => {
      attachedFiles.push({
        id: Date.now() + '-' + Math.random().toString(16).slice(2),
        name: file.name
      });
    });
    renderFiles();
  }

  // Dropzone Events
  if (dropzone && fileInput) {
    dropzone.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => {
      handleFiles(fileInput.files);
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
      handleFiles(e.dataTransfer.files);
    });
  }

  // Live Updates
  vesselSelect.addEventListener('change', updateSummary);
  qtyInput.addEventListener('input', updateSummary);

  // Submit Quote → Open Pre-filled WhatsApp Message
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const { vessel, qty, rate, unitFinal, total } = updateSummary();
    const company = document.getElementById('bulk-company').value.trim();
    const contact = document.getElementById('bulk-contact').value.trim();
    const whatsapp = document.getElementById('bulk-whatsapp').value.trim();
    const deadline = document.getElementById('bulk-deadline').value;
    const printStyle = printStyleSelect.value;
    const notes = document.getElementById('bulk-notes').value.trim();
    const fileNames = attachedFiles.length
      ? attachedFiles.map(f => f.name).join(', ')
      : 'Will send on WhatsApp';

    const message = [
      `Hi Mugify! I'd like a Bulk & Corporate quote:`,
      `• Company/Event: ${company}`,
      `• Contact: ${contact} (${whatsapp})`,
      `• Vessel: ${vessel.name}`,
      `• Quantity: ${qty} mugs`,
      `• Print Coverage: ${printStyle}`,
      `• Discount Applied: ${Math.round(rate * 100)}% (KES ${unitFinal.toLocaleString()}/mug)`,
      `• Estimated Total: KES ${total.toLocaleString()}`,
      deadline ? `• Target Date: ${deadline}` : null,
      `• Files: ${fileNames}`,
      notes ? `• Notes: ${notes}` : null
    ].filter(Boolean).join('\n');

    feedbackEl.textContent = 'Opening WhatsApp with your bulk quote summary...';
    feedbackEl.hidden = false;

    window.open(`https://wa.me/${STUDIO_WA}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  });

  updateSummary();
});