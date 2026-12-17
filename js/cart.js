const MugifyCart = (() => {
  const STORAGE_KEY = 'mugify_cart_v2';

  function getItems() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  }

  function saveItems(items) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    render();
  }

  function addItem(item) {
    const items = getItems();
    items.push({ ...item, cartId: Date.now() + '-' + Math.random().toString(16).slice(2) });
    saveItems(items);
    openDrawer();
  }

  function removeItem(cartId) {
    const items = getItems().filter(i => i.cartId !== cartId);
    saveItems(items);
  }

  function openDrawer() {
    const drawer = document.getElementById('cart-drawer');
    const backdrop = document.getElementById('cart-backdrop');
    if (drawer && backdrop) {
      drawer.classList.add('is-open');
      drawer.setAttribute('aria-hidden', 'false');
      backdrop.hidden = false;
    }
  }

  function closeDrawer() {
    const drawer = document.getElementById('cart-drawer');
    const backdrop = document.getElementById('cart-backdrop');
    if (drawer && backdrop) {
      drawer.classList.remove('is-open');
      drawer.setAttribute('aria-hidden', 'true');
      backdrop.hidden = true;
    }
  }

  function render() {
    const items = getItems();
    const totalCount = items.reduce((sum, i) => sum + Number(i.quantity || 1), 0);
    const subtotal = items.reduce((sum, i) => sum + (Number(i.unitPrice) * Number(i.quantity || 1)), 0);

    document.querySelectorAll('#cart-count').forEach(el => {
      el.textContent = String(totalCount);
    });

    const itemsContainer = document.getElementById('cart-items');
    const subtotalEl = document.getElementById('cart-subtotal');

    if (subtotalEl) {
      subtotalEl.textContent = `KES ${subtotal.toLocaleString()}`;
    }

    if (itemsContainer) {
      if (items.length === 0) {
        itemsContainer.innerHTML = `<p style="color: var(--color-text-muted); font-size: 0.92rem;">Your cart is empty. Customize a mug to get started!</p>`;
      } else {
        itemsContainer.innerHTML = items.map(item => `
          <div class="cart-item-card">
            <div class="cart-item-top">
              <strong>${item.name} × ${item.quantity}</strong>
              <strong>KES ${(item.unitPrice * item.quantity).toLocaleString()}</strong>
            </div>
            <p class="cart-item-meta">${item.modeLabel} • ${item.detail}</p>
            <button type="button" class="link-btn" data-remove-id="${item.cartId}">Remove</button>
          </div>
        `).join('');

        itemsContainer.querySelectorAll('[data-remove-id]').forEach(btn => {
          btn.addEventListener('click', () => removeItem(btn.dataset.removeId));
        });
      }
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    render();
    document.getElementById('cart-open-btn')?.addEventListener('click', openDrawer);
    document.getElementById('cart-close-btn')?.addEventListener('click', closeDrawer);
    document.getElementById('cart-backdrop')?.addEventListener('click', closeDrawer);
  });

  return { addItem, removeItem, getItems, openDrawer, closeDrawer, render };
})();