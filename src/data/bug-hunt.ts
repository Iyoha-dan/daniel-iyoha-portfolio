// The bugs that Bug hunt can plant in its shop, in both languages. A round has five: two you can
// see straight away (`look`) and three that only show up when you use the shop.
// `at`: the parts of the shop where a bug can be reported; the first is its main place.
import type { Lang } from '../i18n';

type Words = { title: string; how: string; hint: string };
export type Bug = { look?: true; at: string[] } & Record<Lang, Words>;

export const bugs: Record<string, Bug> = {
  typo: {
    look: true,
    at: ['pay'],
    en: { title: 'Typo on the pay button', how: 'It said “Procced to payment”.', hint: 'read the buttons.' },
    de: { title: 'Tippfehler auf dem Bezahl-Button', how: 'Dort stand „Procced to payment“.', hint: 'Lesen Sie die Buttons.' },
  },
  dollars: {
    look: true,
    at: ['delivery'],
    en: { title: 'Delivery fee in dollars', how: 'Everything else is in naira.', hint: 'check every amount.' },
    de: { title: 'Liefergebühr in Dollar', how: 'Alles andere ist in Naira.', hint: 'Prüfen Sie jeden Betrag.' },
  },
  sticks: {
    look: true,
    at: ['coupon'],
    en: { title: 'Coupon button sticks out', how: 'It ran past the edge of the card.', hint: 'look along the edges.' },
    de: { title: 'Gutschein-Button ragt heraus', how: 'Er ging über den Rand der Karte hinaus.', hint: 'Schauen Sie auf die Ränder.' },
  },
  photo: {
    look: true,
    at: ['photo'],
    en: { title: 'Photo doesn’t load', how: 'Shoppers saw an empty box.', hint: 'has everything loaded?' },
    de: { title: 'Foto lädt nicht', how: 'Kunden sahen nur ein leeres Feld.', hint: 'Ist alles geladen?' },
  },
  pale: {
    look: true,
    at: ['secure'],
    en: { title: 'Text too pale to read', how: '“Secure checkout” nearly vanished.', hint: 'can you read every word?' },
    de: { title: 'Text zu blass zum Lesen', how: '„Secure checkout“ war kaum zu sehen.', hint: 'Können Sie jedes Wort lesen?' },
  },
  total: {
    at: ['total'],
    en: {
      title: 'Total ignores the quantity',
      how: 'Add a second bag and the total stays put. I logged a bug like this on Linkhut.',
      hint: 'add a second bag, then check the sums.',
    },
    de: {
      title: 'Summe ignoriert die Menge',
      how: 'Bei zwei Taschen blieb die Summe gleich. So einen Bug habe ich bei Linkhut gemeldet.',
      hint: 'Nehmen Sie eine zweite Tasche und rechnen Sie nach.',
    },
  },
  twice: {
    at: ['coupon', 'discount', 'total'],
    en: { title: 'Coupon works more than once', how: 'Every tap on Apply took off another 10%.', hint: 'does the coupon know when to stop?' },
    de: { title: 'Gutschein gilt mehrmals', how: 'Jeder Tipp auf Apply zog weitere 10 % ab.', hint: 'Gilt der Gutschein wirklich nur einmal?' },
  },
  below: {
    at: ['qty'],
    en: { title: 'Quantity goes below 1', how: 'You could order −1 bags.', hint: 'how low can the quantity go?' },
    de: { title: 'Menge geht unter 1', how: 'Man konnte −1 Taschen bestellen.', hint: 'Wie weit runter geht die Menge?' },
  },
  over: {
    at: ['qty', 'stock'],
    en: { title: 'Sells more than there are', how: 'You could order 6 with 5 left.', hint: 'try ordering more than there are.' },
    de: { title: 'Verkauft mehr als da ist', how: 'Man konnte 6 bestellen, obwohl nur 5 da waren.', hint: 'Bestellen Sie mehr, als da ist.' },
  },
  letters: {
    at: ['phone'],
    en: { title: 'Phone field takes letters', how: 'Type any letter and it stayed.', hint: 'type a letter in the phone field.' },
    de: { title: 'Telefonfeld nimmt Buchstaben', how: 'Jeder getippte Buchstabe blieb stehen.', hint: 'Tippen Sie einen Buchstaben ins Telefonfeld.' },
  },
  short: {
    at: ['phone', 'pay'],
    en: {
      title: 'Accepts half a phone number',
      how: 'Delete a digit and you could still pay.',
      hint: 'delete a digit from the phone number, then pay.',
    },
    de: {
      title: 'Nimmt halbe Telefonnummern',
      how: 'Auch mit einer fehlenden Ziffer konnte man bezahlen.',
      hint: 'Löschen Sie eine Ziffer der Telefonnummer und bezahlen Sie.',
    },
  },
  stock: {
    at: ['stock'],
    en: { title: 'Stock doesn’t go down', how: 'Buy one and 5 were still left. I logged this one for real on Linkhut.', hint: 'buy one, then look at the stock.' },
    de: {
      title: 'Bestand sinkt nicht',
      how: 'Nach dem Kauf waren immer noch 5 da. Genau diesen Bug habe ich bei Linkhut gemeldet.',
      hint: 'Kaufen Sie eine Tasche und schauen Sie auf den Bestand.',
    },
  },
};
