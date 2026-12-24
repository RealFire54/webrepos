const API_KEY = '$2a$10$BCux8FL9eREPKxBhbky5fOWoHJYsK2si595upZhTYRVDDTBEpFqTe';
const DISHES_URL = 'https://api.jsonbin.io/v3/b/6b2d8e2920bef432c743f1af/latest';

let dishes = [];
let sortedDishes = [];

const categories = ['soup', 'main', 'salad', 'drink', 'dessert'];
const categoryTitles = {
  soup: 'Суп',
  main: 'Главное блюдо',
  salad: 'Салат/стартер',
  drink: 'Напиток',
  dessert: 'Десерт',
};
const emptyMessages = {
  soup: 'Блюдо не выбрано',
  main: 'Блюдо не выбрано',
  salad: 'Блюдо не выбрано',
  drink: 'Напиток не выбран',
  dessert: 'Блюдо не выбрано',
};
const filterOptions = {
  soup: [
    { kind: 'fish', title: 'Рыбный' },
    { kind: 'meat', title: 'Мясной' },
    { kind: 'veg', title: 'Вегетарианский' },
  ],
  main: [
    { kind: 'fish', title: 'Рыбный' },
    { kind: 'meat', title: 'Мясной' },
    { kind: 'veg', title: 'Вегетарианский' },
  ],
  salad: [
    { kind: 'fish', title: 'Рыбный' },
    { kind: 'meat', title: 'Мясной' },
    { kind: 'veg', title: 'Вегетарианский' },
  ],
  drink: [
    { kind: 'cold', title: 'Холодный' },
    { kind: 'hot', title: 'Горячий' },
  ],
  dessert: [
    { kind: 'small', title: 'Маленькая порция' },
    { kind: 'medium', title: 'Средняя порция' },
    { kind: 'large', title: 'Большая порция' },
  ],
};

const activeFilters = {
  soup: null,
  main: null,
  salad: null,
  drink: null,
  dessert: null,
};
const selected = {
  soup: null,
  main: null,
  salad: null,
  drink: null,
  dessert: null,
};

const combos = [
  ['soup', 'main', 'salad', 'drink'],
  ['soup', 'main', 'drink'],
  ['soup', 'salad', 'drink'],
  ['main', 'salad', 'drink'],
  ['main', 'drink'],
];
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

const orderContainer = document.querySelector('#order');
const totalContainer = document.querySelector('#order-total');
const totalSum = document.querySelector('#order-sum');
const menu = document.querySelector('main');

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

function renderFilters(category) {
  const container = document.querySelector(`.filters[data-category="${category}"]`);
  const active = activeFilters[category];
  let html = `<button class="filter${active === null ? ' filter_active' : ''}" type="button" data-kind="all">Все</button>`;

  filterOptions[category].forEach((option) => {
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
  const cards = combos.map((categoriesList) => {
    return `<div class="combo">${categoriesList.map((category) => comboDishHtml(category)).join('')}</div>`;
  });

  cards.push(`<div class="combo">${comboDishHtml('dessert', 'Можно добавить к любому заказу')}</div>`);
  container.innerHTML = cards.join('');
}

function validateOrder() {
  const hasSoup = Boolean(selected.soup);
  const hasMain = Boolean(selected.main);
  const hasSalad = Boolean(selected.salad);
  const hasDrink = Boolean(selected.drink);
  const hasDessert = Boolean(selected.dessert);

  if (!hasSoup && !hasMain && !hasSalad && !hasDrink && !hasDessert) {
    return 'Ничего не выбрано. Выберите блюда для заказа';
  }
  if (!hasMain && !hasSoup && !hasSalad) {
    return 'Выберите главное блюдо';
  }
  if (!hasMain && hasSoup && !hasSalad) {
    return 'Выберите главное блюдо/салат/стартер';
  }
  if (!hasMain && !hasSoup && hasSalad) {
    return 'Выберите суп или главное блюдо';
  }
  if (!hasDrink) {
    return 'Выберите напиток';
  }
  return null;
}

function showNotification(message) {
  const oldNotification = document.querySelector('.notification');
  if (oldNotification) {
    oldNotification.remove();
  }

  const overlay = document.createElement('div');
  overlay.className = 'notification';

  const windowElement = document.createElement('div');
  windowElement.className = 'notification__window';

  const text = document.createElement('p');
  text.className = 'notification__text';
  text.textContent = message;

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'notification__button';
  button.textContent = 'Окей 👌';
  button.addEventListener('click', () => overlay.remove());

  windowElement.append(text, button);
  overlay.append(windowElement);
  document.body.append(overlay);
}

function updateOrder() {
  const selectedKeywords = categories
    .filter((category) => selected[category])
    .map((category) => selected[category].keyword);

  let total = 0;

  categories.forEach((category) => {
    const dish = selected[category];
    document.querySelector(`#field-${category}`).value = dish ? dish.keyword : '';
    if (dish) {
      total += dish.price;
    }
  });

  if (selectedKeywords.length === 0) {
    orderContainer.innerHTML = '<p class="order__empty">Ничего не выбрано</p>';
    totalContainer.hidden = true;
    totalSum.textContent = '0';
    return;
  }

  orderContainer.innerHTML = categories.map((category) => {
    const dish = selected[category];
    const value = dish ? `${dish.name} — ${dish.price} руб.` : emptyMessages[category];
    return `
      <div class="order__row">
        <p class="order__row-title">${categoryTitles[category]}</p>
        <p class="order__row-value">${value}</p>
      </div>
    `;
  }).join('');

  totalContainer.hidden = false;
  totalSum.textContent = total;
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
  renderCategory(dish.category);
  updateOrder();
});

const orderForm = document.querySelector('#order-form');

orderForm.addEventListener('submit', (event) => {
  const error = validateOrder();
  if (error) {
    event.preventDefault();
    showNotification(error);
  }
});

orderForm.addEventListener('reset', () => {
  categories.forEach((category) => {
    selected[category] = null;
    renderCategory(category);
  });
  updateOrder();
});

async function loadDishes() {
  const response = await fetch(DISHES_URL, {
    headers: {
      'X-Master-Key': API_KEY,
    },
  });

  if (!response.ok) {
    throw new Error('Не удалось загрузить меню');
  }

  const data = await response.json();
  return data.record;
}

async function init() {
  try {
    dishes = await loadDishes();
    sortedDishes = dishes.slice().sort((a, b) => a.name.localeCompare(b.name, 'ru'));

    renderCombos();
    categories.forEach((category) => {
      renderFilters(category);
      renderCategory(category);
    });
    updateOrder();
  } catch (error) {
    showNotification('Не удалось загрузить меню. Обновите страницу.');
  }
}

init();
