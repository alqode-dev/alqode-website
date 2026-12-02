// Every fact and contact detail on the site. Rule: nothing goes in here that
// Hamdaan has not confirmed or that a visitor cannot check on a live page.

export const SITE = {
  brand: "{alqode}",
  // Must match the Vercel primary domain (www), or share images redirect and break.
  url: "https://www.alqode.com",
  title: "Alqode. Websites that do the work.",
  description:
    "Websites, online stores and automations, designed and built by Hamdaan Dhaler in Cape Town. See the work and message me on WhatsApp.",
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
};

// Whole rands with a thin gap, the South African way: R4 000
export const rand = (n: number) => "R" + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
