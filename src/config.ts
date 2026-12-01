/** Site settings. Empty values hide or disable the matching element. */

export const accents = [
  { name: 'green', value: '#7ce38b' },
  { name: 'orange', value: '#ff9f43' },
  { name: 'blue', value: '#6fa8ff' },
  { name: 'pink', value: '#ff7aa8' },
  { name: 'yellow', value: '#f2d14b' },
  { name: 'violet', value: '#b79cff' },
];

export const contact = {
  email: 'abramovvicz@gmail.com',
  github: 'https://github.com/abramovvicz',
  linkedin: 'https://www.linkedin.com/in/abramovvicz/',
  /** File in public/; leave empty to hide the link. */
  cv: '/pdf/BartoszAbramowicz-CV-EN.pdf',
};

/** e.g. { label: 'github sponsors', url: 'https://github.com/sponsors/…' } */
export const support: { label: string; url: string }[] = [];

/** Background music: put a file you have the rights to in public/. */
export const track: { title: string; src: string } | null = null;
