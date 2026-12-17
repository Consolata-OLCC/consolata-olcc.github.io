// Every pickup day and Mass, in order, in Nairobi time.
window.pickupSlots = () => window.SHOP.pickupDays.flatMap(day => {
  const noon = new Date(`${day}T12:00:00Z`), n = noon.getUTCDay();
  const name = noon.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).replace(",", "");
  return window.SHOP.masses[n === 0 ? "sunday" : n === 6 ? "saturday" : "weekday"].map(label => {
    const [, h, m, half] = label.match(/(\d+):(\d+) (AM|PM)/);
    const hour = String(h % 12 + (half === "PM" ? 12 : 0)).padStart(2, "0");
    return { at: new Date(`${day}T${hour}:${m}:00+03:00`), mass: `${label} Mass`, day: name };
  });
});
