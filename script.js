const grid = document.getElementById('grid');
const regionFilter = document.getElementById('region-filter');
const categoryFilter = document.getElementById('category-filter');
const searchInput = document.getElementById('search-input');

const carouselIcons = {
  prev: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>',
  next: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>'
};

function getPlaceImages(place) {
  if (Array.isArray(place.images) && place.images.length > 0) {
    return place.images;
  }
  return place.image ? [place.image] : [];
}

function buildCarouselHTML(images, title, extraClass = '') {
  const slidesHTML = images
    .map((src, idx) => `<img src="${src}" alt="${title} — фото ${idx + 1}" class="carousel-slide" loading="${idx === 0 ? 'eager' : 'lazy'}">`)
    .join('');

  if (images.length <= 1) {
    return `<div class="carousel ${extraClass}"><div class="carousel-track">${slidesHTML}</div></div>`;
  }

  const dotsHTML = images
    .map((_, idx) => `<button type="button" class="carousel-dot${idx === 0 ? ' active' : ''}" data-index="${idx}" aria-label="Фото ${idx + 1}"></button>`)
    .join('');

  return `
    <div class="carousel ${extraClass}" data-count="${images.length}">
      <div class="carousel-track">${slidesHTML}</div>
      <button type="button" class="carousel-btn carousel-prev" aria-label="Предыдущее фото">${carouselIcons.prev}</button>
      <button type="button" class="carousel-btn carousel-next" aria-label="Следующее фото">${carouselIcons.next}</button>
      <div class="carousel-dots">${dotsHTML}</div>
    </div>
  `;
}

function initCarousels(container) {
  const carousels = container.querySelectorAll('.carousel[data-count]');
  carousels.forEach(carousel => {
    const track = carousel.querySelector('.carousel-track');
    const dots = carousel.querySelectorAll('.carousel-dot');
    const prevBtn = carousel.querySelector('.carousel-prev');
    const nextBtn = carousel.querySelector('.carousel-next');
    const count = Number(carousel.dataset.count);
    let currentIndex = 0;
    let touchStartX = 0;

    function goTo(index) {
      currentIndex = (index + count) % count;
      track.style.transform = `translateX(-${currentIndex * 100}%)`;
      dots.forEach((dot, i) => dot.classList.toggle('active', i === currentIndex));
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        goTo(currentIndex - 1);
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        goTo(currentIndex + 1);
      });
    }
    dots.forEach(dot => {
      dot.addEventListener('click', (e) => {
        e.stopPropagation();
        goTo(Number(dot.dataset.index));
      });
    });

    carousel.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });

    carousel.addEventListener('touchend', (e) => {
      const diff = touchStartX - e.changedTouches[0].screenX;
      if (Math.abs(diff) > 35) {
        goTo(diff > 0 ? currentIndex + 1 : currentIndex - 1);
      }
    }, { passive: true });
  });
}

const FAV_STORAGE_KEY = 'belarusSightsFavorites';
let showFavoritesOnly = false;
let currentModalPlaceId = null;

const placesCountEl = document.getElementById('places-count');
const favFilterBtn = document.getElementById('favorites-filter-btn');
const favCountBadge = document.getElementById('fav-count-badge');
const resetFiltersBtn = document.getElementById('reset-filters-btn');
const scrollTopBtn = document.getElementById('scroll-top-btn');

const heartIconSvg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>';

