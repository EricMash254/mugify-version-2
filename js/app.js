document.addEventListener('DOMContentLoaded', () => {
  // Detect if current page is inside /pages/ subfolder so relative paths always resolve
  const isSubPage = window.location.pathname.includes('/pages/');
  const assetPrefix = isSubPage ? '../' : '';
  const customizeHref = isSubPage ? 'customize.html' : 'pages/customize.html';

  // 1. Mobile Navigation Drawer Toggle
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const mobileNavDrawer = document.getElementById('mobile-nav-drawer');
  const mobileLinks = document.querySelectorAll('.mobile-nav-link');

  if (mobileMenuBtn && mobileNavDrawer) {
    mobileMenuBtn.addEventListener('click', () => {
      const isOpen = mobileNavDrawer.classList.toggle('is-open');
      mobileMenuBtn.classList.toggle('is-open', isOpen);
      mobileMenuBtn.setAttribute('aria-expanded', String(isOpen));
    });

    mobileLinks.forEach(link => {
      link.addEventListener('click', () => {
        mobileNavDrawer.classList.remove('is-open');
        mobileMenuBtn.classList.remove('is-open');
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Helper to build a single mug card HTML
  function createVesselCardHTML(mug) {
    return `
      <article class="vessel-card">
        <div class="vessel-media ${mug.visualClass}">
          <span class="vessel-badge">${mug.badge}</span>
          <img 
            src="${assetPrefix}${mug.image}" 
            alt="${mug.name}" 
            onload="this.nextElementSibling.style.display='none'"
            onerror="this.style.display='none'"
          />
          <div class="vessel-silhouette" aria-hidden="true">
            <div class="silhouette-cup"></div>
            <div class="silhouette-handle"></div>
          </div>
        </div>

        <div class="vessel-body">
          <div class="vessel-title-row">
            <h3>${mug.name}</h3>
            <span class="vessel-price">KES ${mug.price.toLocaleString()}</span>
          </div>
          <p class="vessel-specs">${mug.capacity} • ${mug.finish}</p>
          <p class="vessel-desc">${mug.description}</p>

          <div class="vessel-actions">
            <a href="${customizeHref}?vessel=${mug.id}&mode=upload" class="btn btn-secondary btn-sm">
              Upload Art
            </a>
            <a href="${customizeHref}?vessel=${mug.id}&mode=design" class="btn btn-primary btn-sm">
              Design For Me
            </a>
          </div>
        </div>
      </article>
    `;
  }

  // 2. Homepage Featured Vessels Grid (index.html)
  const homeVesselsGrid = document.getElementById('vessels-grid');
  if (homeVesselsGrid && typeof MUG_VESSELS !== 'undefined') {
    const homeFilterPills = document.querySelectorAll('.vessels-section .filter-pill');

    function renderHomeVessels(category = 'all') {
      const filtered = category === 'all'
        ? MUG_VESSELS
        : MUG_VESSELS.filter(m => m.category === category);
      homeVesselsGrid.innerHTML = filtered.map(createVesselCardHTML).join('');
    }

    renderHomeVessels('all');

    homeFilterPills.forEach(pill => {
      pill.addEventListener('click', () => {
        homeFilterPills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        renderHomeVessels(pill.dataset.filter);
      });
    });
  }

  // 3. Dedicated Catalog Page (pages/vessels.html) with Search, Filter & Sort
  const catalogGrid = document.getElementById('catalog-grid');
  if (catalogGrid && typeof MUG_VESSELS !== 'undefined') {
    const searchInput = document.getElementById('vessel-search');
    const sortSelect = document.getElementById('vessel-sort');
    const filterPills = document.querySelectorAll('.catalog-toolbar .filter-pill');
    const resultsCounter = document.getElementById('results-counter');
    const emptyState = document.getElementById('empty-search-state');
    const resetBtn = document.getElementById('reset-filters-btn');

    let activeCategory = 'all';
    let searchQuery = '';
    let sortBy = 'featured';

    function updateCatalog() {
      let list = [...MUG_VESSELS];

      // Filter by category
      if (activeCategory !== 'all') {
        list = list.filter(m => m.category === activeCategory);
      }

      // Filter by search query
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        list = list.filter(m =>
          m.name.toLowerCase().includes(q) ||
          m.description.toLowerCase().includes(q) ||
          m.finish.toLowerCase().includes(q)
        );
      }

      // Sort
      if (sortBy === 'price-asc') {
        list.sort((a, b) => a.price - b.price);
      } else if (sortBy === 'price-desc') {
        list.sort((a, b) => b.price - a.price);
      }

      // Update UI
      resultsCounter.textContent = `Showing ${list.length} of ${MUG_VESSELS.length} vessels`;

      if (list.length === 0) {
        catalogGrid.innerHTML = '';
        emptyState.hidden = false;
      } else {
        emptyState.hidden = true;
        catalogGrid.innerHTML = list.map(createVesselCardHTML).join('');
      }
    }

    filterPills.forEach(pill => {
      pill.addEventListener('click', () => {
        filterPills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        activeCategory = pill.dataset.filter;
        updateCatalog();
      });
    });

    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      updateCatalog();
    });

    sortSelect.addEventListener('change', (e) => {
      sortBy = e.target.value;
      updateCatalog();
    });

    resetBtn.addEventListener('click', () => {
      activeCategory = 'all';
      searchQuery = '';
      sortBy = 'featured';
      searchInput.value = '';
      sortSelect.value = 'featured';
      filterPills.forEach(p => p.classList.toggle('active', p.dataset.filter === 'all'));
      updateCatalog();
    });

    updateCatalog();
  }
});