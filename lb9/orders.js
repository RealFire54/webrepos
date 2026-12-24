const ordersMessage = document.querySelector('#orders-message');
const tableWrap = document.querySelector('#orders-table-wrap');
const tbody = document.querySelector('#orders-body');
const modal = document.querySelector('#modal');
const modalContent = document.querySelector('#modal-content');
const modalClose = document.querySelector('#modal-close');

let dishes = [];
let orders = [];

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function pad(value) {
  return String(value).padStart(2, '0');
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function findDish(id) {
  if (id === null || id === undefined || id === '') {
    return null;
  }
  return dishes.find((dish) => Number(dish.id) === Number(id)) || null;
}

function getOrderItems(order) {
  const items = [];
  CATEGORIES.forEach((category) => {
    const dish = findDish(order[CATEGORY_FIELDS[category]]);
    if (dish) {
      items.push(dish);
    }
  });
  return items;
}

function getOrderTotal(order) {
  return getOrderItems(order).reduce((sum, dish) => sum + dish.price, 0);
}

function getOrderComposition(order) {
  const items = getOrderItems(order);
  return items.length ? items.map((dish) => dish.name).join(', ') : '—';
}

function formatDelivery(order) {
  if (order.delivery_type === 'by_time') {
    return order.delivery_time || '—';
  }
  return 'Как можно скорее (с 7:00 до 23:00)';
}

function getSortedOrders() {
  return orders.slice().sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

function showOrdersMessage(text) {
  ordersMessage.textContent = text;
  ordersMessage.hidden = false;
  tableWrap.hidden = true;
}

function renderOrders() {
  const sortedOrders = getSortedOrders();

  if (sortedOrders.length === 0) {
    tbody.innerHTML = '';
    showOrdersMessage('Заказы не найдены.');
    return;
  }

  ordersMessage.hidden = true;
  tableWrap.hidden = false;

  tbody.innerHTML = sortedOrders.map((order, index) => `
    <tr>
      <td>${index + 1}</td>
      <td>${formatDate(order.created_at)}</td>
      <td>${escapeHtml(getOrderComposition(order))}</td>
      <td>${getOrderTotal(order)} руб.</td>
      <td>${escapeHtml(formatDelivery(order))}</td>
      <td class="orders-table__actions">
        <button type="button" class="orders-table__button" data-action="view" data-id="${escapeHtml(order.id)}">Подробнее</button>
        <button type="button" class="orders-table__button" data-action="edit" data-id="${escapeHtml(order.id)}">Редактирование</button>
        <button type="button" class="orders-table__button orders-table__button_danger" data-action="delete" data-id="${escapeHtml(order.id)}">Удаление</button>
      </td>
    </tr>
  `).join('');
}

function openModal(html) {
  modalContent.innerHTML = html;
  modal.hidden = false;
}

function closeModal() {
  modal.hidden = true;
  modalContent.innerHTML = '';
}

modalClose.addEventListener('click', closeModal);
modal.addEventListener('click', (event) => {
  if (event.target === modal) {
    closeModal();
  }
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !modal.hidden) {
    closeModal();
  }
});

function getOrderById(id) {
  return orders.find((order) => String(order.id) === String(id));
}

function openView(order) {
  const items = getOrderItems(order);
  const composition = items.length
    ? `<ul class="modal__list">${items.map((dish) => `<li>${escapeHtml(dish.name)} — ${dish.price} руб.</li>`).join('')}</ul>`
    : '<p>—</p>';

  openModal(`
    <h3 class="modal__title">Просмотр заказа</h3>
    <div class="modal__info">
      <p><strong>Номер заказа:</strong> ${escapeHtml(order.id)}</p>
      <p><strong>Дата оформления:</strong> ${formatDate(order.created_at)}</p>
      <p><strong>Имя:</strong> ${escapeHtml(order.full_name)}</p>
      <p><strong>Адрес доставки:</strong> ${escapeHtml(order.delivery_address)}</p>
      <p><strong>Время доставки:</strong> ${escapeHtml(formatDelivery(order))}</p>
      <p><strong>Телефон:</strong> ${escapeHtml(order.phone)}</p>
      <p><strong>Email:</strong> ${escapeHtml(order.email)}</p>
      <p><strong>Комментарий:</strong> ${escapeHtml(order.comment || '—')}</p>
      <p><strong>Состав заказа:</strong></p>
      ${composition}
      <p><strong>Стоимость:</strong> ${getOrderTotal(order)} руб.</p>
    </div>
    <div class="modal__actions">
      <button type="button" class="modal__button modal__button_primary" id="view-ok">Ок</button>
    </div>
  `);

  document.querySelector('#view-ok').addEventListener('click', closeModal);
}

function openEdit(order) {
  openModal(`
    <h3 class="modal__title">Редактирование заказа</h3>
    <form class="modal__form" id="edit-form" novalidate>
      <label for="edit-full-name">Имя</label>
      <input type="text" id="edit-full-name" name="full_name" value="${escapeHtml(order.full_name)}">

      <label for="edit-email">Email</label>
      <input type="email" id="edit-email" name="email" value="${escapeHtml(order.email)}">

      <label for="edit-phone">Номер телефона</label>
      <input type="tel" id="edit-phone" name="phone" value="${escapeHtml(order.phone)}">

      <label for="edit-address">Адрес доставки</label>
      <input type="text" id="edit-address" name="delivery_address" value="${escapeHtml(order.delivery_address)}">

      <p class="modal__label">Время доставки:</p>
      <label class="modal__choice"><input type="radio" name="delivery_type" value="now" ${order.delivery_type === 'now' ? 'checked' : ''}> Как можно скорее</label>
      <label class="modal__choice"><input type="radio" name="delivery_type" value="by_time" ${order.delivery_type === 'by_time' ? 'checked' : ''}> К указанному времени</label>

      <label for="edit-time">Укажите время доставки</label>
      <input type="time" id="edit-time" name="delivery_time" min="07:00" max="23:00" step="300" value="${escapeHtml(order.delivery_time || '')}">
      <p class="modal__note">Доступное время доставки с 7:00 до 23:00</p>

      <label for="edit-comment">Комментарий к заказу</label>
      <textarea id="edit-comment" name="comment" rows="3">${escapeHtml(order.comment || '')}</textarea>

      <div class="modal__actions">
        <button type="submit" class="modal__button modal__button_primary" id="edit-save">Сохранить</button>
        <button type="button" class="modal__button" id="edit-cancel">Отмена</button>
      </div>
    </form>
  `);

  const form = document.querySelector('#edit-form');
  const saveButton = document.querySelector('#edit-save');
  document.querySelector('#edit-cancel').addEventListener('click', closeModal);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const values = {
      full_name: form.elements.full_name.value.trim(),
      email: form.elements.email.value.trim(),
      phone: form.elements.phone.value.trim(),
      delivery_address: form.elements.delivery_address.value.trim(),
      delivery_type: form.elements.delivery_type.value,
      delivery_time: form.elements.delivery_time.value,
      comment: form.elements.comment.value.trim(),
    };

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

    saveButton.disabled = true;

    try {
      const state = await getOrdersState();
      const index = state.orders.findIndex((item) => String(item.id) === String(order.id));

      if (index === -1) {
        throw new Error('Заказ не найден');
      }

      const updatedOrder = state.orders[index];
      updatedOrder.full_name = values.full_name;
      updatedOrder.email = values.email;
      updatedOrder.phone = values.phone;
      updatedOrder.delivery_address = values.delivery_address;
      updatedOrder.delivery_type = values.delivery_type;
      updatedOrder.delivery_time = values.delivery_type === 'by_time' ? values.delivery_time.slice(0, 5) : '';
      updatedOrder.comment = values.comment;
      updatedOrder.updated_at = new Date().toISOString();

      await saveOrdersState(state);
      orders = state.orders;
      closeModal();
      showNotification('Заказ успешно изменён');
      renderOrders();
    } catch (error) {
      showNotification(error.message || 'Не удалось сохранить изменения. Попробуйте ещё раз.');
    } finally {
      saveButton.disabled = false;
    }
  });
}