function getFavorites() {
  try {
    const raw = localStorage.getItem(FAV_STORAGE_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function saveFavorites(favSet) {
  try {
    localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify([...favSet]));
  } catch {}
}

function syncFavoritesUI() {
  const favs = getFavorites();
  if (favCountBadge) favCountBadge.textContent = favs.size;

  document.querySelectorAll('.card-fav-btn').forEach(btn => {
    const active = favs.has(btn.dataset.id);
    btn.classList.toggle('active', active);
    btn.title = active ? 'Убрать из избранного' : 'В избранное';
  });

  const modalFavBtn = document.getElementById('modal-fav-btn');
  if (modalFavBtn && currentModalPlaceId) {
    const active = favs.has(currentModalPlaceId);
    modalFavBtn.classList.toggle('active', active);
    modalFavBtn.title = active ? 'Убрать из избранного' : 'Добавить в избранное';
  }
}

function toggleFavorite(placeId) {
  const favs = getFavorites();
  if (favs.has(placeId)) {
    favs.delete(placeId);
  } else {
    favs.add(placeId);
  }
  saveFavorites(favs);
  if (showFavoritesOnly) {
    applyFilters();
  } else {
    syncFavoritesUI();
  }
}
window.toggleFavorite = toggleFavorite;

function renderCards(places) {
  grid.innerHTML = '';

  if (places.length === 0) {
    grid.innerHTML = showFavoritesOnly
      ? '<p class="empty-msg">В избранном пока нет мест. Нажмите на сердечко в карточке, чтобы сохранить достопримечательность.</p>'
      : '<p class="empty-msg">Ничего не найдено по выбранным фильтрам</p>';
    syncFavoritesUI();
    return;
  }

  const favs = getFavorites();

  places.forEach(place => {
    const card = document.createElement('div');
    card.className = 'card';
    const images = getPlaceImages(place);
    const isFav = favs.has(place.id);
    card.innerHTML = `
      <div class="card-media" style="position: relative;">
        ${buildCarouselHTML(images, place.title, 'card-carousel')}
        <button type="button" class="card-fav-btn${isFav ? ' active' : ''}" data-id="${place.id}" aria-label="В избранное" title="${isFav ? 'Убрать из избранного' : 'В избранное'}">
          ${heartIconSvg}
        </button>
      </div>
      <div class="card-body">
        <div class="tags">
          <span class="tag">${place.category}</span>
        </div>
        <h3 class="card-title" onclick="openModal('${place.id}')">${place.title}</h3>
        <p class="card-region">${place.region} обл.</p>
        <p class="card-desc">${place.desc}</p>
        <div class="card-actions">
          <button class="btn btn-secondary" onclick="openModal('${place.id}')">Подробнее</button>
          <button class="btn btn-primary" onclick="focusOnMap(${place.lat}, ${place.lng})">На карте</button>
        </div>
      </div>
    `;
    const favBtn = card.querySelector('.card-fav-btn');
    if (favBtn) {
      favBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleFavorite(place.id);
      });
    }
    grid.appendChild(card);
  });

  initCarousels(grid);
  syncFavoritesUI();
}

let currentFilteredPlaces = placesData;

function applyFilters() {
  const selectedRegion = regionFilter ? regionFilter.value : 'all';
  const selectedCategory = categoryFilter ? categoryFilter.value : 'all';
  const query = searchInput ? searchInput.value.trim().toLowerCase() : '';
  const favs = showFavoritesOnly ? getFavorites() : null;

  currentFilteredPlaces = placesData.filter(place => {
    const matchRegion = (selectedRegion === 'all' || place.region === selectedRegion);
    const matchCategory = (selectedCategory === 'all' || place.category === selectedCategory);
    const matchFav = !showFavoritesOnly || favs.has(place.id);
    const matchSearch = !query ||
      place.title.toLowerCase().includes(query) ||
      place.desc.toLowerCase().includes(query) ||
      place.region.toLowerCase().includes(query) ||
      place.category.toLowerCase().includes(query);

    return matchRegion && matchCategory && matchFav && matchSearch;
  });

  if (placesCountEl) {
    placesCountEl.textContent = `Показано: ${currentFilteredPlaces.length} из ${placesData.length}`;
  }
  if (resetFiltersBtn) {
    const hasActive = selectedRegion !== 'all' || selectedCategory !== 'all' || Boolean(query) || showFavoritesOnly;
    resetFiltersBtn.hidden = !hasActive;
  }

  document.querySelectorAll('.legend-item').forEach(btn => {
    btn.classList.toggle('active', btn.textContent.trim() === selectedCategory);
  });

  renderCards(currentFilteredPlaces);
  renderMarkers(currentFilteredPlaces);
}

