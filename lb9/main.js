const menu = document.querySelector('main');
const cartPanel = document.querySelector('#cart-panel');
const cartTotal = document.querySelector('#cart-total');
const checkoutLink = document.querySelector('#checkout-link');

let dishes = [];
let sortedDishes = [];

const selected = {
  soup: null,
  main: null,
  salad: null,
  drink: null,
  dessert: null,
};
const activeFilters = {
  soup: null,
  main: null,
  salad: null,
  drink: null,
  dessert: null,
};

const comboExamples = {
  soup: 'gazpacho',
  main: 'lasagna',
  salad: 'caesar-chicken',
  drink: 'orange-juice',
  dessert: 'cheesecake',
};
const comboLabels = {
  soup: 'Суп',
  main: 'Главное блюдо',
  salad: 'Салат',
  drink: 'Напиток',
};

function cardHtml(dish, isSelected) {
  return `
    <div class="dish${isSelected ? ' dish_selected' : ''}" data-dish="${dish.keyword}">
      <img class="dish__img" src="${dish.image}" alt="${dish.name}">
      <p class="dish__price">${dish.price} руб.</p>
      <p class="dish__name">${dish.name}</p>
      <p class="dish__count">${dish.count}</p>
      <button class="dish__button" type="button">Добавить</button>
    </div>
  `;
}

function getExampleDish(category) {
  return dishes.find((dish) => dish.keyword === comboExamples[category])
    || dishes.find((dish) => dish.category === category);
}

function comboDishHtml(category, note) {
  const dish = getExampleDish(category);
  return `
    <div class="combo__dish">
      <img class="combo__img" src="${dish.image}" alt="${comboLabels[category]}">
      <p class="combo__label">${comboLabels[category]}</p>
      ${note ? `<p class="combo__note">${note}</p>` : ''}
    </div>
  `;
}

function renderCombos() {
  const container = document.querySelector('#combos');
  const cards = COMBOS.map((categoriesList) => {
    return `<div class="combo">${categoriesList.map((category) => comboDishHtml(category)).join('')}</div>`;
  });

  cards.push(`<div class="combo">${comboDishHtml('dessert', 'Можно добавить к любому заказу')}</div>`);
  container.innerHTML = cards.join('');
}

function renderFilters(category) {
  const container = document.querySelector(`.filters[data-category="${category}"]`);
  const active = activeFilters[category];
  let html = `<button class="filter${active === null ? ' filter_active' : ''}" type="button" data-kind="all">Все</button>`;

  FILTER_OPTIONS[category].forEach((option) => {
    const activeClass = active === option.kind ? ' filter_active' : '';
    html += `<button class="filter${activeClass}" type="button" data-kind="${option.kind}">${option.title}</button>`;
  });

  container.innerHTML = html;
}

function renderCategory(category) {
  const container = document.querySelector(`.dishes[data-category="${category}"]`);
  const active = activeFilters[category];

  const items = sortedDishes.filter((dish) => {
    return dish.category === category && (active === null || dish.kind === active);
  });

  container.innerHTML = items.map((dish) => {
    const isSelected = Boolean(selected[category]) && selected[category].keyword === dish.keyword;
    return cardHtml(dish, isSelected);
  }).join('');
}

function restoreSelected() {
  CATEGORIES.forEach((category) => {
    selected[category] = null;
  });

  getOrderIds().forEach((id) => {
    const dish = dishes.find((item) => Number(item.id) === id);
    if (dish && !selected[dish.category]) {
      selected[dish.category] = dish;
    }
  });
}

function saveSelected() {
  const ids = CATEGORIES
    .filter((category) => selected[category])
    .map((category) => Number(selected[category].id));
  saveOrderIds(ids);
}

function updateOrder() {
  const total = CATEGORIES.reduce((sum, category) => {
    return sum + (selected[category] ? selected[category].price : 0);
  }, 0);
  const hasAny = CATEGORIES.some((category) => selected[category]);
  const error = validateSelection(selected);

  cartPanel.hidden = !hasAny;
  cartTotal.textContent = total;

  checkoutLink.classList.toggle('cart-panel__link_disabled', Boolean(error));
  if (error) {
    checkoutLink.removeAttribute('href');
    checkoutLink.setAttribute('aria-disabled', 'true');
  } else {
    checkoutLink.href = 'checkout.html';
    checkoutLink.setAttribute('aria-disabled', 'false');
  }

  const selectedKeywords = CATEGORIES
    .filter((category) => selected[category])
    .map((category) => selected[category].keyword);

  document.querySelectorAll('.dish').forEach((card) => {
    card.classList.toggle('dish_selected', selectedKeywords.includes(card.dataset.dish));
  });
}

menu.addEventListener('click', (event) => {
  const filterButton = event.target.closest('.filter');
  if (filterButton) {
    const category = filterButton.closest('.filters').dataset.category;
    const kind = filterButton.dataset.kind;

    if (kind === 'all' || activeFilters[category] === kind) {
      activeFilters[category] = null;
    } else {
      activeFilters[category] = kind;
    }

    renderFilters(category);
    renderCategory(category);
    return;
  }

  const button = event.target.closest('.dish__button');
  if (!button) {
    return;
  }

  const card = button.closest('.dish');
  const keyword = card.dataset.dish;
  const dish = dishes.find((item) => item.keyword === keyword);

  selected[dish.category] = dish;
  saveSelected();
  renderCategory(dish.category);
  updateOrder();
});

checkoutLink.addEventListener('click', (event) => {
  const error = validateSelection(selected);
  if (error) {
    event.preventDefault();
    showNotification(error);
  }
});

async function init() {
  try {
    dishes = await loadDishes();
    sortedDishes = dishes.slice().sort((a, b) => a.name.localeCompare(b.name, 'ru'));

    restoreSelected();
    renderCombos();
    CATEGORIES.forEach((category) => {
      renderFilters(category);
      renderCategory(category);
    });
    updateOrder();
  } catch (error) {
    showNotification('Не удалось загрузить меню. Обновите страницу.');
  }
}

init();
