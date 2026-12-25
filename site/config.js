// The only file you should need to edit for everyday changes.
window.SITE_CONFIG = {
  // "/api" uses the local test server. When you deploy, paste the
  // Google Apps Script web app URL here (see README.md).
  apiUrl: "https://script.google.com/macros/s/AKfycbxO4rgyy85It-9hIbeQzKBHnWWhmN9wf6oREoT3tQNGSj0e1c3OiXf7kuadD7R6zr28/exec",

  // "wedding" adds the "About us" section. On localhost, preview with ?preview=wedding
  phase: "rsvp",

  dateText: "Sunday, 14th Feb 27",
  venue: "Simbliss Farm, Manesar - Gurgaon",
  // Replace with the exact "Share" link from Google Maps when you have it.
  mapUrl: "https://www.google.com/maps/search/?api=1&query=Simbliss+Farm+Manesar+Gurgaon",

  // The three photos on the pull-out card, top to bottom. Replace with your own.
  stripPhotos: ["photos/strip-snow.jpg", "photos/strip-mirror.jpg", "photos/strip-sofa.jpg"],

  // Music for the card. Put your own audio file at this path (see README.md).
  music: "audio/rick-roll_B9ZrDk1.mp3",

  // Sound that plays while the ticket prints.
  ticketSound: "audio/ive-got-a-golden-ticket.mp3",

  // GIFs from tenor.com: the number at the end of the GIF's link, and its width / height.
  gifs: {
    cover: { id: "20361192", ratio: 122 / 90 },               // pull-out card
    reveal: { id: "3331539172897907390", ratio: 83 / 90 },    // "throwing a wedding partyy"
    home: { id: "4424448896696217124", ratio: 1 },            // save the date
    prep: { id: "20662074", ratio: 1 },                       // under the RSVP button
    attend: { id: "9757066424697740304", ratio: 1 },          // "will you be there?"
    ticket: { id: "12325705622761936408", ratio: 220 / 234 }, // after the ticket
  },

  // "sub" is the smaller line in brackets under the title.
  agenda: [
    { day: "14 Feb", time: "12:30 pm onwards", title: "Meet and greet", doodle: "flower", sub: "funsies by the pool" },
    { day: "14 Feb", time: "1 – 3 pm", title: "Check-in + lunch", doodle: "arrow" },
    { day: "14 Feb", time: "4:30 – 6:30 pm", title: "Jaimala", doodle: "hearts", sub: "sunset & high tea" },
    { day: "14 Feb", time: "7:30 pm onwards", title: "Roasts and toasts party", doodle: "stars", sub: "sangeet & dinner" },
    { day: "15 Feb", time: "11 am – 12 pm", title: "Check-out", doodle: "love" },
  ],
  tidbits: [
    { photo: "photos/amsterdam.jpg", title: "Amsterdam", text: "19 November 2023. Write your story here." },
    { photo: "photos/doorway.jpg", title: "A doorway", text: "Write your story here." },
  ],
};
