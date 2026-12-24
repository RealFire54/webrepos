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

const orderContainer = document.querySelector('#order');
const totalContainer = document.querySelector('#order-total');
const totalSum = document.querySelector('#order-sum');
const menu = document.querySelector('main');

// Копия массива, отсортированная по названию блюда
const sortedDishes = dishes.slice().sort((a, b) => a.name.localeCompare(b.name, 'ru'));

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

orderForm.addEventListener('reset', () => {
  categories.forEach((category) => {
    selected[category] = null;
    renderCategory(category);
  });
  updateOrder();
});

categories.forEach((category) => {
  renderFilters(category);
  renderCategory(category);
});
updateOrder();
