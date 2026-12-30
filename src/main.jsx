import { Checkout, Receipt, MapPin } from "./Checkout";
import { cafe } from "./quote";
const gateway = import.meta.env.VITE_GATEWAY === "test";
import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Salad,
  ShoppingBag,
  Wallet,
  Heart,
  Plus,
  Minus,
  Search,
  X,
  TicketPercent,
  Leaf,
  Drumstick,
  Send,
  Check,
  MessageCircle,
  CalendarDays,
  ArrowUpRight,
  BadgeCheck,
  Utensils,
  ReceiptText,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import data from "./menu.json";
import { answer, bill, today } from "./shop";
import "./style.css";

const photos = import.meta.glob("./images/*.webp", {
  eager: true,
  import: "default",
});
const all = data.map((d) => ({
  ...d,
  photo: photos["./images/" + d.name + ".webp"],
}));
const money = (p) =>
  "₹" + (p / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const key = "eat2fit-v2";
const initial = { bag: {}, fav: [], credits: 0, orders: [], coupon: false };
function load() {
  try {
    return JSON.parse(localStorage.getItem(key)) || initial;
  } catch {
    return initial;
  }
}
function Scratch({ unlock }) {
  const ref = useRef(),
    seen = useRef(new Set());
  useEffect(() => {
    const c = ref.current.getContext("2d");
    c.fillStyle = "#b5c6be";
    c.fillRect(0, 0, 280, 190);
    c.fillStyle = "#164433";
    c.font = "bold 20px sans-serif";
    c.textAlign = "center";
    c.fillText("Scratch here", 140, 100);
    c.globalCompositeOperation = "destination-out";
  }, []);
  function rub(e) {
    if (!e.buttons && e.type !== "pointerdown") return;
    const el = ref.current,
      r = el.getBoundingClientRect(),
      x = ((e.clientX - r.left) * 280) / r.width,
      y = ((e.clientY - r.top) * 190) / r.height;
    if (x < 0 || x > 280 || y < 0 || y > 190) return;
    const c = el.getContext("2d");
    c.beginPath();
    c.arc(x, y, 24, 0, Math.PI * 2);
    c.fill();
    seen.current.add(Math.floor(x / 24) + 20 * Math.floor(y / 24));
    if (seen.current.size > 12) unlock();
  }
  return (
    <>
      <div className="scratch">
        <strong>10% OFF</strong>
        <canvas
          width="280"
          height="190"
          ref={ref}
          onPointerDown={rub}
          onPointerMove={rub}
        />
      </div>
      <button className="primary" onClick={unlock}>
        Reveal without scratching
      </button>
    </>
  );
}
function Offer({ unlock, claimed, done, close }) {
  const [stage, set] = useState("start");
  if (done)
    return (
      <p>
        The welcome offer has been used. You still earn 2% credits on every demo
        order.
      </p>
    );
  if (claimed)
    return (
      <div className="center">
        <h3>10% off unlocked!</h3>
        <QRCodeSVG value="EAT2FIT-WELCOME10" size={144} />
        <p>
          WELCOME10 · Automatically applied to your bag. This demo QR contains
          only the coupon code.
        </p>
        <button className="primary" onClick={close}>
          Back to menu
        </button>
      </div>
    );
  if (stage === "scratch") return <Scratch unlock={unlock} />;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        set("scratch");
      }}
    >
      <p>Scratch to reveal a guaranteed 10% off your first demo order.</p>
      <label>
        Mobile number (+91)
        <input
          autoComplete="off"
          placeholder="9000000000"
          type="tel"
          inputMode="numeric"
          pattern="[6-9][0-9]{9}"
          required
          maxLength="10"
          title="Enter a 10-digit Indian mobile number"
        />
      </label>
      <p className="muted">
        Demo only. Use 9000000000. No number is saved, sent or verified.
      </p>
      <button className="primary">Get scratch card</button>
    </form>
  );
}
function Chat({ menu, open }) {
  const [messages, set] = useState([]),
    end = useRef();
  useEffect(() => {
    end.current.scrollIntoView({ block: "nearest" });
  }, [messages]);
  function ask(q) {
    if (q.trim()) set([...messages, { q, ...answer(q, menu) }]);
  }
  return (
    <>
      <p>Hi! I’m Basil, your menu helper. What would you like today?</p>
      <div aria-live="polite">
        {messages.map(({ q, text, dishes }, i) => (
          <div key={i}>
            <p className="bubble">{q}</p>
            <p>{text}</p>
            {dishes?.map((d) => (
              <button
                key={d.name}
                className="line choice"
                onClick={() => open(d)}
              >
                {d.name}
                <b>₹{d.price}</b>
              </button>
            ))}
          </div>
        ))}
        <div ref={end} />
      </div>
      <div className="chatFoot">
        <div className="row">
          {["Veg", "Non-veg", "Today’s menu"].map((t) => (
            <button className="pill" key={t} onClick={() => ask(t)}>
              {t}
            </button>
          ))}
        </div>
        <form
          className="line"
          onSubmit={(e) => {
            e.preventDefault();
            ask(e.target.q.value);
            e.target.reset();
          }}
        >
          <input
            name="q"
            aria-label="Question"
            placeholder="Ask about the menu…"
            maxLength={180}
          />
          <button className="round" aria-label="Send">
            <Send size={19} />
          </button>
        </form>
      </div>
    </>
  );
}
function App() {
  const [user, save] = useState(load),
    [page, go] = useState("Menu"),
    [panel, show] = useState(""),
    [diet, filter] = useState("All dishes"),
    [search, type] = useState(""),
    [use, redeem] = useState(false),
    [now, tick] = useState(new Date());
  const dialog = useRef();
  const { bag, fav, credits, orders, coupon } = user;
  const { day, key: date } = today(now);
  const [pin, setPin] = useState(null);
  const menu = all
    .filter((d) => d.days.includes(day))
    .map((d) => ({ ...d, price: d.price * (day === 5 ? 0.5 : 1) }));
  const items = menu.filter((d) => bag[d.name]);
  const count = items.reduce((n, d) => n + bag[d.name], 0);
  const total = items.reduce((n, d) => n + bag[d.name] * d.price * 100, 0);
  const cost = bill(total, coupon && !gateway, credits, use && !gateway);
  const selected = typeof panel === "object" ? panel : null;
  const update = (patch) => save((u) => ({ ...u, ...patch }));
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(user));
    } catch {}
  }, [user]);
  useEffect(() => {
    const id = setInterval(() => tick(new Date()), 30000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (panel) {
      dialog.current.showModal();
      dialog.current.scrollTop = 0;
    } else dialog.current.close();
  }, [panel]);
  function change(d, n) {
    update({ bag: { ...bag, [d.name]: Math.max(0, (bag[d.name] || 0) + n) } });
  }
  function qty(d) {
    const num = bag[d.name];
    return num ? (
      <div className="qty">
        <button aria-label={"Remove " + d.name} onClick={() => change(d, -1)}>
          <Minus />
        </button>
        {num}
        <button aria-label={"Add " + d.name} onClick={() => change(d, 1)}>
          <Plus />
        </button>
      </div>
    ) : (
      <button
        className="add"
        aria-label={"Add " + d.name}
        onClick={() => change(d, 1)}
      >
        <Plus size={19} /> Add
      </button>
    );
  }
  function place(payment) {
    if (!items.length || today().key !== date) {
      tick(new Date());
      return;
    }
    const order = {
      date,
      details: items.map((d) => bag[d.name] + " × " + d.name).join(", "),
      ...cost,
      ...payment,
      lines: items.map(
        (d) =>
          bag[d.name] +
          " × " +
          d.name +
          " " +
          money(d.price * 100 * bag[d.name]) +
          (day === 5 ? " (50% off)" : ""),
      ),
    };
    update({
      orders: [order, ...orders],
      bag: {},
      credits: cost.balance,
      coupon: false,
    });
    redeem(false);
    show("Order complete");
  }
  function navigate(t) {
    go(t);
    filter("All dishes");
    type("");
    show("");
    window.scrollTo(0, 0);
  }
  const visible = menu.filter(
    (d) =>
      (page !== "Favourites" || fav.includes(d.name)) &&
      (diet === "All dishes" || d.veg === (diet === "Veg")) &&
      (d.name + " " + d.ingredients)
        .toLowerCase()
        .includes(search.toLowerCase().trim()),
  );
  return (
    <>
      <header>
        <div className="wrap line">
          <button className="brand" onClick={() => navigate("Menu")}>
            <Salad size={37} strokeWidth={2.3} />
            Eat<span>2</span>Fit
          </button>
          <nav>
            {["Menu", "Favourites", "Orders"].map((t) => (
              <button
                key={t}
                aria-current={page === t ? "page" : undefined}
                onClick={() => navigate(t)}
              >
                {t}
              </button>
            ))}
          </nav>
          <div className="row">
            <button className="wallet" onClick={() => show("My credits")}>
              <Wallet size={19} />
              {money(credits)}
            </button>
            <button className="bag" onClick={() => show("My bag")}>
              <ShoppingBag size={18} />
              <span>My bag</span>
              <b>{count}</b>
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        {page === "Menu" && (
          <section className="hero">
            <div className="pitch">
              <div className="eyebrow">
                <TicketPercent size={19} />
                {orders.length ? "MEMBER REWARDS" : "WELCOME OFFER"}
              </div>
              <h1>
                Fresh bites.
                <br />
                <em>Big rewards.</em>
              </h1>
              <p>
                {orders.length
                  ? "Earn 2% in credits on every order."
                  : "Get 10% off your first order + earn 2% in credits."}
              </p>
              <button
                className="lime"
                onClick={() =>
                  show(orders.length ? "My credits" : "Welcome offer")
                }
              >
                {orders.length
                  ? "View credits"
                  : coupon
                    ? "View my coupon"
                    : "Scratch & save"}{" "}
                <ArrowUpRight size={19} />
              </button>
            </div>
            <div className="bowl">
              <img src={all[0].photo} alt="Fresh salad bowl" />
            </div>
            <svg
              className="art"
              viewBox="0 0 200 260"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="4"
              aria-hidden="true"
            >
              <path d="M52 39l-16-16m40 11L72 6M41 59l-29-5M174 189q-12 18-44 19 33 1 34 33 2-31 30-35-24-1-20-17Z" />
            </svg>
            <div className="seal">
              <span>2%</span> CREDITS
            </div>
          </section>
        )}
        <div className="perks">
          <b>
            {day === 5
              ? "Today · Half price on every dish"
              : "Friday special · 50% off all dishes"}
          </b>
          <button onClick={() => show("Find us")}>⌖ Map & contact ↗</button>
        </div>
        {page === "Orders" ? (
          <>
            <h2>My orders</h2>
            <p>Test orders saved on this browser.</p>
            {!orders.length && (
              <button className="pill" onClick={() => navigate("Menu")}>
                Browse today’s menu
              </button>
            )}
            {orders.map((o, i) => (
              <div className="record" key={i}>
                <b>
                  {o.date} · {money(o.due)}
                </b>
                <p>{o.details}</p>Earned {money(o.earned)} · Used{" "}
                {money(o.spent)}
                {o.id && <Receipt o={o} />}
              </div>
            ))}
          </>
        ) : (
          <>
            <div className="line headline">
              <h2>{page === "Menu" ? "Today’s menu" : page}</h2>
              <div className="date">
                <CalendarDays size={17} />
                {now.toLocaleDateString("en-IN", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                  timeZone: "Asia/Kolkata",
                })}
              </div>
            </div>
            <div className="line filters">
              <div className="row">
                {["All dishes", "Veg", "Non-veg"].map((t, i) => {
                  const Icon = [Utensils, Leaf, Drumstick][i];
                  return (
                    <button
                      key={t}
                      className="pill"
                      aria-pressed={diet === t}
                      onClick={() => filter(t)}
                    >
                      <Icon size={16} />
                      {t}
                    </button>
                  );
                })}
              </div>
              <label className="search">
                <Search size={19} />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => type(e.target.value)}
                  placeholder="Search dishes or ingredients"
                  aria-label="Search menu"
                />
              </label>
            </div>
            <div className="grid">
              {visible.map((d) => (
                <article key={d.name}>
                  <button
                    className="photo"
                    onClick={() => show(d)}
                    aria-label={"View " + d.name}
                  >
                    <img src={d.photo} alt="" />
                  </button>
                  <button
                    aria-label={"Favourite " + d.name}
                    className="heart"
                    aria-pressed={fav.includes(d.name)}
                    onClick={() =>
                      update({
                        fav: fav.includes(d.name)
                          ? fav.filter((x) => x !== d.name)
                          : [...fav, d.name],
                      })
                    }
                  >
                    <Heart size={19} />
                  </button>
                  <div className="info">
                    <button className="dish" onClick={() => show(d)}>
                      <i
                        className={d.veg ? "veg" : "meat"}
                        aria-label={d.veg ? "Vegetarian" : "Non-vegetarian"}
                      />
                      {d.name}
                    </button>
                    <div className="muted">
                      {d.kcal} kcal &nbsp; · &nbsp; {d.macros[0]}g protein
                    </div>
                    <div className="line">
                      <strong>₹{d.price}</strong>
                      {qty(d)}
                    </div>
                  </div>
                </article>
              ))}
            </div>
            {!visible.length && (
              <p>
                {page === "Favourites" && !fav.length
                  ? "Tap a heart on the menu to save a favourite."
                  : "No dishes match your filters."}{" "}
                <button onClick={() => navigate("Menu")}>
                  Show all dishes
                </button>
              </p>
            )}
          </>
        )}
        <footer>
          Eat2Fit · Demo café · Photos are illustrative. Check ingredients with
          the kitchen before ordering.
        </footer>
      </main>
      <button className="bot" onClick={() => show("Ask Basil")}>
        <MessageCircle size={23} />
        Ask Basil
      </button>
      <dialog
        ref={dialog}
        onCancel={() => show("")}
        onClick={(e) => {
          if (e.target === dialog.current) show("");
        }}
      >
        <div className="inside">
          <div className="line top">
            <h3>{selected?.name || panel}</h3>
            <button aria-label="Close" onClick={() => show("")}>
              <X />
            </button>
          </div>
          {selected && (
            <>
              <img className="detail" src={selected.photo} alt="" />
              <h4>
                {selected.veg ? "Vegetarian" : "Non-vegetarian"} ·{" "}
                {selected.kcal} kcal
              </h4>
              <p>{selected.ingredients}</p>
              <div className="nutrition">
                {selected.macros.map((v, i) => (
                  <div key={i}>
                    <b>{v}g</b>
                    {["Protein", "Carbs", "Fat", "Fibre"][i]}
                  </div>
                ))}
              </div>
              <div className="line">
                <strong>₹{selected.price}</strong>
                {qty(selected)}
              </div>
              <button className="primary" onClick={() => show("My bag")}>
                View bag ({count})
              </button>
            </>
          )}
          {panel === "Welcome offer" && (
            <Offer
              done={orders.length > 0}
              claimed={coupon}
              unlock={() => update({ coupon: true })}
              close={() => show("")}
            />
          )}
          {panel === "Ask Basil" && <Chat menu={menu} open={show} />}
          {panel === "My credits" && (
            <>
              <h2>{money(credits)}</h2>
              <p>
                Earn 2% on your demo order total after discounts. Apply your
                balance in the bag next time. Credits stay in this browser and
                have no cash value.
              </p>
              <button className="primary" onClick={() => navigate("Orders")}>
                See order history
              </button>
            </>
          )}
          {panel === "Find us" && (
            <>
              <MapPin pin={pin} set={set} />
              <p>
                {cafe.phone ? (
                  <a href={"tel:" + cafe.phone}>Call café · {cafe.phone}</a>
                ) : (
                  "Café · +91 00000 00000 (placeholder only)"
                )}
              </p>
            </>
          )}
          {panel === "Checkout" && (
            <Checkout
              cost={cost}
              count={count}
              place={place}
              bag={bag}
              back={() => show("My bag")}
            />
          )}
          {panel === "My bag" &&
            (!count ? (
              <>
                <p>Your bag is empty.</p>
                <button className="primary" onClick={() => navigate("Menu")}>
                  Browse menu
                </button>
              </>
            ) : (
              <>
                {items.map((d) => (
                  <div key={d.name} className="line entry">
                    <img src={d.photo} alt="" />
                    <div>
                      {d.name}
                      <br />
                      <b>₹{bag[d.name] * d.price}</b>
                    </div>
                    {qty(d)}
                  </div>
                ))}
                {!gateway && !orders.length && !coupon && (
                  <button
                    className="pill"
                    onClick={() => show("Welcome offer")}
                  >
                    <TicketPercent /> Get 10% off
                  </button>
                )}
                <p className="line">
                  Subtotal <b>{money(total)}</b>
                </p>
                {!gateway && coupon && (
                  <p className="line">
                    WELCOME10 <b>−{money(cost.discount)}</b>
                  </p>
                )}
                {!gateway && credits > 0 && (
                  <label className="row">
                    <input
                      type="checkbox"
                      checked={use}
                      onChange={(e) => redeem(e.target.checked)}
                    />
                    Use {money(Math.min(credits, total - cost.discount))}{" "}
                    credits
                  </label>
                )}
                <h3 className="line">
                  Total <span>{money(cost.due)}</span>
                </h3>
                <p>Earn {money(cost.earned)} in credits on this order.</p>
                <p className="muted">
                  Simulation only. No payment or food delivery.
                </p>
                <button className="primary" onClick={() => show("Checkout")}>
                  Continue to checkout
                </button>
              </>
            ))}
          {panel === "Order complete" && (
            <>
              <Receipt o={orders[0]} />
              <p>
                Demo order recorded. You earned {money(orders[0].earned)} in
                credits.
              </p>
              <button className="primary" onClick={() => navigate("Orders")}>
                View orders
              </button>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
