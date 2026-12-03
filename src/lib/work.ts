// The projects. Each line is either Hamdaan's own description of what he
// built or something a visitor can check on the live page.

export type Shot = { name: string; alt: string; w: number; h: number; widths: number[]; caption?: string };
export type Project = {
  slug: string;
  name: string;
  title: string; // for search results
  line: string;
  relation: string;
  ground: string; // plate colour
  groundInk: string;
  url?: string;
  urlLabel?: string;
  problem: string;
  built: string[];
  today: string;
  check: string;
  shots: Shot[];
  // two more screens that travel with it on the spiral; null is a drawn form
  ribbon: ({ name: string; w: number } | null)[];
  ask: string;
};

const phone = (name: string, alt: string, caption?: string): Shot => ({
  name,
  alt,
  caption,
  w: 1170,
  h: 2532,
  widths: [420, 840],
});
const desk = (name: string, alt: string, caption?: string): Shot => ({
  name,
  alt,
  caption,
  w: 2160,
  h: 1350,
  widths: [900, 1800],
});

export const PROJECTS: Project[] = [
  {
    slug: "bochi-croffle",
    name: "Bochi Croffle",
    title: "Bochi Croffle, a café website and game in Cape Town",
    line: "The site and weekly game for my own café in Crawford.",
    relation: "My own café. I run it with my two brothers.",
    ground: "#7d1b1e",
    groundInk: "#fff4ea",
    url: "https://bochinsh.com",
    urlLabel: "Open bochinsh.com",
    problem:
      "A menu page tells people what you sell, but it gives them no reason to come back. I wanted one for my own café.",
    built: [
      "The menu, with every price in rands.",
      "An order page that sends people to Uber Eats, WhatsApp or the phone.",
      "Event bookings that start in WhatsApp.",
      "Croffle Tower, a one-tap game with a weekly leaderboard.",
    ],
    today:
      "The leaderboard resets every week and the top three win something real: a croffle, a boba or a coffee.",
    check: "Open it on your phone and play one round of Croffle Tower.",
    shots: [
      {
        name: "bochi-tower",
        alt: "Croffle Tower: a swinging croffle above a stack of four, score 92",
        w: 1068,
        h: 1791,
        widths: [420, 840],
        caption: "Croffle Tower. One tap drops the croffle.",
      },
      phone("bochi-home", "Bochi home page with its logo and buttons for menu, visit and order", "Home, with today's opening hours."),
      phone("bochi-menu", "Bochi menu listing croffles with prices", "The menu."),
      phone("bochi-order", "Bochi order page offering Uber Eats, WhatsApp and a phone call", "Three ways to order."),
    ],
    ribbon: [{ name: "bochi-home", w: 420 }, { name: "bochi-menu", w: 420 }],
    ask: "Hi Hamdaan, I saw what you built for Bochi. I would like something that brings people back to: ",
  },
  {
    slug: "tiffanys-jewellers",
    name: "Tiffany's Jewellers",
    title: "Tiffany's Jewellers, an online jewellery store",
    line: "A silver jewellery store, with name chains made to order.",
    relation: "Client. Manufacturing jewellers and wholesalers.",
    ground: "#f1c3b8",
    groundInk: "#3a1a16",
    url: "https://tiffanysjewellerssa.company.site",
    urlLabel: "Open the store",
    problem:
      "Rings, chains, charms and bangles come in dozens of styles and sizes. People need to see them, see the price, and ask for something made just for them.",
    built: [
      "The online store, on Lightspeed.",
      "Categories for rings, chains, earrings, charms and kids.",
      "Prices in rands, with search, favourites and a basket.",
      "A quote request for name chains in English or Arabic.",
    ],
    today: "People browse by category, see the price and order, or ask for a name chain. The store delivers nationwide.",
    check: "Open it and look at the name chains.",
    shots: [
      desk("tiffany-home", "Tiffany's Jewellers home page: sterling silver, exceptional possibilities", "The home page."),
      phone("tiffany-home-phone", "Tiffany's Jewellers on a phone with categories for chains, bracelets and anklets", "The same store on a phone."),
      phone("tiffany-names", "Custom made name chains in English and Arabic with a request a quote button", "Name chains, made to order."),
    ],
    ribbon: [{ name: "tiffany-names", w: 420 }, { name: "tiffany-home", w: 900 }],
    ask: "Hi Hamdaan, I saw the Tiffany's Jewellers store. I would like a store like that for: ",
  },
  {
    slug: "trophy-sa",
    name: "Trophy SA",
    title: "Trophy SA, an online trophy shop",
    line: "A trophy and awards shop that delivers across the country.",
    relation: "Client. Trophies, medals and engraving.",
    ground: "#c9992e",
    groundInk: "#14100a",
    url: "https://trophysa.co.za",
    urlLabel: "Open trophysa.co.za",
    problem:
      "Trophies, medals and plaques come in hundreds of versions, and most get engraved. People need to find the right one and see the price without phoning the shop.",
    built: [
      "The design layer of the shop, on WordPress and WooCommerce.",
      "Category and product pages with prices in rands.",
      "Search and a basket that work on a phone.",
      "A WhatsApp button for urgent orders.",
    ],
    today: "The shop counts more than 500 products, sorted by category, with delivery nationwide.",
    check: "Open the page source and search for {alqode}. My brand is on the stylesheet.",
    shots: [
      desk("trophy-shop", "Trophy SA medals page with photos, prices and basket buttons", "Medals, with prices and basket buttons."),
      desk("trophy-home", "Trophy SA home page with a wall of gold trophies", "The home page."),
      phone("trophy-shop-phone", "Trophy SA medals page on a phone", "The same shop on a phone."),
    ],
    ribbon: [{ name: "trophy-home", w: 900 }, { name: "trophy-home-phone", w: 420 }],
    ask: "Hi Hamdaan, I saw the Trophy SA shop. I would like to sell online: ",
  },
  {
    slug: "masjid-notify",
    name: "Masjid Notify",
    title: "Masjid Notify, prayer times for a Cape Town masjid",
    line: "Prayer times and reminders for a masjid in Rondebosch East.",
    relation: "Community project. Anwaarul Islam, Rondebosch East.",
    ground: "#0f7a6c",
    groundInk: "#f1fffb",
    url: "https://masjid-notify.vercel.app",
    urlLabel: "Open Masjid Notify",
    problem:
      "Prayer times move every day, and a notice on the wall only reaches the people who are already inside.",
    built: [
      "Today's times, with a countdown to the next prayer.",
      "Reminders and announcements as notifications, straight to the phone.",
      "An audio library for lectures.",
      "A QR code, so people subscribe at the door.",
    ],
    today: "Open the page and today's times are there, worked out for Cape Town.",
    check: "Scroll to the bottom of the page. It says Powered by Alqode.",
    shots: [
      {
        name: "masjid-times",
        alt: "Masjid Notify showing the six prayer times for the day",
        w: 1800,
        h: 1400,
        widths: [900, 1800],
        caption: "Today's times on a laptop.",
      },
      phone("masjid-times-phone", "Masjid Notify on a phone with a countdown to the next prayer", "On a phone, with the next prayer."),
      phone("masjid-features", "Masjid Notify features: reminders, announcements, audio library, settings", "What subscribers get."),
      phone("masjid-listen", "Masjid Notify audio library with two folders of lectures", "The audio library."),
    ],
    ribbon: [{ name: "masjid-features", w: 420 }, { name: "masjid-listen", w: 420 }],
    ask: "Hi Hamdaan, I saw Masjid Notify. I would like to reach my own community with: ",
  },
  {
    slug: "faida",
    name: "FAIDA",
    title: "FAIDA, bank forms that fill themselves in",
    line: "Bank forms that fill themselves in, for a Dubai mortgage firm.",
    relation: "Client. Mortgages in the UAE.",
    ground: "#c7a8f2",
    groundInk: "#150c22",
    problem:
      "Every bank has its own forms, and the same client details have to go into each one. By hand, that is slow and easy to get wrong.",
    built: [
      "One button on the client's case starts it.",
      "The workflow reads the case and works out which bank it is for.",
      "It picks that bank's forms and fills them in.",
      "It waits for the finished PDFs and attaches them to the case.",
    ],
    today: "The person handling the case presses a button and gets the finished forms back on the same record.",
    check:
      "This one runs on Faida's private server, so there is no public page. The diagram is redrawn from my own screen, with the bank and client details left out.",
    shots: [],
    ribbon: [null, null],
    ask: "Hi Hamdaan, I saw the FAIDA automation. I have paperwork that should fill itself in: ",
  },
];

export const FLOW = [
  { t: "Press the button", d: "on the client's case" },
  { t: "Read the case", d: "from the record" },
  { t: "Find the bank", d: "and the forms it needs" },
  { t: "Fill the forms", d: "and wait for the PDFs" },
  { t: "Attach them", d: "back on the same case" },
];

export const bySlug = (slug: string) => PROJECTS.find((p) => p.slug === slug);

export const src = (name: string, w: number, ext: "avif" | "webp") => `/work/${name}-${w}.${ext}`;
export const srcSet = (s: Pick<Shot, "name" | "widths">, ext: "avif" | "webp") =>
  s.widths.map((w) => `${src(s.name, w, ext)} ${w}w`).join(", ");
