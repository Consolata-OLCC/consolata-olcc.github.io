// Everything that changes about the shop lives here.
window.SHOP = {
  preview: false,           // true shows the "preview" strip
  whatsapp: "254717197752", // receives the orders; anyone using the site can see it
  apiUrl: "https://script.google.com/macros/s/AKfycbzB0ijnChhIKJnBqL5W8k-h46704Q_0m9caLm6dF1KwrMr4AvJxLueKW4Qsc6XZau-yjQ/exec", // the order sheet
  currency: "KSh",
  // Keep the days and Mass times the same as in Code.gs.
  pickupDays: ["2026-12-18", "2026-12-19", "2026-12-20", "2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24"],
  masses: { weekday: ["1:00 PM", "5:30 PM"], saturday: ["5:00 PM"], sunday: ["7:00 AM", "9:00 AM", "11:00 AM", "1:00 PM", "5:00 PM"] },
  cards: [
    {
      id: "manger-a5",
      name: "The Manger",
      size: "A5",
      widthMm: 148,
      heightMm: 210,
      folder: "images/manger-a5",
      pages: 4,             // 4 = folds open (front, inside left, inside right, back); 2 = front and back
      about: "The Holy Family under the star, with a verse from 2 Corinthians inside and a blank page for your own message.",
      price: 200,
      stock: 20             // replaced by the order sheet
    },
    {
      id: "holy-family-heart-a5",
      name: "Holy Family Heart",
      size: "A5",
      widthMm: 148,
      heightMm: 210,
      folder: "images/holy-family-heart-a5",
      pages: 4,
      about: "Mary, Joseph and the baby Jesus held in one heart, with a verse from Luke 2 inside and a blank page for your own message.",
      price: 150,
      stock: 20             // replaced by the order sheet
    },
    {
      id: "christmas-friends-a6",
      name: "Christmas Friends",
      size: "A6",
      widthMm: 105,
      heightMm: 148,
      folder: "images/christmas-friends-a6",
      pages: 2,
      about: "A Christmas tree, Santa, a reindeer and a snowman for the children, with a verse from Isaiah 9 on the back.",
      price: 100,
      stock: 20             // replaced by the order sheet
    },
    {
      id: "holly-nativity-a6",
      name: "Holly and Nativity",
      size: "A6",
      widthMm: 105,
      heightMm: 148,
      folder: "images/holly-nativity-a6",
      pages: 2,
      about: "A Christmas wish with holly and the Holy Family, space to sign your name, and a verse from 1 Thessalonians 5 on the back.",
      price: 100,
      stock: 20             // replaced by the order sheet
    },
    {
      id: "crimson-gold-dl",
      name: "Crimson and Gold",
      size: "DL",
      widthMm: 99,
      heightMm: 210,
      folder: "images/crimson-gold-dl",
      pages: 2,
      about: "A tall, slim card with golden baubles on deep red, and a verse from Luke 2 on the back.",
      price: 100,
      stock: 20             // replaced by the order sheet
    }
  ]
};
