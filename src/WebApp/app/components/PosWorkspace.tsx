"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type MenuItem = { id: string; name: string; category: string; price: number; isAvailable: boolean };
type CartLine = MenuItem & { quantity: number };
type OrderLine = { menuItemId: string; name: string; unitPrice: number; quantity: number; total: number };
type Order = { id: string; number: string; customerName: string; fulfillmentType: string; status: string; items: OrderLine[]; subtotal: number; tax: number; total: number; createdAt: string };
type View = "sell" | "orders" | "menu";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5100/api";
const money = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });
const foodMarks: Record<string, string> = { Burgers: "B", Chicken: "C", Sides: "S", Drinks: "D" };

export function PosWorkspace() {
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [cart, setCart] = useState<Record<string, CartLine>>({});
  const [view, setView] = useState<View>("sell");
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [fulfillmentType, setFulfillmentType] = useState("Dine in");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [servicesOnline, setServicesOnline] = useState(true);

  const loadData = async () => {
    try {
      const [menuResponse, ordersResponse] = await Promise.all([fetch(`${API_URL}/menu`, { cache: "no-store" }), fetch(`${API_URL}/orders`, { cache: "no-store" })]);
      if (!menuResponse.ok || !ordersResponse.ok) throw new Error("Services unavailable");
      setMenu(await menuResponse.json()); setOrders(await ordersResponse.json()); setServicesOnline(true);
    } catch { setServicesOnline(false); }
  };

  useEffect(() => { void loadData(); }, []);
  const categories = useMemo(() => ["All", ...Array.from(new Set(menu.map(item => item.category)))], [menu]);
  const filteredMenu = useMemo(() => menu.filter(item => (category === "All" || item.category === category) && item.name.toLowerCase().includes(query.toLowerCase())), [menu, category, query]);
  const cartLines = Object.values(cart);
  const subtotal = cartLines.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tax = subtotal * 0.12;
  const total = subtotal + tax;

  const addToCart = (item: MenuItem) => item.isAvailable && setCart(current => ({ ...current, [item.id]: { ...item, quantity: (current[item.id]?.quantity ?? 0) + 1 } }));
  const changeQuantity = (id: string, change: number) => setCart(current => {
    const next = { ...current }; const quantity = (next[id]?.quantity ?? 0) + change;
    if (quantity <= 0) delete next[id]; else next[id] = { ...next[id], quantity };
    return next;
  });

  const placeOrder = async () => {
    if (!cartLines.length) return; setBusy(true);
    try {
      const response = await fetch(`${API_URL}/orders`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ customerName, fulfillmentType, items: cartLines.map(item => ({ menuItemId: item.id, name: item.name, unitPrice: item.price, quantity: item.quantity })) }) });
      if (!response.ok) throw new Error(); const order: Order = await response.json();
      setCart({}); setCustomerName(""); showNotice(`${order.number} sent to the kitchen`); await loadData();
    } catch { showNotice("Order could not be placed. Check the local services."); } finally { setBusy(false); }
  };

  const showNotice = (message: string) => { setNotice(message); window.setTimeout(() => setNotice(""), 3400); };
  const updateStatus = async (order: Order) => {
    const nextStatus: Record<string, string> = { Preparing: "Ready", Ready: "Completed" }; const status = nextStatus[order.status]; if (!status) return;
    await fetch(`${API_URL}/orders/${order.id}/status`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) }); await loadData();
  };
  const saveMenuItem = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const target = event.currentTarget; const form = new FormData(target);
    const response = await fetch(`${API_URL}/menu`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: form.get("name"), category: form.get("category"), price: Number(form.get("price")), isAvailable: true }) });
    if (response.ok) { target.reset(); showNotice("Menu item added"); await loadData(); } else showNotice("Could not add the menu item");
  };
  const toggleAvailability = async (item: MenuItem) => { await fetch(`${API_URL}/menu/${item.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...item, isAvailable: !item.isAvailable }) }); await loadData(); };
  const deleteMenuItem = async (item: MenuItem) => { if (!window.confirm(`Remove ${item.name} from the menu?`)) return; await fetch(`${API_URL}/menu/${item.id}`, { method: "DELETE" }); await loadData(); };

  return <main className="app-shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark">Q</span><span><strong>QuickServe</strong><small>Point of sale</small></span></div>
      <nav aria-label="Primary navigation">
        <NavButton active={view === "sell"} label="New order" symbol="⌁" onClick={() => setView("sell")} />
        <NavButton active={view === "orders"} label="Orders" symbol="▤" count={orders.filter(order => order.status !== "Completed").length} onClick={() => setView("orders")} />
        <NavButton active={view === "menu"} label="Menu" symbol="◇" onClick={() => setView("menu")} />
      </nav>
      <div className="shift-card"><div className="avatar">RP</div><div><strong>Romar Piñon</strong><small>Cashier · Morning shift</small></div><span className="more">•••</span></div>
    </aside>

    <section className="workspace">
      <header className="topbar"><div><p className="eyebrow">Friday, 17 July</p><h1>{view === "sell" ? "Build an order" : view === "orders" ? "Order board" : "Menu management"}</h1></div><div className="top-actions"><span className={servicesOnline ? "status online" : "status offline"}><i />{servicesOnline ? "All systems ready" : "Services offline"}</span><button className="icon-button" onClick={() => void loadData()} aria-label="Refresh">↻</button></div></header>

      {view === "sell" && <div className="sell-layout">
        <section className="catalog">
          <label className="search"><span>⌕</span><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search the menu" /></label>
          <div className="category-row">{categories.map(name => <button key={name} className={category === name ? "chip active" : "chip"} onClick={() => setCategory(name)}>{name}</button>)}</div>
          <div className="section-heading"><div><h2>Menu</h2><p>{filteredMenu.length} items available</p></div><button className="text-button" onClick={() => setView("menu")}>Manage menu →</button></div>
          {!servicesOnline && <EmptyState title="Start the local services" detail="The interface is ready. Run the start script to load your menu and accept orders." />}
          <div className="menu-grid">{filteredMenu.map(item => <button key={item.id} className={`menu-card ${!item.isAvailable ? "unavailable" : ""}`} onClick={() => addToCart(item)}><div className={`food-mark mark-${item.category.toLowerCase()}`}>{foodMarks[item.category] ?? item.name[0]}</div><div className="menu-card-copy"><span className="category-label">{item.category}</span><h3>{item.name}</h3><div><strong>{money.format(item.price)}</strong><span className="add-mark">+</span></div></div>{!item.isAvailable && <span className="sold-out">Unavailable</span>}</button>)}</div>
        </section>
        <aside className="cart-panel">
          <div className="cart-title"><div><span>Current order</span><h2>{cartLines.length ? `${cartLines.reduce((n, line) => n + line.quantity, 0)} items` : "No items yet"}</h2></div><button onClick={() => setCart({})} disabled={!cartLines.length}>Clear</button></div>
          <div className="order-type">{["Dine in", "Takeaway", "Delivery"].map(type => <button key={type} className={fulfillmentType === type ? "active" : ""} onClick={() => setFulfillmentType(type)}>{type}</button>)}</div>
          <label className="customer-field"><span>Customer name <small>Optional</small></span><input value={customerName} onChange={event => setCustomerName(event.target.value)} placeholder="Walk-in guest" /></label>
          <div className="cart-lines">{!cartLines.length && <div className="empty-cart"><span>＋</span><h3>Your order is empty</h3><p>Select an item from the menu to get started.</p></div>}{cartLines.map(item => <div className="cart-line" key={item.id}><div className="mini-mark">{foodMarks[item.category] ?? item.name[0]}</div><div className="line-copy"><strong>{item.name}</strong><small>{money.format(item.price)}</small></div><div className="stepper"><button onClick={() => changeQuantity(item.id, -1)}>−</button><span>{item.quantity}</span><button onClick={() => changeQuantity(item.id, 1)}>+</button></div><strong>{money.format(item.price * item.quantity)}</strong></div>)}</div>
          <div className="totals"><div><span>Subtotal</span><strong>{money.format(subtotal)}</strong></div><div><span>VAT (12%)</span><strong>{money.format(tax)}</strong></div><div className="grand-total"><span>Total</span><strong>{money.format(total)}</strong></div></div>
          <button className="checkout" disabled={!cartLines.length || busy} onClick={placeOrder}><span>{busy ? "Sending order…" : "Place order"}</span><strong>{money.format(total)}</strong></button>
        </aside>
      </div>}

      {view === "orders" && <section className="page-content"><div className="metric-grid"><Metric label="Active orders" value={orders.filter(order => ["Preparing", "Ready"].includes(order.status)).length.toString()} note="Kitchen queue" /><Metric label="Completed today" value={orders.filter(order => order.status === "Completed").length.toString()} note="Closed orders" /><Metric label="Sales" value={money.format(orders.filter(order => order.status !== "Cancelled").reduce((sum, order) => sum + order.total, 0))} note="Recorded revenue" /></div><div className="table-card"><div className="table-heading"><div><h2>Recent orders</h2><p>Track preparation and handoff at a glance.</p></div><button className="secondary-button" onClick={() => setView("sell")}>＋ New order</button></div><div className="order-list">{orders.length === 0 ? <EmptyState title="No orders yet" detail="New orders will appear here as soon as they are placed." /> : orders.map(order => <article className="order-row" key={order.id}><div><strong>{order.number}</strong><small>{new Date(order.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</small></div><div><strong>{order.customerName}</strong><small>{order.fulfillmentType} · {order.items.reduce((sum, item) => sum + item.quantity, 0)} items</small></div><strong>{money.format(order.total)}</strong><span className={`order-status ${order.status.toLowerCase()}`}>{order.status}</span><button className="row-action" onClick={() => updateStatus(order)} disabled={!(["Preparing", "Ready"].includes(order.status))}>{order.status === "Preparing" ? "Mark ready" : order.status === "Ready" ? "Complete" : "Done"}</button></article>)}</div></div></section>}

      {view === "menu" && <section className="page-content menu-admin-layout"><form className="add-item-card" onSubmit={saveMenuItem}><span className="form-kicker">New menu item</span><h2>Add something delicious</h2><p>Create a sellable item. Change its availability at any time.</p><label>Item name<input name="name" required placeholder="e.g. Spicy Chicken Burger" /></label><label>Category<select name="category" defaultValue="Burgers"><option>Burgers</option><option>Chicken</option><option>Sides</option><option>Drinks</option><option>Desserts</option></select></label><label>Price<input name="price" type="number" min="1" step="0.01" required placeholder="0.00" /></label><button className="primary-button" type="submit">Add to menu</button></form><div className="table-card menu-table"><div className="table-heading"><div><h2>Your menu</h2><p>{menu.length} items across {categories.length - 1} categories</p></div></div><div className="admin-list">{menu.map(item => <article className="admin-row" key={item.id}><div className="mini-mark">{foodMarks[item.category] ?? item.name[0]}</div><div><strong>{item.name}</strong><small>{item.category}</small></div><strong>{money.format(item.price)}</strong><button className={`availability ${item.isAvailable ? "available" : ""}`} onClick={() => toggleAvailability(item)}><i />{item.isAvailable ? "Available" : "Hidden"}</button><button className="delete-button" onClick={() => deleteMenuItem(item)} aria-label={`Delete ${item.name}`}>×</button></article>)}</div></div></section>}
    </section>
    {notice && <div className="toast"><span>✓</span>{notice}</div>}
  </main>;
}

function NavButton({ active, label, symbol, count, onClick }: { active: boolean; label: string; symbol: string; count?: number; onClick: () => void }) { return <button className={active ? "nav-item active" : "nav-item"} onClick={onClick}><span>{symbol}</span>{label}{count !== undefined && <em>{count}</em>}</button>; }
function Metric({ label, value, note }: { label: string; value: string; note: string }) { return <article className="metric"><span>{label}</span><strong>{value}</strong><small>{note}</small></article>; }
function EmptyState({ title, detail }: { title: string; detail: string }) { return <div className="empty-state"><span>◇</span><h3>{title}</h3><p>{detail}</p></div>; }
