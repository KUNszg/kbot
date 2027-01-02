export interface EvolutionStage {
  year: string;
  clue: string;
  // defaults to /evolutionle/<puzzle id>/<stage number>.png
  image?: string;
  // render as a flat white silhouette (works best with transparent PNGs), defaults to true for the first stage
  silhouette?: boolean;
}

export interface EvolutionPuzzle {
  id: string;
  answer: string;
  aliases: string[];
  category: 'brand' | 'invention';
  // the last stage is the modern look, revealed after the game ends
  stages: EvolutionStage[];
  fact: string;
}

export const evolutionlePuzzles: EvolutionPuzzle[] = [
  {
    id: 'starbucks',
    answer: 'Starbucks',
    aliases: ['starbucks coffee'],
    category: 'brand',
    stages: [
      {
        year: '1971',
        clue: 'A brown, circular emblem with a two-tailed mythical creature taken from an old Norse woodcut.'
      },
      {
        year: '1987',
        clue: 'The brown turns green and the figure is tidied up, her flowing hair now covering her body.'
      },
      {
        year: '1992',
        clue: 'A close crop of the figure - her tails are mostly cut out of frame, leaving the face and crown.'
      },
      { year: 'Today', clue: 'The ring of text is gone, leaving only the green siren.' }
    ],
    fact: 'The company was named after the first mate in Moby-Dick.'
  },
  {
    id: 'apple',
    answer: 'Apple',
    aliases: ['apple inc', 'apple computer'],
    category: 'brand',
    stages: [
      {
        year: '1976',
        clue: 'A detailed pen-and-ink drawing of a scientist reading under a tree, framed like an old bookplate.'
      },
      { year: '1977', clue: 'A simple fruit with a bite taken out, filled with horizontal rainbow stripes.' },
      { year: '1998', clue: 'The stripes are dropped in favour of a single solid colour.' },
      { year: 'Today', clue: 'A flat, monochrome bitten fruit.' }
    ],
    fact: 'The first logo showed Isaac Newton sitting under the famous tree.'
  },
  {
    id: 'shell',
    answer: 'Shell',
    aliases: ['royal dutch shell', 'shell oil'],
    category: 'brand',
    stages: [
      { year: '1900', clue: 'A realistic black-and-white drawing of a mussel-like seaside mollusc.' },
      { year: '1955', clue: 'Now a fan-ribbed scallop in bright red and yellow, with a wordmark across it.' },
      { year: '1971', clue: 'Redrawn by Raymond Loewy into a bold, simplified emblem with fewer ribs.' },
      { year: 'Today', clue: 'The yellow-and-red pecten stands alone with no wordmark.' }
    ],
    fact: 'The founders\' father originally ran a business selling seashells in London.'
  },
  {
    id: 'pepsi',
    answer: 'Pepsi',
    aliases: ['pepsi cola', 'pepsico'],
    category: 'brand',
    stages: [
      { year: '1898', clue: 'A thin, spiky red script wordmark for a drink sold at a North Carolina pharmacy.' },
      { year: '1950', clue: 'The script now sits inside a red, white and blue bottle cap.' },
      { year: '1991', clue: 'Bold italic capitals on a red bar, next to a red-white-blue globe.' },
      { year: 'Today', clue: 'A bold black wordmark back inside the red, white and blue globe.' }
    ],
    fact: 'Before its current name, the drink was sold as "Brad\'s Drink".'
  },
  {
    id: 'bmw',
    answer: 'BMW',
    aliases: ['bayerische motoren werke'],
    category: 'brand',
    stages: [
      {
        year: '1917',
        clue: 'A roundel with a thick black ring, gold letters and a centre split into four blue and white quarters.'
      },
      { year: '1963', clue: 'The lettering becomes a cleaner, bolder sans-serif in white.' },
      { year: '1997', clue: 'Shading, chrome and a glossy 3D effect are added to the roundel.' },
      { year: 'Today', clue: 'A flat roundel with a transparent outer ring.' }
    ],
    fact: 'The company started out building aircraft engines.'
  },
  {
    id: 'peugeot',
    answer: 'Peugeot',
    aliases: [],
    category: 'brand',
    stages: [
      { year: '1858', clue: 'A lion walking along an arrow, stamped onto steel saw blades and tools.' },
      { year: '1950', clue: 'A heraldic lion rearing on its hind legs, used as a car badge.' },
      { year: '1998', clue: 'A chunky, metallic outlined lion, still rearing.' },
      { year: 'Today', clue: 'A lion\'s head inside a shield.' }
    ],
    fact: 'Before cars the company made pepper mills, coffee grinders and corsets.'
  },
  {
    id: 'mcdonalds',
    answer: "McDonald's",
    aliases: ['mcdonalds', 'mcd', 'maczek'],
    category: 'brand',
    stages: [
      { year: '1940', clue: 'Plain lettering for a "Famous Barbecue" drive-in in San Bernardino, California.' },
      { year: '1948', clue: 'A running chef mascot called Speedee, with a hamburger for a head.' },
      { year: '1968', clue: 'Two golden arches forming a letter, with the name written across them.' },
      { year: 'Today', clue: 'Just the golden arches.' }
    ],
    fact: 'The arches were inspired by the architecture of the early restaurants.'
  },
  {
    id: 'michelin',
    answer: 'Michelin',
    aliases: ['bibendum', 'michelin man'],
    category: 'brand',
    stages: [
      {
        year: '1898',
        clue: 'A poster of a figure made of stacked white rings, raising a glass full of nails and broken glass.'
      },
      { year: '1950s', clue: 'The ring-figure becomes a rounder, friendlier mascot on road maps and garages.' },
      { year: '1998', clue: 'A slimmer, sportier version of the mascot, often shown running.' },
      { year: 'Today', clue: 'A simplified, smiling mascot next to a blue wordmark.' }
    ],
    fact: 'The mascot is white because early tyres were not yet coloured with carbon black.'
  },
  {
    id: 'mercedes',
    answer: 'Mercedes-Benz',
    aliases: ['mercedes', 'mercedes benz', 'benz', 'daimler'],
    category: 'brand',
    stages: [
      { year: '1902', clue: 'Just a name in an oval - the name of a car dealer\'s daughter.' },
      { year: '1926', clue: 'A three-pointed star sitting inside a laurel wreath, after a merger.' },
      { year: '1989', clue: 'A shiny, three-dimensional silver star inside a ring.' },
      { year: 'Today', clue: 'A flat, two-dimensional star in a ring.' }
    ],
    fact: 'The three points of the star stand for land, sea and air.'
  },
  {
    id: 'coca-cola',
    answer: 'Coca-Cola',
    aliases: ['coca cola', 'coke', 'cola'],
    category: 'brand',
    stages: [
      { year: '1899', clue: 'A plain, straight-sided glass bottle with a paper label.' },
      { year: '1957', clue: 'A ribbed, curvy glass bottle, now with white lettering painted straight onto it.' },
      { year: '1994', clue: 'The famous curvy shape arrives in plastic.' },
      { year: 'Today', clue: 'Contour bottles in glass, plastic and aluminium with the red script label.' }
    ],
    fact: 'The contour bottle was designed to be recognisable even in the dark or when broken.'
  },
  {
    id: 'vacuum-cleaner',
    answer: 'Vacuum cleaner',
    aliases: ['vacuum', 'hoover', 'odkurzacz'],
    category: 'invention',
    stages: [
      {
        year: '1901',
        clue: 'A horse-drawn, petrol-powered machine parked in the street, with long hoses fed through windows.'
      },
      { year: '1950s', clue: 'A streamlined canister on runners, shaped a bit like a rocket or a sled.' },
      { year: '1993', clue: 'A bagless upright with a see-through bin, using cyclonic separation.' },
      { year: 'Today', clue: 'A cordless, battery-powered stick.' }
    ],
    fact: 'The first one was so big that it was parked outside, earning the nickname "Puffing Billy".'
  },
  {
    id: 'telephone',
    answer: 'Telephone',
    aliases: ['phone', 'smartphone', 'mobile phone', 'cell phone', 'cellphone', 'telefon'],
    category: 'invention',
    stages: [
      { year: '1876', clue: 'A wooden box with one opening that was used both for speaking and listening.' },
      { year: '1949', clue: 'A heavy black desk unit with a rotary dial and a separate handset.' },
      { year: '1990s', clue: 'A pocketable handset with a stubby antenna and a small monochrome screen.' },
      { year: 'Today', clue: 'A glass slab with a touchscreen.' }
    ],
    fact: 'The first words spoken over it were "Mr. Watson, come here, I want to see you."'
  },
  {
    id: 'bicycle',
    answer: 'Bicycle',
    aliases: ['bike', 'rower', 'cycle'],
    category: 'invention',
    stages: [
      { year: '1817', clue: 'A wooden "running machine" with no pedals - you pushed it along with your feet.' },
      { year: '1870s', clue: 'A huge front wheel and a tiny rear wheel, with pedals fixed to the front hub.' },
      { year: '1990s', clue: 'Knobbly tyres, front suspension and lots of gears for riding off-road.' },
      { year: 'Today', clue: 'A battery-assisted electric motor.' }
    ],
    fact: 'The first version was invented after a volcanic eruption caused a shortage of horses.'
  },
  {
    id: 'camera',
    answer: 'Camera',
    aliases: ['photo camera', 'aparat', 'aparat fotograficzny'],
    category: 'invention',
    stages: [
      {
        year: '1888',
        clue: 'A leather-covered wooden box that was sent back to the factory to be unloaded after 100 shots.'
      },
      { year: '1950s', clue: 'Two lenses stacked vertically, looked into from above at waist level.' },
      { year: '1990s', clue: 'A plastic point-and-shoot with a motorised zoom and a built-in flash.' },
      { year: 'Today', clue: 'A mirrorless body with interchangeable lenses, or the back of your phone.' }
    ],
    fact: 'Early photographs needed exposures of several minutes, so nobody smiled.'
  },
  {
    id: 'light-bulb',
    answer: 'Light bulb',
    aliases: ['lightbulb', 'bulb', 'lamp', 'zarowka', 'żarówka'],
    category: 'invention',
    stages: [
      { year: '1879', clue: 'A hand-blown glass globe with a glowing carbonised thread inside.' },
      { year: '1950s', clue: 'A frosted glass globe with a coiled tungsten filament.' },
      { year: '1990s', clue: 'A glass tube twisted into a spiral to save energy.' },
      { year: 'Today', clue: 'Tiny semiconductor diodes behind a plastic dome.' }
    ],
    fact: 'A bulb in a California fire station has been glowing almost non-stop since 1901.'
  },
  {
    id: 'television',
    answer: 'Television',
    aliases: ['tv', 'telly', 'telewizor', 'telewizja'],
    category: 'invention',
    stages: [
      {
        year: '1926',
        clue: 'A spinning disc with holes in a spiral, scanning a flickering 30-line orange image.'
      },
      { year: '1950s', clue: 'A big wooden cabinet with a small, rounded screen.' },
      { year: '1990s', clue: 'A deep plastic box with a curved glass tube at the front.' },
      { year: 'Today', clue: 'A wall-thin flat panel.' }
    ],
    fact: 'The first public demonstration took place in a London attic in 1926.'
  }
];

// extra suggestions so the autocomplete list doesn't give away the answers
export const evolutionleDecoys = [
  'Adidas',
  'Audi',
  'Burger King',
  'Ford',
  'Google',
  'IBM',
  'KFC',
  'Microsoft',
  'Nike',
  'Nokia',
  'Puma',
  'Renault',
  'Samsung',
  'Sony',
  'Toyota',
  'Volkswagen',
  'Microwave',
  'Radio',
  'Refrigerator',
  'Typewriter',
  'Washing machine',
  'Car',
  'Computer',
  'Headphones',
  'Toothbrush'
];
