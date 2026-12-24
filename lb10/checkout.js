const itemsContainer = document.querySelector('#checkout-items');
const emptyMessage = document.querySelector('#checkout-empty');
const summaryContainer = document.querySelector('#order-summary');
const checkoutForm = document.querySelector('#checkout-form');
const submitButton = checkoutForm.querySelector('button[type="submit"]');

let dishes = [];
const selected = {
  soup: null,
  main: null,
  salad: null,
  drink: null,
  dessert: null,
};

function restoreSelected() {
  CATEGORIES.forEach((category) => {
    selected[category] = null;
  });

  getOrderIds().forEach((id) => {
    const dish = dishes.find((item) => Number(item.id) === Number(id));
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

function getTotal() {
  return CATEGORIES.reduce((sum, category) => {
    return sum + (selected[category] ? selected[category].price : 0);
  }, 0);
}

function cardHtml(dish) {
  return `
    <div class="dish" data-dish="${dish.keyword}">
      <img class="dish__img" src="${dish.image}" alt="${dish.name}">
      <p class="dish__price">${dish.price} руб.</p>
      <p class="dish__name">${dish.name}</p>
      <p class="dish__count">${dish.count}</p>
      <button class="dish__button" type="button">Удалить</button>
    </div>
  `;
}

function renderCheckout() {
  const cards = CATEGORIES
    .filter((category) => selected[category])
    .map((category) => cardHtml(selected[category]));

  itemsContainer.innerHTML = cards.join('');
  emptyMessage.hidden = cards.length > 0;

  summaryContainer.innerHTML = CATEGORIES.map((category) => {
    const dish = selected[category];
    const value = dish
      ? `${dish.name} — ${dish.price} руб.`
      : CHECKOUT_EMPTY_MESSAGES[category];

    return `
      <div class="order__row">
        <p class="order__row-title">${CATEGORY_TITLES[category]}</p>
        <p class="order__row-value">${value}</p>
      </div>
    `;
  }).join('') + `
    <div class="order__total">
      <p>Стоимость заказа</p>
      <p><span id="checkout-total">${getTotal()}</span> руб.</p>
    </div>
  `;
}

itemsContainer.addEventListener('click', (event) => {
  const button = event.target.closest('.dish__button');
  if (!button) {
    return;
  }

  const card = button.closest('.dish');
  const keyword = card.dataset.dish;
  const dish = dishes.find((item) => item.keyword === keyword);

  if (!dish) {
    return;
  }

  selected[dish.category] = null;
  saveSelected();
  renderCheckout();
});

function getFormValues() {
  return {
    full_name: checkoutForm.elements.full_name.value.trim(),
    email: checkoutForm.elements.email.value.trim(),
    subscribe: checkoutForm.elements.subscribe.checked ? 1 : 0,
    phone: checkoutForm.elements.phone.value.trim(),
    delivery_address: checkoutForm.elements.delivery_address.value.trim(),
    delivery_type: checkoutForm.elements.delivery_type.value,
    delivery_time: checkoutForm.elements.delivery_time.value,
    comment: checkoutForm.elements.comment.value.trim(),
  };
}

checkoutForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const selectionError = validateSelection(selected);
  if (selectionError) {
    showNotification(selectionError);
    return;
  }

  const values = getFormValues();

  if (!values.full_name || !values.email || !values.phone || !values.delivery_address) {
    showNotification('Заполните все обязательные поля');
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    showNotification('Укажите корректный email');
    return;
  }

  const timeError = validateDeliveryTime(values.delivery_type, values.delivery_time);
  if (timeError) {
    showNotification(timeError);
    return;
  }

  submitButton.disabled = true;

  try {
    const state = await getOrdersState();

    if (state.orders.length >= 10) {
      throw new Error('Достигнут лимит из 10 заказов. Удалите один из старых заказов.');
    }

    const now = new Date().toISOString();
    const order = {
      id: state.next_id,
      full_name: values.full_name,
      email: values.email,
      subscribe: values.subscribe,
      phone: values.phone,
      delivery_address: values.delivery_address,
      delivery_type: values.delivery_type,
      delivery_time: values.delivery_type === 'by_time' ? values.delivery_time.slice(0, 5) : '',
      comment: values.comment,
      soup_id: selected.soup ? Number(selected.soup.id) : null,
      main_course_id: selected.main ? Number(selected.main.id) : null,
      salad_id: selected.salad ? Number(selected.salad.id) : null,
      drink_id: selected.drink ? Number(selected.drink.id) : null,
      dessert_id: selected.dessert ? Number(selected.dessert.id) : null,
      created_at: now,
      updated_at: now,
    };

    state.orders.push(order);
    state.next_id = Number(state.next_id) + 1;
    await saveOrdersState(state);

    clearOrderIds();
    CATEGORIES.forEach((category) => {
      selected[category] = null;
    });
    checkoutForm.reset();
    renderCheckout();
    showNotification('Заказ успешно оформлен');
  } catch (error) {
    showNotification(error.message || 'Не удалось оформить заказ. Попробуйте ещё раз.');
  } finally {
    submitButton.disabled = false;
  }
});

async function init() {
  try {
    dishes = await loadDishes();
    restoreSelected();
    saveSelected();
    renderCheckout();
  } catch (error) {
    showNotification('Не удалось загрузить меню. Обновите страницу.');
  }
}

init();
