export const languages = ['en', 'pl'] as const;
export type Lang = (typeof languages)[number];

/** English lives at the root, Polish under /pl/. */
export function localePath(lang: Lang, path: string): string {
  return lang === 'en' ? path : `/${lang}${path}`;
}

export function langFromParam(param: string | undefined): Lang {
  return param === 'pl' ? 'pl' : 'en';
}

export const langParams = [{ lang: undefined }, { lang: 'pl' }];

const en = {
  description: 'Bartosz Abramowicz (10bashi): software engineer, ex graphic designer, maker of small apps.',
  about: [
    'i build software for cars in java. at harman poland since 2019.',
    'before that i spent ten years as a graphic designer. it still shows in how i look at interfaces.',
    'in my own time i make small apps that solve my own problems, and give them away.',
  ],
  coffee: 'buy me a coffee',
  seeApps: 'see the apps',
  play: 'play',
  pause: 'pause',
  noTrack: 'no track yet',
  musicLabel: 'play or pause background music',
  comingSoon: 'coming soon.',
  archiveName: 'design-archive/',
  archiveSummary: 'print, interfaces and web from my designer years.',
  backToArchive: 'back to the archive',
  filterLabel: 'filter works by category',
  all: 'all',
  categories: { logo: 'logo', print: 'print', interface: 'interface', web: 'web' },
  otherWorks: 'other works',
  want: 'want it',
  helloText: 'found a bug, have an idea or want to work together?',
  supportSoon: 'support links are coming soon.',
  supportText: 'the apps are free. if one of them helps you, you can support it here:',
  replay: 'replay intro',
  skip: 'click or press any key to skip',
  changeColor: 'change accent color',
  switchLang: 'przełącz na polski',
  navRoot: 'root',
  navApps: 'apps',
  navContact: 'contact',
  back: 'back to apps',
  notFound: 'there is nothing at this address.',
  home: 'go home',
};

const pl: typeof en = {
  description: 'Bartosz Abramowicz (10bashi): programista, były grafik, autor małych aplikacji.',
  about: [
    'tworzę w javie oprogramowanie dla samochodów. od 2019 roku w harman poland.',
    'wcześniej przez dziesięć lat byłem grafikiem. nadal widać to w tym, jak patrzę na interfejsy.',
    'po godzinach robię małe aplikacje, które rozwiązują moje własne problemy, i oddaję je za darmo.',
  ],
  coffee: 'postaw mi kawę',
  seeApps: 'zobacz aplikacje',
  play: 'play',
  pause: 'pauza',
  noTrack: 'jeszcze bez muzyki',
  musicLabel: 'włącz lub zatrzymaj muzykę w tle',
  comingSoon: 'wkrótce.',
  archiveName: 'design-archive/',
  archiveSummary: 'druk, interfejsy i strony z czasów, gdy byłem grafikiem.',
  backToArchive: 'wróć do archiwum',
  filterLabel: 'filtruj prace według kategorii',
  all: 'wszystko',
  categories: { logo: 'logo', print: 'druk', interface: 'interfejs', web: 'web' },
  otherWorks: 'inne prace',
  want: 'chcę',
  helloText: 'błąd, pomysł albo wspólny projekt? napisz.',
  supportSoon: 'linki do wsparcia pojawią się wkrótce.',
  supportText: 'aplikacje są darmowe. jeśli któraś ci pomaga, możesz ją wesprzeć tutaj:',
  replay: 'powtórz intro',
  skip: 'kliknij lub naciśnij klawisz, aby pominąć',
  changeColor: 'zmień kolor akcentu',
  switchLang: 'switch to english',
  navRoot: 'root',
  navApps: 'aplikacje',
  navContact: 'kontakt',
  back: 'wróć do aplikacji',
  notFound: 'pod tym adresem nic nie ma.',
  home: 'strona główna',
};

export const ui: Record<Lang, typeof en> = { en, pl };
