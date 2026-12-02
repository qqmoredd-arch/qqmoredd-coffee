(() => {
  const storageKey = 'kultura-cart';
  const products = Array.from(document.querySelectorAll('#menu-grid .menu-card')).map(card => {
    const button = card.querySelector('button');
    const name = card.querySelector('h3').textContent.trim();
    const price = Number(card.querySelector('h3').nextElementSibling.textContent.replace(/[^0-9]/g, ''));
    const control = document.createElement('div');
    control.className = 'mt-auto';
    button.replaceWith(control);
    return { name, price, button, control };
  });

  let cart = {};
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
    for (const product of products) {
      if (Number.isSafeInteger(saved[product.name]) && saved[product.name] > 0) {
        cart[product.name] = saved[product.name];
      }
    }
  } catch (_) {
    // Storage may be unavailable, or contain invalid data.
  }

  const dialog = document.createElement('dialog');
  dialog.className = 'cart-dialog';
  dialog.setAttribute('aria-labelledby', 'cart-title');
  dialog.innerHTML = '<div class="cart-header"><h2 id="cart-title">Корзина</h2><button type="button" class="cart-close" aria-label="Закрыть корзину"><span class="material-symbols-outlined" aria-hidden="true">close</span></button></div><div class="cart-items"></div><div class="cart-footer"><span>Итого</span><span class="cart-total"></span></div><div class="cart-actions"><button type="button" class="booking-email" id="cart-booking">К бронированию столика</button></div>';
  document.body.appendChild(dialog);
  dialog.querySelector('.cart-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.querySelector('#cart-booking').addEventListener('click', () => {
    dialog.close();
    document.getElementById('booking-section').scrollIntoView({ behavior: 'smooth' });
  });
  const form = document.getElementById('bookingForm');
  form.addEventListener('input', () => { document.getElementById('bookingSuccessMsg').hidden = true; });
  form.addEventListener('click', event => {
    if (event.target.closest('.guest-btn')) document.getElementById('bookingSuccessMsg').hidden = true;
  });

  function changeQuantity(product, delta) {
    const quantity = (cart[product.name] || 0) + delta;
    if (quantity > 0) cart[product.name] = quantity;
    else delete cart[product.name];
    try { localStorage.setItem(storageKey, JSON.stringify(cart)); } catch (_) {}
    document.getElementById('bookingSuccessMsg').hidden = true;
    render();
  }

  function quantityControl(product) {
    const control = document.createElement('div');
    control.className = 'quantity-control';
    const minus = document.createElement('button');
    minus.type = 'button';
    minus.setAttribute('aria-label', `Уменьшить количество: ${product.name}`);
    minus.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true">remove</span>';
    minus.addEventListener('click', () => changeQuantity(product, -1));
    const count = document.createElement('output');
    count.textContent = cart[product.name];
    count.setAttribute('aria-label', `Количество: ${product.name}`);
    const plus = document.createElement('button');
    plus.type = 'button';
    plus.setAttribute('aria-label', `Увеличить количество: ${product.name}`);
    plus.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true">add</span>';
    plus.addEventListener('click', () => changeQuantity(product, 1));
    control.append(minus, count, plus);
    return control;
  }

  function render() {
    let count = 0;
    let total = 0;
    const items = dialog.querySelector('.cart-items');
    items.replaceChildren();
    for (const product of products) {
      const quantity = cart[product.name] || 0;
      product.control.replaceChildren();
      if (!quantity) {
        product.button.removeAttribute('onclick');
        product.button.onclick = () => changeQuantity(product, 1);
        product.control.appendChild(product.button);
        continue;
      }
      product.control.appendChild(quantityControl(product));
      count += quantity;
      total += quantity * product.price;
      const row = document.createElement('div');
      row.className = 'cart-item';
      const details = document.createElement('div');
      const name = document.createElement('h3');
      name.textContent = product.name;
      const price = document.createElement('p');
      price.textContent = `${product.price} ₽ / шт.  ·  ${quantity * product.price} ₽`;
      details.append(name, price);
      row.append(details, quantityControl(product));
      items.appendChild(row);
    }
    if (!count) {
      const empty = document.createElement('p');
      empty.className = 'cart-empty';
      empty.textContent = 'Корзина пока пуста';
      items.appendChild(empty);
    }
    const badge = document.getElementById('cart-count');
    badge.textContent = count;
    badge.hidden = count === 0;
    document.getElementById('cart-button').setAttribute('aria-label', `Корзина, товаров: ${count}`);
    dialog.querySelector('.cart-total').textContent = `${total} ₽`;
    const summary = document.getElementById('booking-order');
    summary.replaceChildren();
    const heading = document.createElement('strong');
    heading.textContent = 'Предзаказ к столику';
    const text = document.createElement('p');
    text.textContent = count ? `${count} шт. / ${total} ₽` : 'Корзина пуста';
    const edit = document.createElement('button');
    edit.type = 'button';
    edit.textContent = count ? 'Изменить корзину' : 'Открыть корзину';
    edit.addEventListener('click', window.showCart);
    summary.append(heading, text, edit);
  }

  window.getBookingOrder = () => {
    const selected = products.filter(product => cart[product.name]);
    if (!selected.length) return 'Предзаказ: без позиций';
    const lines = selected.map(product => `${product.name}: ${cart[product.name]} шт. x ${product.price} ₽ = ${cart[product.name] * product.price} ₽`);
    const total = selected.reduce((sum, product) => sum + cart[product.name] * product.price, 0);
    return ['Предзаказ:', ...lines, `Итого: ${total} ₽`].join('\n');
  };
  window.showCart = () => { render(); dialog.showModal(); };
  render();
})();
