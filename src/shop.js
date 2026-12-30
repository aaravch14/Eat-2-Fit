export function today(date = new Date()) {
  const key = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Kolkata",
  }).format(date);
  return { key, day: new Date(key + "T00:00Z").getUTCDay() };
}

export function answer(question, menu) {
  const q = question.toLowerCase();
  const non = /non[ -]?veg|non[ -]?vegetarian|meat|nonveg/.test(q);
  const veg = /veg|vegetarian/.test(q.replace(/non[ -]?veg\w*/g, ""));
  const term = [
    "paneer",
    "chickpea",
    "chicken",
    "fish",
    "egg",
    "wrap",
    "salad",
    "omelette",
  ].find((x) => q.includes(x));
  if (/credit|cashback|discount|scratch/.test(q))
    return {
      text: "Reveal 10% off your first demo order. Earn 2% of the remaining total in credits, then redeem them in your next bag.",
    };
  if (
    !term &&
    !veg &&
    !non &&
    !/menu|available|today|dish|options|food|eat|meal|serve/.test(q)
  )
    return {
      text: "Ask me for today’s veg or non-veg dishes, a specific ingredient, or how credits work.",
    };
  const dishes = menu.filter(
    (d) =>
      (veg === non || d.veg === veg) &&
      (!term || d.name.toLowerCase().includes(term)),
  );
  return {
    text: dishes.length
      ? "Available today" +
        (non && !veg
          ? " (includes egg dishes)"
          : veg && !non
            ? " for vegetarians"
            : "") +
        " — tap a dish for details."
      : "No matching dishes today. Try “today’s menu”.",
    dishes,
  };
}

// Integer paise throughout, rounded once per reward.
export function bill(total, offer, balance, use) {
  const discount = offer ? Math.round(total * 0.1) : 0;
  const spent = use ? Math.min(balance, total - discount) : 0;
  const due = total - discount - spent;
  const earned = Math.round(due * 0.02);
  return { discount, spent, due, earned, balance: balance - spent + earned };
}