function openDelete(order) {
  openModal(`
    <h3 class="modal__title">Удаление заказа</h3>
    <p class="modal__text">Вы уверены, что хотите удалить заказ?</p>
    <div class="modal__actions">
      <button type="button" class="modal__button modal__button_danger" id="delete-yes">Да</button>
      <button type="button" class="modal__button" id="delete-cancel">Отмена</button>
    </div>
  `);

  const yesButton = document.querySelector('#delete-yes');
  document.querySelector('#delete-cancel').addEventListener('click', closeModal);

  yesButton.addEventListener('click', async () => {
    yesButton.disabled = true;

    try {
      const state = await getOrdersState();
      const newOrders = state.orders.filter((item) => String(item.id) !== String(order.id));

      if (newOrders.length === state.orders.length) {
        throw new Error('Заказ не найден');
      }

      state.orders = newOrders;
      await saveOrdersState(state);
      orders = state.orders;
      closeModal();
      showNotification('Заказ успешно удалён');
      renderOrders();
    } catch (error) {
      yesButton.disabled = false;
      showNotification(error.message || 'Не удалось удалить заказ. Попробуйте ещё раз.');
    }
  });
}

tbody.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) {
    return;
  }

  const order = getOrderById(button.dataset.id);
  if (!order) {
    return;
  }

  if (button.dataset.action === 'view') {
    openView(order);
  } else if (button.dataset.action === 'edit') {
    openEdit(order);
  } else if (button.dataset.action === 'delete') {
    openDelete(order);
  }
});

async function init() {
  try {
    const loaded = await Promise.all([loadDishes(), getOrdersState()]);
    dishes = loaded[0];
    orders = loaded[1].orders;
    renderOrders();
  } catch (error) {
    showOrdersMessage('Не удалось загрузить заказы. Обновите страницу.');
    showNotification('Не удалось загрузить заказы. Обновите страницу.');
  }
}

init();
