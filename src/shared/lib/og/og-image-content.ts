export type OgImageContent = {
  alt: string;
  bodyAfter: string;
  bodyBefore: string;
  bodyEmphasis: string;
  cta: string;
  eyebrow: string;
  title: string;
};

export function buildOgImageContent(): OgImageContent {
  return {
    alt: "Illustration of a smiling person under a star map, remembering a happy moment with a loved one",
    bodyAfter: " All that’s left is to print it and hang it on the wall.",
    bodyBefore:
      "Add your star map, enter the date, time, and place. You’ll see the stars exactly as they were at the best moment of your life. Add a few personal touches — and ",
    bodyEmphasis: "you’re done!",
    cta: "Try it",
    eyebrow: "How it works",
    title: "Create your star map in a minute",
  };
}
