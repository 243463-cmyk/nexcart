import { ClipboardList, Eye, EyeOff, PackagePlus, Save, ShoppingBag, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { adminHeaders, api } from './api';
import type { Order, OrderStatus, Product } from './types';

type ProductForm = Omit<Product, '_id'>;

const emptyProduct: ProductForm = {
  name: '',
  description: '',
  price: 0,
  stock: 0,
  category: '',
  imageUrl: '',
  isActive: true,
};

export function App() {
  const [tab, setTab] = useState<'shop' | 'products' | 'orders'>('shop');
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [productForm, setProductForm] = useState<ProductForm>(emptyProduct);
  const [stockDrafts, setStockDrafts] = useState<Record<string, number>>({});
  const [cart, setCart] = useState<Record<string, number>>({});
  const [message, setMessage] = useState('');

  const cartTotal = useMemo(() => {
    return products.reduce((sum, product) => sum + (cart[product._id] || 0) * product.price, 0);
  }, [cart, products]);

  async function loadProducts() {
    const response = await api.get<Product[]>('/products/admin', { headers: adminHeaders() });
    setProducts(response.data);
    setStockDrafts(Object.fromEntries(response.data.map((product) => [product._id, product.stock])));
  }

  async function loadOrders() {
    const response = await api.get<Order[]>('/orders', { headers: adminHeaders() });
    setOrders(response.data);
  }

  useEffect(() => {
    loadProducts().catch(() => setMessage('Backend is not connected yet.'));
    loadOrders().catch(() => undefined);
  }, []);

  async function createProduct(event: React.FormEvent) {
    event.preventDefault();
    await api.post('/products', productForm, { headers: adminHeaders() });
    setProductForm(emptyProduct);
    setMessage('Product added.');
    await loadProducts();
  }

  async function deleteProduct(id: string) {
    await api.delete(`/products/${id}`, { headers: adminHeaders() });
    setMessage('Product deleted.');
    await loadProducts();
  }

  async function updateProductStock(product: Product) {
    const nextStock = Math.max(0, Number(stockDrafts[product._id] ?? product.stock));

    await api.patch(`/products/${product._id}`, { stock: nextStock }, { headers: adminHeaders() });
    setMessage(`${product.name} quantity updated.`);
    await loadProducts();
  }

  async function toggleProductVisibility(product: Product) {
    await api.patch(`/products/${product._id}`, { isActive: !product.isActive }, { headers: adminHeaders() });
    setMessage(`${product.name} is now ${product.isActive ? 'hidden from' : 'shown on'} the storefront.`);
    await loadProducts();
  }

  async function updateOrderStatus(orderId: string, status: OrderStatus) {
    await api.patch(`/orders/${orderId}/status`, { status }, { headers: adminHeaders() });
    await loadOrders();
  }

  async function placeOrder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const items = Object.entries(cart)
      .filter(([, quantity]) => quantity > 0)
      .map(([productId, quantity]) => ({ productId, quantity }));

    if (items.length === 0) {
      setMessage('Add at least one item to cart.');
      return;
    }

    await api.post('/orders', {
      customerName: formData.get('customerName'),
      customerEmail: formData.get('customerEmail'),
      shippingAddress: formData.get('shippingAddress'),
      items,
    });

    setCart({});
    setMessage('Order placed.');
    event.currentTarget.reset();
    await Promise.all([loadProducts(), loadOrders()]);
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand">NexCart</div>
        <button className={tab === 'shop' ? 'active' : ''} onClick={() => setTab('shop')}>
          <ShoppingBag size={18} />
          Shop
        </button>
        <button className={tab === 'products' ? 'active' : ''} onClick={() => setTab('products')}>
          <PackagePlus size={18} />
          Products
        </button>
        <button className={tab === 'orders' ? 'active' : ''} onClick={() => setTab('orders')}>
          <ClipboardList size={18} />
          Orders
        </button>
      </aside>

      <section className="content">
        <header className="topbar">
          <div>
            <p className="eyebrow">E-commerce dashboard</p>
            <h1>{tab === 'shop' ? 'Storefront' : tab === 'products' ? 'Product Management' : 'Order Management'}</h1>
          </div>
          {message && <span className="notice">{message}</span>}
        </header>

        {tab === 'shop' && (
          <section className="two-column">
            <div className="product-grid">
              {products
                .filter((product) => product.isActive)
                .map((product) => (
                  <article className="product-card" key={product._id}>
                    <img src={product.imageUrl} alt={product.name} />
                    <div>
                      <p className="category">{product.category}</p>
                      <h2>{product.name}</h2>
                      <p>{product.description}</p>
                    </div>
                    <footer>
                      <strong>${product.price.toFixed(2)}</strong>
                      <button
                        onClick={() => setCart((current) => ({ ...current, [product._id]: (current[product._id] || 0) + 1 }))}
                        disabled={product.stock === 0}
                      >
                        Add
                      </button>
                    </footer>
                  </article>
                ))}
            </div>

            <form className="panel" onSubmit={placeOrder}>
              <h2>Checkout</h2>
              <input name="customerName" placeholder="Customer name" required />
              <input name="customerEmail" type="email" placeholder="Email" required />
              <textarea name="shippingAddress" placeholder="Shipping address" required />
              <div className="cart-list">
                {products
                  .filter((product) => cart[product._id])
                  .map((product) => (
                    <div key={product._id}>
                      <span>{product.name}</span>
                      <strong>x{cart[product._id]}</strong>
                    </div>
                  ))}
              </div>
              <div className="total">
                <span>Total</span>
                <strong>${cartTotal.toFixed(2)}</strong>
              </div>
              <button type="submit">Place Order</button>
            </form>
          </section>
        )}

        {tab === 'products' && (
          <section className="two-column">
            <form className="panel" onSubmit={createProduct}>
              <h2>Add Product</h2>
              <input placeholder="Name" value={productForm.name} onChange={(event) => setProductForm({ ...productForm, name: event.target.value })} required />
              <input placeholder="Category" value={productForm.category} onChange={(event) => setProductForm({ ...productForm, category: event.target.value })} required />
              <input placeholder="Image URL" value={productForm.imageUrl} onChange={(event) => setProductForm({ ...productForm, imageUrl: event.target.value })} required />
              <textarea placeholder="Description" value={productForm.description} onChange={(event) => setProductForm({ ...productForm, description: event.target.value })} required />
              <input type="number" min="0" placeholder="Price" value={productForm.price} onChange={(event) => setProductForm({ ...productForm, price: Number(event.target.value) })} required />
              <input type="number" min="0" placeholder="Stock" value={productForm.stock} onChange={(event) => setProductForm({ ...productForm, stock: Number(event.target.value) })} required />
              <label className="check-row">
                <input type="checkbox" checked={productForm.isActive} onChange={(event) => setProductForm({ ...productForm, isActive: event.target.checked })} />
                Active product
              </label>
              <button type="submit">Save Product</button>
            </form>

            <div className="table-panel">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Shown in frontend</th>
                    <th>Price</th>
                    <th>Quantity</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => (
                    <tr key={product._id}>
                      <td>
                        <div className="product-cell">
                          <img src={product.imageUrl} alt="" />
                          <div>
                            <strong>{product.name}</strong>
                            <span>{product.category}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={product.isActive ? 'status visible' : 'status hidden'}>{product.isActive ? 'Shown' : 'Hidden'}</span>
                      </td>
                      <td>${product.price.toFixed(2)}</td>
                      <td>
                        <div className="quantity-control">
                          <input
                            aria-label={`${product.name} quantity`}
                            type="number"
                            min="0"
                            value={stockDrafts[product._id] ?? product.stock}
                            onChange={(event) =>
                              setStockDrafts((current) => ({
                                ...current,
                                [product._id]: Number(event.target.value),
                              }))
                            }
                          />
                          <button type="button" className="icon-button" title="Save quantity" onClick={() => updateProductStock(product)}>
                            <Save size={16} />
                          </button>
                        </div>
                      </td>
                      <td>
                        <div className="row-actions">
                          <button type="button" className="secondary" onClick={() => toggleProductVisibility(product)}>
                            {product.isActive ? <EyeOff size={16} /> : <Eye size={16} />}
                            {product.isActive ? 'Hide' : 'Show'}
                          </button>
                          <button type="button" className="danger" onClick={() => deleteProduct(product._id)}>
                            <Trash2 size={16} />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {products.length === 0 && (
                    <tr>
                      <td colSpan={5} className="empty-state">
                        No products yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {tab === 'orders' && (
          <div className="orders-list">
            {orders.map((order) => (
              <article className="order-card" key={order._id}>
                <div>
                  <h2>{order.customerName}</h2>
                  <p>{order.customerEmail}</p>
                  <p>{order.shippingAddress}</p>
                </div>
                <div>
                  {order.items.map((item) => (
                    <p key={`${order._id}-${item.productId}`}>
                      {item.name} x{item.quantity}
                    </p>
                  ))}
                </div>
                <strong>${order.totalAmount.toFixed(2)}</strong>
                <select value={order.status} onChange={(event) => updateOrderStatus(order._id, event.target.value as OrderStatus)}>
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="shipped">Shipped</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
