document.addEventListener('DOMContentLoaded', () => {
  const STUDIO_WA = '254712345678'; // Replace with your business WhatsApp number
  const CART_KEY = 'mugify_cart';

  const emptyState = document.getElementById('cart-empty-state');
  const contentSection = document.getElementById('cart-page-content');
  const itemsContainer = document.getElementById('cart-page-items');
  const totalQtyEl = document.getElementById('cart-item-total-qty');
  const cartCountBadge = document.getElementById('cart-count');
  const clearCartBtn = document.getElementById('clear-cart-btn');

  const subtotalEl = document.getElementById('page-subtotal');
  const discountRow = document.getElementById('page-discount-row');
  const discountPctEl = document.getElementById('page-discount-pct');
  const discountAmtEl = document.getElementById('page-discount-amt');
  const deliveryFeeEl = document.getElementById('page-delivery-fee');
  const totalEl = document.getElementById('page-total');

  const deliveryRadios = document.querySelectorAll('input[name="delivery"]');
  const deliveryLabels = document.querySelectorAll('.delivery-option');
  const addressGroup = document.getElementById('delivery-address-group');
  const locationInput = document.getElementById('checkout-location');

  const checkoutForm = document.getElementById('checkout-form');
  const feedbackEl = document.getElementById('checkout-feedback');

  function getCart() {
    try {
      const stored = JSON.parse(localStorage.getItem(CART_KEY));
      return Array.isArray(stored) ? stored : [];
    } catch {
      return [];
    }
  }

  function saveCart(items) {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
    render();
  }

  function getDiscountRate(totalQty) {
    if (totalQty >= 100) return 0.22;
    if (totalQty >= 50) return 0.15;
    if (totalQty >= 20) return 0.10;
    return 0;
  }

  function getSelectedDelivery() {
    const checked = document.querySelector('input[name="delivery"]:checked');
    const fee = checked ? Number(checked.dataset.fee || 0) : 300;
    const type = checked ? checked.value : 'nairobi';
    return { type, fee };
  }

  function render() {
    const items = getCart();
    const totalQty = items.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);

    if (cartCountBadge) cartCountBadge.textContent = String(totalQty);
    if (totalQtyEl) totalQtyEl.textContent = String(totalQty);

    if (items.length === 0) {
      emptyState.hidden = false;
      contentSection.hidden = true;
      return;
    }

    emptyState.hidden = true;
    contentSection.hidden = false;

    itemsContainer.innerHTML = items.map((item, idx) => {
      const qty = Number(item.quantity) || 1;
      const unit = Number(item.unitPrice) || 0;
      const lineTotal = qty * unit;

      return `
        <article class="cart-page-item">
          <div class="cart-page-item-meta">
            <span class="proof-mock-tag">${item.modeLabel || 'Custom Mug'}</span>
            <h3>${item.name}</h3>
            <p class="cart-page-item-detail">${item.detail || 'Custom order'}</p>
          </div>
          <div class="cart-page-item-right">
            <div class="cart-page-item-price">KES ${lineTotal.toLocaleString()}</div>
            <div class="cart-item-controls">
              <div class="qty-mini" aria-label="Adjust quantity">
                <button type="button" data-action="dec" data-idx="${idx}" aria-label="Decrease quantity">−</button>
                <span>${qty}</span>
                <button type="button" data-action="inc" data-idx="${idx}" aria-label="Increase quantity">+</button>
              </div>
              <button type="button" class="link-btn" data-action="remove" data-idx="${idx}">Remove</button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    // Wire item buttons
    itemsContainer.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.idx);
        const action = btn.dataset.action;
        const current = getCart();
        if (!current[idx]) return;

        if (action === 'inc') {
          current[idx].quantity = (Number(current[idx].quantity) || 1) + 1;
        } else if (action === 'dec') {
          const next = (Number(current[idx].quantity) || 1) - 1;
          if (next <= 0) current.splice(idx, 1);
          else current[idx].quantity = next;
        } else if (action === 'remove') {
          current.splice(idx, 1);
        }

        saveCart(current);
      });
    });

    // Totals
    const subtotal = items.reduce((sum, i) => sum + ((Number(i.unitPrice) || 0) * (Number(i.quantity) || 1)), 0);
    const rate = getDiscountRate(totalQty);
    const discountAmt = Math.round(subtotal * rate);
    const { fee } = getSelectedDelivery();
    const grandTotal = subtotal - discountAmt + fee;

    subtotalEl.textContent = `KES ${subtotal.toLocaleString()}`;
    if (rate > 0) {
      discountRow.hidden = false;
      discountPctEl.textContent = `${Math.round(rate * 100)}%`;
      discountAmtEl.textContent = `− KES ${discountAmt.toLocaleString()}`;
    } else {
      discountRow.hidden = true;
    }

    deliveryFeeEl.textContent = fee === 0 ? 'Free' : `KES ${fee.toLocaleString()}`;
    totalEl.textContent = `KES ${grandTotal.toLocaleString()}`;
  }

  // Clear Cart
  if (clearCartBtn) {
    clearCartBtn.addEventListener('click', () => {
      saveCart([]);
    });
  }

  // Delivery method selection
  deliveryRadios.forEach(radio => {
    radio.addEventListener('change', () => {
      deliveryLabels.forEach(lbl => {
        lbl.classList.toggle('active', lbl.contains(radio) && radio.checked);
      });

      const isPickup = radio.value === 'pickup';
      addressGroup.hidden = isPickup;
      locationInput.required = !isPickup;
      render();
    });
  });

  // Submit Order → Pre-filled WhatsApp Message
  checkoutForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const items = getCart();
    if (items.length === 0) return;

    const name = document.getElementById('checkout-name').value.trim();
    const whatsapp = document.getElementById('checkout-whatsapp').value.trim();
    const location = locationInput.value.trim();
    const notes = document.getElementById('checkout-notes').value.trim();
    const { type, fee } = getSelectedDelivery();

    const totalQty = items.reduce((sum, i) => sum + (Number(i.quantity) || 1), 0);
    const subtotal = items.reduce((sum, i) => sum + ((Number(i.unitPrice) || 0) * (Number(i.quantity) || 1)), 0);
    const rate = getDiscountRate(totalQty);
    const discountAmt = Math.round(subtotal * rate);
    const grandTotal = subtotal - discountAmt + fee;

    const itemLines = items.map((i, idx) =>
      `${idx + 1}. ${i.name} × ${i.quantity} (KES ${(i.unitPrice * i.quantity).toLocaleString()}) — ${i.modeLabel}${i.detail ? ` | ${i.detail}` : ''}`
    ).join('\n');

    const deliveryLabel = type === 'pickup'
      ? 'Studio Pickup (Free)'
      : type === 'upcountry'
        ? `Upcountry Courier (KES ${fee}) — ${location}`
        : `Nairobi Rider (KES ${fee}) — ${location}`;

    const message = [
      `Hi Mugify! I'd like to confirm my order:`,
      ``,
      `Customer: ${name}`,
      `WhatsApp: ${whatsapp}`,
      `Delivery: ${deliveryLabel}`,
      ``,
      `Items:`,
      itemLines,
      ``,
      `Subtotal: KES ${subtotal.toLocaleString()}`,
      rate > 0 ? `Bulk Discount (${Math.round(rate * 100)}%): -KES ${discountAmt.toLocaleString()}` : null,
      `Delivery Fee: ${fee === 0 ? 'Free' : `KES ${fee.toLocaleString()}`}`,
      `Total: KES ${grandTotal.toLocaleString()}`,
      notes ? `\nNotes: ${notes}` : null
    ].filter(line => line !== null).join('\n');

    feedbackEl.textContent = 'Opening WhatsApp with your itemized order...';
    feedbackEl.hidden = false;

    window.open(`https://wa.me/${STUDIO_WA}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  });

  render();
});