if (regionFilter) regionFilter.addEventListener('change', applyFilters);
if (categoryFilter) categoryFilter.addEventListener('change', applyFilters);
if (searchInput) searchInput.addEventListener('input', applyFilters);

if (favFilterBtn) {
  favFilterBtn.addEventListener('click', () => {
    showFavoritesOnly = !showFavoritesOnly;
    favFilterBtn.classList.toggle('active', showFavoritesOnly);
    applyFilters();
  });
}

if (resetFiltersBtn) {
  resetFiltersBtn.addEventListener('click', () => {
    if (regionFilter) regionFilter.value = 'all';
    if (categoryFilter) categoryFilter.value = 'all';
    if (searchInput) searchInput.value = '';
    showFavoritesOnly = false;
    if (favFilterBtn) favFilterBtn.classList.remove('active');
    applyFilters();
  });
}

applyFilters();


// SVG-иконки для деталей модального окна
const icons = {
  clock: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0f766e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>',
  ticket: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0f766e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2z"></path><line x1="13" y1="5" x2="13" y2="19" stroke-dasharray="2"></line></svg>',
  pin: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0f766e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>',
  compass: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0f766e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11"></polygon></svg>'
};

// Логика модального окна
function openModal(placeId) {
  const place = placesData.find(p => p.id === placeId);
  if (!place) return;

  const modal = document.getElementById('place-modal');
  const imageWrapper = document.getElementById('modal-image-wrapper');
  const title = document.getElementById('modal-title');
  const tagsContainer = document.getElementById('modal-tags');
  const desc = document.getElementById('modal-desc');
  const details = document.getElementById('modal-details');
  const siteBtn = document.getElementById('modal-site-btn');
  const routeBtn = document.getElementById('modal-route-btn');

  if (imageWrapper) {
    imageWrapper.innerHTML = buildCarouselHTML(getPlaceImages(place), place.title, 'modal-carousel');
    initCarousels(imageWrapper);
  }
  if (title) title.textContent = place.title;
  if (desc) desc.textContent = place.fullDesc || place.desc;

  if (tagsContainer) {
    tagsContainer.innerHTML = '';
    const tags = [place.category, `${place.region} область`];
    if (place.tags && Array.isArray(place.tags)) {
      tags.push(...place.tags);
    }
    tags.forEach(tagText => {
      const tagEl = document.createElement('span');
      tagEl.className = 'modal-tag';
      tagEl.textContent = tagText;
      tagsContainer.appendChild(tagEl);
    });
  }

  if (details) {
    let detailsHtml = '';
    if (place.hours) {
      detailsHtml += `
        <div class="modal-detail-item">
          <span class="modal-detail-icon">${icons.clock}</span>
          <div>
            <div class="modal-detail-label">Время работы:</div>
            <div class="modal-detail-value">${place.hours}</div>
          </div>
        </div>
      `;
    }
    if (place.price) {
      detailsHtml += `
        <div class="modal-detail-item">
          <span class="modal-detail-icon">${icons.ticket}</span>
          <div>
            <div class="modal-detail-label">Стоимость билетов:</div>
            <div class="modal-detail-value">${place.price}</div>
          </div>
        </div>
      `;
    }
    if (place.address) {
      detailsHtml += `
        <div class="modal-detail-item">
          <span class="modal-detail-icon">${icons.pin}</span>
          <div>
            <div class="modal-detail-label">Адрес:</div>
            <div class="modal-detail-value">${place.address}</div>
          </div>
        </div>
      `;
    } else {
      detailsHtml += `
        <div class="modal-detail-item">
          <span class="modal-detail-icon">${icons.pin}</span>
          <div>
            <div class="modal-detail-label">Регион:</div>
            <div class="modal-detail-value">${place.region} область</div>
          </div>
        </div>
      `;
    }
    detailsHtml += `
      <div class="modal-detail-item">
        <span class="modal-detail-icon">${icons.compass}</span>
        <div>
          <div class="modal-detail-label">Координаты:</div>
          <div class="modal-detail-value">GPS: ${place.lat}, ${place.lng}</div>
        </div>
      </div>
    `;
    details.innerHTML = detailsHtml;
  }

  if (siteBtn) {
    siteBtn.href = place.link;
  }
  if (routeBtn) {
    routeBtn.href = `https://yandex.ru/maps/?rtext=~${place.lat}%2C${place.lng}&rtt=auto`;
  }

  currentModalPlaceId = place.id;
  syncFavoritesUI();

  if (modal) {
    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
}

function closeModal() {
  const modal = document.getElementById('place-modal');
  if (modal) {
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
}

// Глобальный доступ для вызова из попапа маркеров карты
window.openModal = openModal;
window.closeModal = closeModal;

const closeBtn = document.getElementById('modal-close-btn');
if (closeBtn) closeBtn.addEventListener('click', closeModal);

const modalEl = document.getElementById('place-modal');
if (modalEl) {
  modalEl.addEventListener('click', (e) => {
    if (e.target === modalEl) closeModal();
  });
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
});

// Быстрый фильтр по категориям (из футера или легенды карты)
function filterByCategory(category) {
  if (categoryFilter) {
    categoryFilter.value = category;
    applyFilters();
  }
}
window.filterByCategory = filterByCategory;

function toggleCategoryFilter(category) {
  if (!categoryFilter) return;
  categoryFilter.value = categoryFilter.value === category ? 'all' : category;
  applyFilters();
}
window.toggleCategoryFilter = toggleCategoryFilter;

const modalFavBtn = document.getElementById('modal-fav-btn');
if (modalFavBtn) {
  modalFavBtn.addEventListener('click', () => {
    if (currentModalPlaceId) toggleFavorite(currentModalPlaceId);
  });
}

if (scrollTopBtn) {
  window.addEventListener('scroll', () => {
    scrollTopBtn.classList.toggle('visible', window.scrollY > 360);
  }, { passive: true });

  scrollTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

// Кнопка «Мне повезёт!» и случайный выбор
function triggerLuckySight() {
  const pool = (currentFilteredPlaces && currentFilteredPlaces.length > 0) ? currentFilteredPlaces : placesData;
  if (!pool || pool.length === 0) return;

  const randomIndex = Math.floor(Math.random() * pool.length);
  const luckyPlace = pool[randomIndex];

  if (typeof focusOnMap === 'function') {
    focusOnMap(luckyPlace.lat, luckyPlace.lng);
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  setTimeout(() => {
    openModal(luckyPlace.id);
  }, 450);
}
window.triggerLuckySight = triggerLuckySight;

const randomBtn = document.getElementById('random-btn');
if (randomBtn) {
  randomBtn.addEventListener('click', triggerLuckySight);
}

// Мобильное меню навигации
const menuToggle = document.getElementById('menu-toggle');
const mainNav = document.getElementById('main-nav');
if (menuToggle && mainNav) {
  menuToggle.addEventListener('click', () => {
    mainNav.classList.toggle('active');
  });
}

// Автоматический переход по URL-параметрам (?random=1, ?sight=id, ?category=name)
window.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  const catParam = params.get('category');
  if (catParam && categoryFilter) {
    categoryFilter.value = catParam;
    applyFilters();
  }
  if (params.get('random') === '1') {
    setTimeout(triggerLuckySight, 550);
  } else if (params.get('sight')) {
    const sightId = params.get('sight');
    const place = placesData.find(p => p.id === sightId);
    if (place) {
      if (typeof focusOnMap === 'function') focusOnMap(place.lat, place.lng);
      setTimeout(() => openModal(sightId), 550);
    }
  }
});
