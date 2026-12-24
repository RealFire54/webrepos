const API_KEY = '$2a$10$BCux8FL9eREPKxBhbky5fOWoHJYsK2si595upZhTYRVDDTBEpFqTe';
const DISHES_URL = 'https://api.jsonbin.io/v3/b/6b2d8e2920bef432c743f1af/latest';
const ORDERS_URL = 'https://api.jsonbin.io/v3/b/6b2d8e2a20bef432c743f1b0';
const STORAGE_KEY = 'lunchboxOrder';

const CATEGORIES = ['soup', 'main', 'salad', 'drink', 'dessert'];
const CATEGORY_TITLES = {
  soup: 'Суп',
  main: 'Главное блюдо',
  salad: 'Салат/стартер',
  drink: 'Напиток',
  dessert: 'Десерт',
};
const CATEGORY_FIELDS = {
  soup: 'soup_id',
  main: 'main_course_id',
  salad: 'salad_id',
  drink: 'drink_id',
  dessert: 'dessert_id',
};
const CHECKOUT_EMPTY_MESSAGES = {
  soup: 'Не выбран',
  main: 'Не выбрано',
  salad: 'Не выбран',
  drink: 'Не выбран',
  dessert: 'Не выбран',
};
const FILTER_OPTIONS = {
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
const COMBOS = [
  ['soup', 'main', 'salad', 'drink'],
  ['soup', 'main', 'drink'],
  ['soup', 'salad', 'drink'],
  ['main', 'salad', 'drink'],
  ['main', 'drink'],
];

// Выбранные блюда хранятся в localStorage только как массив ID
function getOrderIds() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.map(Number).filter((id) => Number.isInteger(id));
  } catch (error) {
    return [];
  }
}

function saveOrderIds(ids) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
}

function clearOrderIds() {
  localStorage.removeItem(STORAGE_KEY);
}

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

async function getOrdersState() {
  const response = await fetch(`${ORDERS_URL}/latest`, {
    headers: {
      'X-Master-Key': API_KEY,
    },
  });

  if (!response.ok) {
    throw new Error('Не удалось загрузить заказы');
  }

  const data = await response.json();
  const record = data.record || {};
  return {
    orders: Array.isArray(record.orders) ? record.orders : [],
    next_id: Number(record.next_id) || 1,
  };
}

async function saveOrdersState(state) {
  const response = await fetch(ORDERS_URL, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'X-Master-Key': API_KEY,
    },
    body: JSON.stringify(state),
  });

  if (!response.ok) {
    throw new Error('Не удалось сохранить заказы');
  }
}

function validateSelection(selected) {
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

function validateDeliveryTime(type, value) {
  if (type !== 'by_time') {
    return null;
  }
  if (!value) {
    return 'Укажите время доставки';
  }

  const parts = value.split(':');
  const hours = Number(parts[0]);
  const minutes = Number(parts[1]);
  const totalMinutes = hours * 60 + minutes;

  if (Number.isNaN(totalMinutes) || totalMinutes < 7 * 60 || totalMinutes > 23 * 60) {
    return 'Доступное время доставки с 7:00 до 23:00';
  }
  if (minutes % 5 !== 0) {
    return 'Выберите время с шагом 5 минут';
  }

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  if (totalMinutes < nowMinutes) {
    return 'Нельзя выбрать время раньше текущего';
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
