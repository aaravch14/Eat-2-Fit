import React, { useState, useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { cafe, distance, shipping } from "./quote";
const rs = (n) => "₹" + (n / 100).toFixed(2);
export function MapPin({ pin, set }) {
  const ref = useRef(),
    map = useRef(),
    marker = useRef();
  const [msg, say] = useState("");
  useEffect(() => {
    const m = (map.current = L.map(ref.current).setView(cafe.pin, 12));
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '© <a href="https://openstreetmap.org/copyright">OpenStreetMap</a>',
    })
      .on("tileerror", () => say("Map tiles unavailable. Try device location."))
      .addTo(m);
    L.circle(cafe.pin, {
      radius: 10000,
      color: "#147753",
      fillOpacity: 0.07,
    }).addTo(m);
    L.circleMarker(cafe.pin, { color: "#16422e", fillOpacity: 1 })
      .addTo(m)
      .bindTooltip("Eat2Fit", { permanent: true });
    m.on("click", (e) => set([e.latlng.lat, e.latlng.lng]));
    requestAnimationFrame(() => {
      if (ref.current) m.invalidateSize();
    });
    return () => m.remove();
  }, []);
  useEffect(() => {
    if (pin) {
      marker.current?.remove();
      marker.current = L.circleMarker(pin, {
        color: "#ed6933",
        fillOpacity: 1,
      }).addTo(map.current);
      map.current.panTo(pin);
    }
  }, [pin]);
  return (
    <>
      <p>
        {cafe.name} · Tap your destination on the map. Map tiles load from
        OpenStreetMap.
      </p>
      <div ref={ref} style={{ height: 210, borderRadius: 18 }} />
      <button
        type="button"
        className="loc"
        onClick={() =>
          navigator.geolocation
            ? navigator.geolocation.getCurrentPosition(
                (p) => set([p.coords.latitude, p.coords.longitude]),
                () => say("Location unavailable. Tap the map instead."),
              )
            : say("Tap the map instead.")
        }
      >
        ◎ Use my location
      </button>{" "}
      {msg}
      {pin && (
        <b>
          {distance(pin).toFixed(2)} km straight line ·{" "}
          {distance(pin) <= 10 ? "In range" : "Outside 10 km"}
        </b>
      )}
    </>
  );
}
export function Checkout({ cost, place, count, back, bag }) {
  const [mode, choose] = useState("Dine-in"),
    [table, pick] = useState(""),
    [pin, set] = useState(null),
    [method, pay] = useState("Google Pay"),
    [busy, lock] = useState(false),
    [error, warn] = useState("");
  const delivery = mode === "Delivery",
    dine = mode === "Dine-in",
    km = distance(pin),
    valid = !delivery || km <= 10;
  const fee = delivery && valid ? shipping(cost.due + cost.spent, km) : 0;
  const minutes = 10 + 2 * count + (delivery ? 10 + Math.ceil(km * 3) : 0),
    due = cost.due + fee;
  const info = {
    service: dine
      ? "Table " + table
      : delivery
        ? "Delivery · " + km.toFixed(2) + " km"
        : mode,
    fee,
    due,
    minutes,
    method,
  };
  const gateway = import.meta.env.VITE_GATEWAY === "test";
  async function submit(e) {
    e.preventDefault();
    if (!valid || busy) return;
    if (!gateway) return place({ ...info, id: "DEMO-" + Date.now() });
    lock(true);
    try {
      const post = async (body) => {
        const res = await fetch("/api/payment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (!res.ok) throw Error();
        return res.json();
      };
      const data = await post({ bag, mode, pin: delivery ? pin : null, due });
      if (!window.Razorpay)
        await new Promise((ok, no) => {
          const s = document.createElement("script");
          s.src = "https://checkout.razorpay.com/v1/checkout.js";
          s.onload = ok;
          s.onerror = no;
          document.head.append(s);
        });
      new window.Razorpay({
        key: data.key,
        order_id: data.id,
        amount: due,
        currency: "INR",
        name: "Eat2Fit TEST",
        modal: { ondismiss: () => lock(false) },
        handler: async (result) => {
          try {
            const verified = await post({ id: data.id, proof: result, due });
            place({ ...info, ...verified });
          } catch {
            warn(
              "Could not verify payment. Check the gateway before retrying.",
            );
            lock(false);
          }
        },
      }).open();
    } catch {
      warn("Test gateway unavailable or price changed. Check your bag.");
      lock(false);
    }
  }
  return (
    <form className="checkout" onSubmit={submit}>
      <fieldset disabled={busy}>
        <div className="modes">
          {["Dine-in", "Takeaway", "Delivery"].map((x) => (
            <button
              type="button"
              aria-pressed={mode === x}
              key={x}
              onClick={() => choose(x)}
            >
              {x}
            </button>
          ))}
        </div>
        {dine && (
          <select required value={table} onChange={(e) => pick(e.target.value)}>
            <option value="">Select your table</option>
            {Array.from({ length: 20 }, (_, i) => (
              <option key={i} value={i + 1}>
                Table {i + 1}
              </option>
            ))}
          </select>
        )}
        {delivery && (
          <>
            <MapPin pin={pin} set={set} />
            <input
              required
              placeholder="Sample flat and street (demo only)"
              aria-label="Delivery address"
            />
            <p>
              Within 10 km · ₹49 delivery, free above ₹1,000 after discounts,
              before credits.
            </p>
          </>
        )}
        {valid && (
          <div className="eta">
            <strong>
              {minutes}–{minutes + 5} min
            </strong>
            <br />
            {dine
              ? "To your table"
              : delivery
                ? "Estimated arrival"
                : "Ready for pickup"}{" "}
            · after payment
          </div>
        )}
        {gateway ? (
          <p>
            Razorpay test checkout · choose an available method there. Demo
            credits and welcome vouchers are disabled.
          </p>
        ) : (
          <select
            aria-label="Demo payment method"
            value={method}
            onChange={(e) => pay(e.target.value)}
          >
            {["Google Pay", "PhonePe", "Paytm", "Credit / debit card"].map(
              (m) => (
                <option key={m}>{m}</option>
              ),
            )}
          </select>
        )}
        <p className="line">
          Food after credits <b>{rs(cost.due)}</b>
        </p>
        {delivery && valid && (
          <p className="line">
            Delivery <b>{rs(fee)}</b>
          </p>
        )}
        <p>Test only · No charge or food dispatch. Use sample details.</p>
        {error}
        <button className="primary" disabled={!valid || busy}>
          {valid ? "Test payment · " + rs(due) : "Select an in-range pin"}
        </button>
        <button type="button" className="loc" onClick={back}>
          Back to bag
        </button>
      </fieldset>
    </form>
  );
}
export function Receipt({ o }) {
  const text = [
    "Eat2Fit • TEST RECEIPT — no charge",
    o.id,
    o.date,
    o.service,
    ...o.lines,
    "Savings " + rs(o.discount),
    "Credits used " + rs(o.spent),
    "Delivery " + rs(o.fee),
    "Test total " + rs(o.due) + " • " + o.method,
    "Estimated " + o.minutes + "–" + (o.minutes + 5) + " minutes",
    "Credits earned " + rs(o.earned),
  ].join("\n");
  return (
    <details open>
      <summary>View receipt</summary>
      <pre style={{ whiteSpace: "pre-wrap", lineHeight: 1.7 }}>{text}</pre>
      <a
        download={o.id + ".txt"}
        href={"data:text/plain;charset=utf-8," + encodeURIComponent(text)}
      >
        Download bill ↓
      </a>
    </details>
  );
}
