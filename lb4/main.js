const categories = ['soup', 'main', 'drink'];
const categoryTitles = {
  soup: 'Суп',
  main: 'Главное блюдо',
  drink: 'Напиток',
};
const emptyMessages = {
  soup: 'Блюдо не выбрано',
  main: 'Блюдо не выбрано',
  drink: 'Напиток не выбран',
};

const selected = {
  soup: null,
  main: null,
  drink: null,
};

const orderContainer = document.querySelector('#order');
const totalContainer = document.querySelector('#order-total');
const totalSum = document.querySelector('#order-sum');

// Копия массива, отсортированная по названию блюда
const sortedDishes = dishes.slice().sort((a, b) => a.name.localeCompare(b.name, 'ru'));

function renderDishes() {
  categories.forEach((category) => {
    const container = document.querySelector(`.dishes[data-category="${category}"]`);
    const items = sortedDishes.filter((dish) => dish.category === category);

    container.insertAdjacentHTML('beforeend', items.map((dish) => `
      <div class="dish" data-dish="${dish.keyword}">
        <img class="dish__img" src="${dish.image}" alt="${dish.name}">
        <p class="dish__price">${dish.price} руб.</p>
        <p class="dish__name">${dish.name}</p>
        <p class="dish__count">${dish.count}</p>
        <button class="dish__button" type="button">Добавить</button>
      </div>
    `).join(''));
  });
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

  document.querySelectorAll('.dish').forEach((card) => {
    card.classList.toggle('dish_selected', selectedKeywords.includes(card.dataset.dish));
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

const menu = document.querySelector('main');

menu.addEventListener('click', (event) => {
  const button = event.target.closest('.dish__button');
  if (!button) {
    return;
  }

  const card = button.closest('.dish');
  const keyword = card.dataset.dish;
  const dish = dishes.find((item) => item.keyword === keyword);

  selected[dish.category] = dish;
  updateOrder();
});

const orderForm = document.querySelector('#order-form');

orderForm.addEventListener('reset', () => {
  categories.forEach((category) => {
    selected[category] = null;
  });
  updateOrder();
});

renderDishes();
updateOrder();
