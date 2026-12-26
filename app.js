/* STRIDE E-Commerce App Logic
 * Key requirement: 50% discount pop-up appears on app open, and the 50% discount
 * is applied ONLY on the Cart Total Billing stage when the cart is non-empty and the offer is active.
 */

(function () {
  const PROMO_CODE = 'DROP50';
  const DISCOUNT_RATE = 0.5;
  const STORAGE_KEY = 'stride_store_v1';

  const shoes = window.SHOES || [];

  const loadState = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return {
        cart: Array.isArray(raw.cart) ? raw.cart : [],
        wishlist: Array.isArray(raw.wishlist) ? raw.wishlist : [],
        promoClaimed: Boolean(raw.promoClaimed)
      };
    } catch {
      return { cart: [], wishlist: [], promoClaimed: false };
    }
  };

  const persisted = loadState();

  const state = {
    cart: persisted.cart, // [{ id, size, qty }]
    wishlist: persisted.wishlist, // [id]
    promoClaimed: persisted.promoClaimed,
    brandFilter: 'All',
    categoryFilter: 'All',
    navMode: 'all', // 'all' | 'wishlist'
    search: '',
    sort: 'featured',
    selectedShoeId: null,
    selectedSize: 8,
    drawerStage: 'cart' // 'cart' | 'billing' | 'confirm'
  };

  const saveState = () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        cart: state.cart,
        wishlist: state.wishlist,
        promoClaimed: state.promoClaimed
      })
    );
  };

  const formatINR = (amount) =>
    '₹' + Math.round(amount).toLocaleString('en-IN');

  const getShoe = (id) => shoes.find((s) => s.id === id);

  const getCartSubtotal = () =>
    state.cart.reduce((sum, entry) => {
      const shoe = getShoe(entry.id);
      return sum + (shoe ? shoe.price * entry.qty : 0);
    }, 0);

  const getCartCount = () =>
    state.cart.reduce((sum, entry) => sum + entry.qty, 0);

  // Elements
  const el = {
    productGrid: document.getElementById('productGrid'),
    emptyState: document.getElementById('emptyState'),
    emptyTitle: document.getElementById('emptyTitle'),
    emptyDesc: document.getElementById('emptyDesc'),
    catalogTitle: document.getElementById('catalogTitle'),
    catalogCount: document.getElementById('catalogCount'),
    searchInput: document.getElementById('searchInput'),
    sortSelect: document.getElementById('sortSelect'),
    sidebarWishlistCount: document.getElementById('sidebarWishlistCount'),
    topWishlistCount: document.getElementById('topWishlistCount'),
    cartBadge: document.getElementById('cartBadge'),
    barCartCount: document.getElementById('barCartCount'),
    barThumb: document.getElementById('barThumb'),
    barTitle: document.getElementById('barTitle'),
    barSub: document.getElementById('barSub'),
    barStatusText: document.getElementById('barStatusText'),
    barProgress: document.getElementById('barProgress'),
    topOfferLabel: document.getElementById('topOfferLabel'),
    promoModal: document.getElementById('promoModal'),
    productModal: document.getElementById('productModal'),
    cartDrawer: document.getElementById('cartDrawer'),
    cartBackdrop: document.getElementById('cartBackdrop'),
    drawerTitle: document.getElementById('drawerTitle'),
    drawerSubtitle: document.getElementById('drawerSubtitle'),
    cartStage: document.getElementById('cartStage'),
    cartFooter: document.getElementById('cartFooter'),
    billingStage: document.getElementById('billingStage'),
    confirmStage: document.getElementById('confirmStage'),
    cartItemsList: document.getElementById('cartItemsList'),
    emptyCart: document.getElementById('emptyCart'),
    cartSubtotalVal: document.getElementById('cartSubtotalVal'),
    cartDiscountNote: document.getElementById('cartDiscountNote'),
    proceedBillingBtn: document.getElementById('proceedBillingBtn'),
    billingItemCount: document.getElementById('billingItemCount'),
    billingSubtotal: document.getElementById('billingSubtotal'),
    applyDiscountCheckbox: document.getElementById('applyDiscountCheckbox'),
    promoToggleHint: document.getElementById('promoToggleHint'),
    billingDiscountRow: document.getElementById('billingDiscountRow'),
    billingDiscountVal: document.getElementById('billingDiscountVal'),
    billingFinalTotal: document.getElementById('billingFinalTotal'),
    savingsBanner: document.getElementById('savingsBanner'),
    checkoutForm: document.getElementById('checkoutForm'),
    confirmOrderId: document.getElementById('confirmOrderId'),
    confirmSummary: document.getElementById('confirmSummary'),
    confirmSubtotal: document.getElementById('confirmSubtotal'),
    confirmDiscountLine: document.getElementById('confirmDiscountLine'),
    confirmDiscount: document.getElementById('confirmDiscount'),
    confirmTotal: document.getElementById('confirmTotal'),
    toast: document.getElementById('toast'),
    sidebar: document.getElementById('sidebar'),
    mobileBackdrop: document.getElementById('mobileBackdrop')
  };

  let toastTimer = null;
  const showToast = (msg) => {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('show'), 2600);
  };

  // Spotlight Bar (Spotify-style bottom bar)
  const updateSpotlight = (shoe) => {
    if (!shoe) return;
    el.barThumb.src = shoe.image;
    el.barTitle.textContent = shoe.name;
    el.barSub.textContent = `${shoe.brand} · ${shoe.category} · ${formatINR(shoe.price)}`;
  };

  const updateBadgesAndBar = () => {
    const wishCount = state.wishlist.length;
    const cartCount = getCartCount();
    const subtotal = getCartSubtotal();

    el.sidebarWishlistCount.textContent = wishCount;
    el.topWishlistCount.textContent = wishCount;
    el.cartBadge.textContent = cartCount;
    el.barCartCount.textContent = cartCount;

    if (state.promoClaimed) {
      el.topOfferLabel.textContent = `50% Claimed · ${PROMO_CODE}`;
    } else {
      el.topOfferLabel.textContent = `50% OFF · ${PROMO_CODE}`;
    }

    if (cartCount === 0) {
      el.barStatusText.textContent = 'Add shoes to unlock 50% OFF at Total Billing';
      el.barProgress.style.width = '10%';
    } else if (!state.promoClaimed) {
      el.barStatusText.textContent = `${cartCount} item${cartCount > 1 ? 's' : ''} · Subtotal ${formatINR(subtotal)} · Ready for Billing`;
      el.barProgress.style.width = '60%';
    } else {
      el.barStatusText.textContent = `${cartCount} item${cartCount > 1 ? 's' : ''} · ${formatINR(subtotal)} subtotal · 50% ready at Total Billing`;
      el.barProgress.style.width = '100%';
    }
  };

  // Filtering & Rendering Catalog
  const getFilteredShoes = () => {
    const q = state.search.trim().toLowerCase();
    let list = shoes.filter((s) => {
      if (state.navMode === 'wishlist' && !state.wishlist.includes(s.id)) return false;
      if (state.brandFilter !== 'All' && s.brand !== state.brandFilter) return false;
      if (state.categoryFilter !== 'All' && s.category !== state.categoryFilter) return false;
      if (q) {
        const hay = `${s.name} ${s.brand} ${s.category} ${s.colorway}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (state.sort === 'newest') {
      list = [...list].sort((a, b) => b.releaseOrder - a.releaseOrder || b.rating - a.rating);
    } else if (state.sort === 'price-asc') {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (state.sort === 'price-desc') {
      list = [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  };

  const syncFilterActiveUI = () => {
    document.querySelectorAll('[data-brand]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.brand === state.brandFilter);
    });
    document.querySelectorAll('[data-category]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.category === state.categoryFilter);
    });
    document.querySelectorAll('[data-tile-brand]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tileBrand === state.brandFilter);
    });
    document.querySelectorAll('[data-brand-filter]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.brandFilter === state.brandFilter);
    });
    document.querySelectorAll('[data-nav]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.nav === state.navMode);
    });
  };

  const renderCatalog = () => {
    syncFilterActiveUI();
    const list = getFilteredShoes();

    if (state.navMode === 'wishlist') {
      el.catalogTitle.textContent = 'Saved Kicks';
    } else if (state.brandFilter !== 'All') {
      el.catalogTitle.textContent = `${state.brandFilter} Collection`;
    } else {
      el.catalogTitle.textContent = 'Latest Collections';
    }

    el.catalogCount.textContent = `Showing ${list.length} shoe${list.length === 1 ? '' : 's'} · 50% discount applies after Cart Total Billing`;

    if (list.length === 0) {
      el.productGrid.innerHTML = '';
      el.emptyState.classList.remove('hidden');
      if (state.navMode === 'wishlist' && state.wishlist.length === 0) {
        el.emptyTitle.textContent = 'No saved kicks yet';
        el.emptyDesc.textContent = 'Tap the heart icon on any Nike, Puma, or Adidas pair to save it here.';
      } else {
        el.emptyTitle.textContent = 'No kicks match your search';
        el.emptyDesc.textContent = 'Try clearing your filters or searching another brand.';
      }
      return;
    }

    el.emptyState.classList.add('hidden');
    el.productGrid.innerHTML = list
      .map((shoe) => {
        const liked = state.wishlist.includes(shoe.id);
        return `
          <article class="shoe-card" data-shoe-id="${shoe.id}">
            <div class="shoe-img-wrap">
              <img src="${shoe.image}" alt="${shoe.name}" loading="lazy" />
              <span class="card-badge">${shoe.badge}</span>
              <button class="card-heart ${liked ? 'liked' : ''}" data-heart="${shoe.id}" type="button" aria-label="Save ${shoe.name}">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
              </button>
              <button class="quick-add-fab" data-quick-add="${shoe.id}" type="button" aria-label="Quick add ${shoe.name} to cart">+</button>
            </div>
            <div class="card-body">
              <div class="card-meta">
                <span>${shoe.brand} · ${shoe.category}</span>
                <span class="card-rating">★ ${shoe.rating}</span>
              </div>
              <h3 class="card-title">${shoe.name}</h3>
              <p class="card-colorway">${shoe.colorway}</p>
              <div class="card-footer">
                <strong class="card-price">${formatINR(shoe.price)}</strong>
                <span class="billing-tag">50% AT BILLING</span>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  };

  // Wishlist
  const toggleWishlist = (id) => {
    const idx = state.wishlist.indexOf(id);
    const shoe = getShoe(id);
    if (idx === -1) {
      state.wishlist.push(id);
      showToast(`Saved ${shoe ? shoe.name : 'shoe'} to Wishlist`);
    } else {
      state.wishlist.splice(idx, 1);
      showToast(`Removed ${shoe ? shoe.name : 'shoe'} from Wishlist`);
    }
    saveState();
    updateBadgesAndBar();
    renderCatalog();
    if (state.selectedShoeId === id) {
      document.getElementById('modalWishlistBtn').classList.toggle('liked', state.wishlist.includes(id));
    }
  };

  // Cart Operations
  const addToCart = (id, size = 8, qty = 1) => {
    const shoe = getShoe(id);
    if (!shoe) return;
    const existing = state.cart.find((item) => item.id === id && item.size === size);
    if (existing) {
      existing.qty += qty;
    } else {
      state.cart.push({ id, size, qty });
    }
    saveState();
    updateSpotlight(shoe);
    updateBadgesAndBar();
    renderCart();
    showToast(`Added ${shoe.name} (UK ${size}) to cart`);
  };

  const updateCartQty = (id, size, delta) => {
    const idx = state.cart.findIndex((item) => item.id === id && item.size === size);
    if (idx === -1) return;
    state.cart[idx].qty += delta;
    if (state.cart[idx].qty <= 0) {
      state.cart.splice(idx, 1);
    }
    saveState();
    updateBadgesAndBar();
    renderCart();
    if (state.drawerStage === 'billing') renderBilling();
  };

  const removeCartItem = (id, size) => {
    state.cart = state.cart.filter((item) => !(item.id === id && item.size === size));
    saveState();
    updateBadgesAndBar();
    renderCart();
    if (state.drawerStage === 'billing') {
      if (state.cart.length === 0) setDrawerStage('cart');
      else renderBilling();
    }
  };

  // Drawer Stages: 'cart' -> 'billing' -> 'confirm'
  const setDrawerStage = (stage) => {
    state.drawerStage = stage;
    el.cartStage.classList.toggle('hidden', stage !== 'cart');
    el.cartFooter.classList.toggle('hidden', stage !== 'cart');
    el.billingStage.classList.toggle('hidden', stage !== 'billing');
    el.confirmStage.classList.toggle('hidden', stage !== 'confirm');

    if (stage === 'cart') {
      el.drawerTitle.textContent = 'Your Cart';
      renderCart();
    } else if (stage === 'billing') {
      el.drawerTitle.textContent = 'Total Billing';
      renderBilling();
    } else {
      el.drawerTitle.textContent = 'Order Complete';
      el.drawerSubtitle.textContent = 'Thank you for shopping STRIDE';
    }
  };

  const renderCart = () => {
    const count = getCartCount();
    const subtotal = getCartSubtotal();
    el.drawerSubtitle.textContent = `${count} item${count === 1 ? '' : 's'}`;
    el.cartSubtotalVal.textContent = formatINR(subtotal);
    el.proceedBillingBtn.disabled = count === 0;

    if (count === 0) {
      el.cartItemsList.innerHTML = '';
      el.emptyCart.classList.remove('hidden');
      el.cartDiscountNote.innerHTML =
        '<span class="note-dot"></span><span>Add shoes first — <strong>no discount</strong> applies on an empty cart.</span>';
      return;
    }

    el.emptyCart.classList.add('hidden');
    el.cartDiscountNote.innerHTML = state.promoClaimed
      ? `<span class="note-dot"></span><span><strong>DROP50 claimed!</strong> Proceed to Total Billing to deduct <strong>50% OFF</strong> from ${formatINR(subtotal)}.</span>`
      : '<span class="note-dot"></span><span>Discount is <strong>not deducted yet</strong> — proceed to Total Billing to apply <strong>50% OFF</strong>.</span>';

    el.cartItemsList.innerHTML = state.cart
      .map((entry) => {
        const shoe = getShoe(entry.id);
        if (!shoe) return '';
        return `
          <div class="cart-item">
            <img src="${shoe.image}" alt="${shoe.name}" />
            <div class="cart-item-info">
              <div class="cart-item-top">
                <div>
                  <div class="cart-item-title">${shoe.name}</div>
                  <div class="cart-item-meta">${shoe.brand} · UK ${entry.size}</div>
                </div>
                <button class="remove-item-btn" data-remove-id="${shoe.id}" data-remove-size="${entry.size}" type="button" aria-label="Remove item">✕</button>
              </div>
              <div class="cart-item-bottom">
                <div class="qty-stepper">
                  <button data-qty-id="${shoe.id}" data-qty-size="${entry.size}" data-delta="-1" type="button" aria-label="Decrease quantity">−</button>
                  <span>${entry.qty}</span>
                  <button data-qty-id="${shoe.id}" data-qty-size="${entry.size}" data-delta="1" type="button" aria-label="Increase quantity">+</button>
                </div>
                <strong>${formatINR(shoe.price * entry.qty)}</strong>
              </div>
            </div>
          </div>
        `;
      })
      .join('');
  };

  // Strict billing discount computation:
  // Discount applies ONLY when cart has items AND we are in Total Billing AND promo is checked.
  const renderBilling = () => {
    const count = getCartCount();
    const subtotal = getCartSubtotal();
    el.drawerSubtitle.textContent = `Step 2 of 2 · ${count} item${count === 1 ? '' : 's'}`;
    el.billingItemCount.textContent = count;
    el.billingSubtotal.textContent = formatINR(subtotal);
    el.applyDiscountCheckbox.checked = state.promoClaimed && count > 0;

    const discountActive = count > 0 && state.promoClaimed;
    const discountAmount = discountActive ? Math.round(subtotal * DISCOUNT_RATE) : 0;
    const finalTotal = subtotal - discountAmount;

    if (discountActive) {
      el.billingDiscountRow.classList.remove('hidden');
      el.billingDiscountVal.textContent = `-${formatINR(discountAmount)}`;
      el.savingsBanner.classList.remove('hidden');
      el.savingsBanner.textContent = `You save ${formatINR(discountAmount)} (50% OFF) at billing!`;
      el.promoToggleHint.textContent = '50% discount applied on your Cart Total Billing';
    } else {
      el.billingDiscountRow.classList.add('hidden');
      el.savingsBanner.classList.add('hidden');
      el.promoToggleHint.textContent = 'Check above to apply 50% OFF on this billing total';
    }

    el.billingFinalTotal.textContent = formatINR(finalTotal);
  };

  // Product Quick-View Modal
  const openProductModal = (id) => {
    const shoe = getShoe(id);
    if (!shoe) return;
    state.selectedShoeId = id;
    state.selectedSize = 8;
    updateSpotlight(shoe);

    document.getElementById('modalShoeImg').src = shoe.image;
    document.getElementById('modalShoeImg').alt = shoe.name;
    document.getElementById('modalShoeBadge').textContent = shoe.badge;
    document.getElementById('modalShoeBrand').textContent = `${shoe.brand} · ${shoe.category}`;
    document.getElementById('modalShoeRating').textContent = `★ ${shoe.rating}`;
    document.getElementById('modalShoeName').textContent = shoe.name;
    document.getElementById('modalShoeColorway').textContent = shoe.colorway;
    document.getElementById('modalShoeDesc').textContent = shoe.description;
    document.getElementById('modalShoePrice').textContent = formatINR(shoe.price);
    document.getElementById('selectedSizeLabel').textContent = `UK ${state.selectedSize}`;
    document.getElementById('modalWishlistBtn').classList.toggle('liked', state.wishlist.includes(id));

    const sizeGrid = document.getElementById('sizeGrid');
    sizeGrid.innerHTML = shoe.sizes
      .map(
        (sz) =>
          `<button class="size-btn ${sz === state.selectedSize ? 'active' : ''}" data-size="${sz}" type="button">UK ${sz}</button>`
      )
      .join('');

    el.productModal.classList.add('open');
  };

  const closeProductModal = () => el.productModal.classList.remove('open');

  const openCart = () => {
    setDrawerStage('cart');
    el.cartDrawer.classList.add('open');
    el.cartBackdrop.classList.add('open');
  };

  const closeCart = () => {
    el.cartDrawer.classList.remove('open');
    el.cartBackdrop.classList.remove('open');
  };

  const openPromoModal = () => el.promoModal.classList.add('open');
  const closePromoModal = () => el.promoModal.classList.remove('open');

  const closeMobileSidebar = () => {
    el.sidebar.classList.remove('open');
    el.mobileBackdrop.classList.remove('open');
  };

  // Event Listeners
  el.productGrid.addEventListener('click', (e) => {
    const heartBtn = e.target.closest('[data-heart]');
    if (heartBtn) {
      e.stopPropagation();
      toggleWishlist(heartBtn.dataset.heart);
      return;
    }
    const quickBtn = e.target.closest('[data-quick-add]');
    if (quickBtn) {
      e.stopPropagation();
      addToCart(quickBtn.dataset.quickAdd, 8, 1);
      return;
    }
    const card = e.target.closest('[data-shoe-id]');
    if (card) openProductModal(card.dataset.shoeId);
  });

  document.getElementById('sizeGrid').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-size]');
    if (!btn) return;
    state.selectedSize = Number(btn.dataset.size);
    document.getElementById('selectedSizeLabel').textContent = `UK ${state.selectedSize}`;
    document.querySelectorAll('#sizeGrid .size-btn').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.size) === state.selectedSize);
    });
  });

  document.getElementById('modalAddToCartBtn').addEventListener('click', () => {
    if (!state.selectedShoeId) return;
    addToCart(state.selectedShoeId, state.selectedSize, 1);
    closeProductModal();
    openCart();
  });

  document.getElementById('modalWishlistBtn').addEventListener('click', () => {
    if (state.selectedShoeId) toggleWishlist(state.selectedShoeId);
  });

  document.getElementById('closeProductModal').addEventListener('click', closeProductModal);
  el.productModal.addEventListener('click', (e) => {
    if (e.target === el.productModal) closeProductModal();
  });

  // Filters & Navigation
  document.querySelectorAll('[data-brand]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.navMode = 'all';
      state.brandFilter = btn.dataset.brand;
      renderCatalog();
    });
  });

  document.querySelectorAll('[data-category]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.categoryFilter = btn.dataset.category;
      renderCatalog();
    });
  });

  document.querySelectorAll('[data-tile-brand]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.navMode = 'all';
      state.brandFilter = state.brandFilter === btn.dataset.tileBrand ? 'All' : btn.dataset.tileBrand;
      renderCatalog();
      document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
    });
  });

  document.querySelectorAll('[data-brand-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.navMode = 'all';
      state.brandFilter = btn.dataset.brandFilter;
      renderCatalog();
      closeMobileSidebar();
      document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
    });
  });

  document.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.navMode = btn.dataset.nav;
      if (state.navMode === 'all') {
        state.brandFilter = 'All';
        state.categoryFilter = 'All';
      }
      renderCatalog();
      closeMobileSidebar();
    });
  });

  document.getElementById('topWishlistBtn').addEventListener('click', () => {
    state.navMode = state.navMode === 'wishlist' ? 'all' : 'wishlist';
    renderCatalog();
    document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
  });

  document.getElementById('logoHome').addEventListener('click', () => {
    state.navMode = 'all';
    state.brandFilter = 'All';
    state.categoryFilter = 'All';
    state.search = '';
    el.searchInput.value = '';
    renderCatalog();
  });

  el.searchInput.addEventListener('input', (e) => {
    state.search = e.target.value;
    renderCatalog();
  });

  el.sortSelect.addEventListener('change', (e) => {
    state.sort = e.target.value;
    renderCatalog();
  });

  document.getElementById('resetFiltersBtn').addEventListener('click', () => {
    state.navMode = 'all';
    state.brandFilter = 'All';
    state.categoryFilter = 'All';
    state.search = '';
    el.searchInput.value = '';
    renderCatalog();
  });

  // Promo Popup Events
  document.getElementById('claimPromoBtn').addEventListener('click', () => {
    state.promoClaimed = true;
    saveState();
    updateBadgesAndBar();
    closePromoModal();
    showToast('50% OFF (DROP50) claimed — applied at Cart Total Billing!');
  });

  document.getElementById('skipPromoBtn').addEventListener('click', () => {
    state.promoClaimed = false;
    saveState();
    updateBadgesAndBar();
    closePromoModal();
    showToast('Continuing without discount. You can still apply DROP50 at billing.');
  });

  document.getElementById('closePromoX').addEventListener('click', closePromoModal);
  el.promoModal.addEventListener('click', (e) => {
    if (e.target === el.promoModal) closePromoModal();
  });

  document.getElementById('copyCodeBtn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(PROMO_CODE);
    } catch {
      // Fallback ignored for restricted contexts
    }
    showToast(`Copied code ${PROMO_CODE}`);
  });

  document.getElementById('reopenPromoBtn').addEventListener('click', () => {
    closeMobileSidebar();
    openPromoModal();
  });
  document.getElementById('topOfferBtn').addEventListener('click', openPromoModal);
  document.getElementById('heroOfferBtn').addEventListener('click', openPromoModal);

  // Cart & Billing Drawer Events
  document.getElementById('openCartBtn').addEventListener('click', openCart);
  document.getElementById('barCartBtn').addEventListener('click', openCart);
  document.getElementById('closeCartBtn').addEventListener('click', closeCart);
  el.cartBackdrop.addEventListener('click', closeCart);
  document.getElementById('browseFromCartBtn').addEventListener('click', closeCart);

  el.cartItemsList.addEventListener('click', (e) => {
    const qtyBtn = e.target.closest('[data-qty-id]');
    if (qtyBtn) {
      updateCartQty(qtyBtn.dataset.qtyId, Number(qtyBtn.dataset.qtySize), Number(qtyBtn.dataset.delta));
      return;
    }
    const rmBtn = e.target.closest('[data-remove-id]');
    if (rmBtn) {
      removeCartItem(rmBtn.dataset.removeId, Number(rmBtn.dataset.removeSize));
    }
  });

  el.proceedBillingBtn.addEventListener('click', () => {
    if (getCartCount() === 0) return;
    setDrawerStage('billing');
  });

  document.getElementById('backToCartBtn').addEventListener('click', () => setDrawerStage('cart'));

  el.applyDiscountCheckbox.addEventListener('change', (e) => {
    state.promoClaimed = e.target.checked;
    saveState();
    updateBadgesAndBar();
    renderBilling();
    showToast(state.promoClaimed ? '50% OFF applied to Total Billing!' : 'Discount removed from billing');
  });

  el.checkoutForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const count = getCartCount();
    if (count === 0) return;

    const subtotal = getCartSubtotal();
    const discountActive = state.promoClaimed && count > 0;
    const discountAmount = discountActive ? Math.round(subtotal * DISCOUNT_RATE) : 0;
    const finalTotal = subtotal - discountAmount;
    const orderNum = Math.floor(100000 + Math.random() * 900000);
    const name = document.getElementById('custName').value.trim() || 'Guest';

    el.confirmOrderId.textContent = `#STR-${orderNum}`;
    el.confirmSummary.textContent = `Simulated order placed for ${name} (${count} item${count > 1 ? 's' : ''}).`;
    el.confirmSubtotal.textContent = formatINR(subtotal);

    if (discountActive) {
      el.confirmDiscountLine.classList.remove('hidden');
      el.confirmDiscount.textContent = `-${formatINR(discountAmount)}`;
    } else {
      el.confirmDiscountLine.classList.add('hidden');
    }

    el.confirmTotal.textContent = formatINR(finalTotal);

    state.cart = [];
    saveState();
    updateBadgesAndBar();
    el.checkoutForm.reset();
    setDrawerStage('confirm');
  });

  document.getElementById('continueShoppingBtn').addEventListener('click', () => {
    closeCart();
    setDrawerStage('cart');
  });

  // Mobile Menu
  document.getElementById('mobileMenuBtn').addEventListener('click', () => {
    el.sidebar.classList.add('open');
    el.mobileBackdrop.classList.add('open');
  });
  el.mobileBackdrop.addEventListener('click', closeMobileSidebar);

  // Keyboard Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closePromoModal();
      closeProductModal();
      closeCart();
      closeMobileSidebar();
    }
  });

  // Initialize App
  renderCatalog();
  updateBadgesAndBar();
  renderCart();
  // Opening 50% discount pop-up is always displayed on app open
  openPromoModal();
})();
