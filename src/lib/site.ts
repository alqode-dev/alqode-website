// Every fact and contact detail on the site. Rule: nothing goes in here that
// Hamdaan has not confirmed or that a visitor cannot check on a live page.

export const SITE = {
  brand: "{alqode}",
  // Must match the Vercel primary domain (www), or share images redirect and break.
  url: "https://www.alqode.com",
  // what a Cape Town owner types into Google
  title: "Website design in Cape Town | Alqode",
  // what people read under the picture when the link is shared
  shareTitle: "Websites that do the work. Alqode, Cape Town.",
  description:
    "I am Hamdaan. I design and build websites, online stores and automations for Cape Town businesses. You talk to the one who builds it. I reply the same day.",
  shareDescription: "Websites, online stores and automations, designed and built by Hamdaan. Open it and play.",
  founder: "Mohammed Hamdaan Dhaler",
  email: "alqodez@gmail.com",
  phone: "+27 68 539 4482",
  wa: "27685394482",
  github: "https://github.com/alqode-dev",
  instagram: "https://www.instagram.com/alqode.dev/",
} as const;

/** A WhatsApp link with the message already written. */
export function waUrl(text: string): string {
  return `https://wa.me/${SITE.wa}?text=${encodeURIComponent(text)}`;
}

export function mailUrl(subject: string, body = ""): string {
  return `mailto:${SITE.email}?subject=${encodeURIComponent(subject)}${body ? `&body=${encodeURIComponent(body)}` : ""}`;
}

export const MSG = {
  hero: "Hi Hamdaan, I found you on alqode.com. I would like to talk about: ",
  bar: "Hi Hamdaan, I am on alqode.com. I would like to talk about: ",
  footer: "Hi Hamdaan, I have looked at your work on alqode.com. I need help with: ",
  // answers the last section's line, "Now let's do yours."
  yours: "Hi Hamdaan, I have seen your work on alqode.com. Let's do mine: ",
};

// Whole rands with a thin gap, the South African way: R4 000
export const rand = (n: number) => "R" + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

/** What the particles spell in the contact section until something is typed. */
export const NAME_HINT = "your name";
