export type BiomeId = 'all' | 'riverine' | 'savanna' | 'woodland' | 'kopje';

export type ConservationStatus =
  | 'Endangered'
  | 'Vulnerable'
  | 'Near Threatened'
  | 'Least Concern';

export interface SpeciesFact {
  title: string;
  detail: string;
}

export interface SpeciesData {
  id: string;
  index: number; // 1..8 for keyboard shortcut
  commonName: string;
  scientificName: string;
  biome: Exclude<BiomeId, 'all'>;
  biomeLabel: string;
  conservationStatus: ConservationStatus;
  populationTrend: string;
  summary: string;
  ecologicalRole: string;
  diet: string;
  activityPattern: string;
  stats: {
    weight: string;
    heightOrLength: string;
    lifespan: string;
    topSpeed: string;
  };
  /** World XZ coordinates on the sanctuary terrain */
  position: [number, number];
  /** Initial Y rotation in radians */
  rotationY: number;
  /** Preferred camera offset from the animal's grounded world position */
  cameraOffset: [number, number, number];
  /** Preferred look-at Y height above ground */
  lookAtHeight: number;
  facts: SpeciesFact[];
  vocalProfile: {
    label: string;
    description: string;
    kind: 'trumpet' | 'hum' | 'roar' | 'bark' | 'grunt' | 'rumble' | 'chirp' | 'honk';
  };
}

export const BIOME_FILTERS: { id: BiomeId; label: string; description: string }[] = [
  { id: 'all', label: 'All Zones', description: 'Every habitat across Acacia Valley' },
  { id: 'riverine', label: 'Riverine Basin', description: 'Central waterhole and winding river banks' },
  { id: 'savanna', label: 'Savanna Plains', description: 'Open golden grasslands and termite rises' },
  { id: 'woodland', label: 'Acacia Woodland', description: 'Canopy groves and browsing corridors' },
  { id: 'kopje', label: 'Rocky Kopje', description: 'Elevated granite outcrops overlooking the valley' },
];

export const SPECIES_LIST: SpeciesData[] = [
  {
    id: 'elephant',
    index: 1,
    commonName: 'African Savanna Elephant',
    scientificName: 'Loxodonta africana',
    biome: 'riverine',
    biomeLabel: 'Riverine Basin',
    conservationStatus: 'Endangered',
    populationTrend: 'Decreasing in fragmented corridors; protected in reserves',
    summary:
      'The largest living terrestrial mammal, shaping savanna ecosystems by dispersing seeds, digging dry-season waterholes, and opening woodland canopies.',
    ecologicalRole: 'Keystone ecosystem engineer & long-distance seed disperser',
    diet: 'Herbivore — grasses, acacia bark, roots, and wild fruits (up to 150 kg/day)',
    activityPattern: 'Diurnal & crepuscular; cools near water at midday',
    stats: {
      weight: '4,500–6,000 kg',
      heightOrLength: '3.2–4.0 m shoulder',
      lifespan: '60–70 years',
      topSpeed: '40 km/h',
    },
    position: [11, 12],
    rotationY: -2.15,
    cameraOffset: [9.5, 4.4, 9.5],
    lookAtHeight: 2.2,
    facts: [
      {
        title: '40,000-Muscle Trunk',
        detail:
          'An elephant’s trunk has zero bones and roughly 40,000 individual muscle fascicles, allowing it both to uproot saplings and pick up a single acacia seed pod.',
      },
      {
        title: 'Infrasonic Communication',
        detail:
          'Matriarchs produce low-frequency rumbles (14–24 Hz) that travel several kilometers through both air and ground, detected by sensory receptors in other elephants’ feet.',
      },
      {
        title: 'Thermal Ear Radiators',
        detail:
          'Dense networks of blood vessels line the back of their wide ears; gentle flapping releases excess body heat into the breeze during hot savanna afternoons.',
      },
    ],
    vocalProfile: {
      label: 'Trumpet & Infrasonic Rumble',
      description: 'Resonant brassy trumpet followed by a low chest rumble.',
      kind: 'trumpet',
    },
  },
  {
    id: 'giraffe',
    index: 2,
    commonName: 'Reticulated Giraffe',
    scientificName: 'Giraffa reticulata',
    biome: 'woodland',
    biomeLabel: 'Acacia Woodland',
    conservationStatus: 'Endangered',
    populationTrend: 'Slowly stabilizing inside community conservancies',
    summary:
      'Easily recognized by crisp chestnut polygons separated by bright cream lines, this browser reaches thorny acacia crowns untouched by other herbivores.',
    ecologicalRole: 'High-canopy browser & sentinel for plains herbivores',
    diet: 'Herbivore — acacia shoots, mimosa leaves, and seasonal blossoms',
    activityPattern: 'Diurnal; rests standing or briefly recumbent at night',
    stats: {
      weight: '800–1,200 kg',
      heightOrLength: '4.8–5.5 m tall',
      lifespan: '20–25 years',
      topSpeed: '55 km/h',
    },
    position: [32, -14],
    rotationY: -0.9,
    cameraOffset: [-10.5, 5.2, 9.5],
    lookAtHeight: 3.1,
    facts: [
      {
        title: 'Seven Cervical Vertebrae',
        detail:
          'Despite a neck exceeding 1.8 meters, giraffes possess exactly seven neck vertebrae—the same count as humans—each elongated up to 25 centimeters.',
      },
      {
        title: 'Prehensile 45 cm Tongue',
        detail:
          'Their dark bluish-purple tongue contains high melanin levels to prevent sunburn while stripping leaves cleanly past razor-sharp acacia thorns.',
      },
      {
        title: 'High-Pressure Heart Valves',
        detail:
          'One-way jugular check valves prevent blood from rushing fatally to the brain whenever a giraffe lowers its head to drink at the waterhole.',
      },
    ],
    vocalProfile: {
      label: 'Nocturnal Resonance Hum',
      description: 'Soft low-frequency harmonic hum used in darkness.',
      kind: 'hum',
    },
  },
  {
    id: 'lion',
    index: 3,
    commonName: 'African Lion',
    scientificName: 'Panthera leo',
    biome: 'kopje',
    biomeLabel: 'Rocky Kopje',
    conservationStatus: 'Vulnerable',
    populationTrend: 'Declining across open range; stable in fenced sanctuaries',
    summary:
      'The only truly social wild felid, living in coordinated prides that claim sun-warmed granite kopjes as territorial lookouts across the valley.',
    ecologicalRole: 'Apex carnivore regulating medium and large herbivore herds',
    diet: 'Carnivore — wildebeest, zebra, buffalo, and opportunistic prey',
    activityPattern: 'Crepuscular & nocturnal; rests up to 18 hours by day',
    stats: {
      weight: '150–250 kg',
      heightOrLength: '1.8–2.1 m body',
      lifespan: '12–16 years',
      topSpeed: '74 km/h (burst)',
    },
    position: [6, -34],
    rotationY: 0.25,
    cameraOffset: [6.8, 3.0, 7.6],
    lookAtHeight: 1.4,
    facts: [
      {
        title: '8-Kilometer Contact Roar',
        detail:
          'A specialized fibro-elastic vocal fold enables lions to produce deep roars audible across open savanna up to 8 km away at dusk and dawn.',
      },
      {
        title: 'Kopje Thermal Vantage',
        detail:
          'Granite kopjes absorb daytime sun and provide elevated 360-degree sightlines to monitor moving herds while staying above tall grass ticks.',
      },
      {
        title: 'Mane Darkening & Vitality',
        detail:
          'Darker, fuller manes correlate with higher testosterone and resilience, signaling health to rivals while shielding the neck during territorial bouts.',
      },
    ],
    vocalProfile: {
      label: 'Territorial Pride Roar',
      description: 'Deep chesty roar tapering into rhythmic grunts.',
      kind: 'roar',
    },
  },
  {
    id: 'zebra',
    index: 4,
    commonName: 'Plains Zebra',
    scientificName: 'Equus quagga',
    biome: 'savanna',
    biomeLabel: 'Savanna Plains',
    conservationStatus: 'Near Threatened',
    populationTrend: 'Slightly declining due to habitat corridor fencing',
    summary:
      'Highly social equids whose bold black-and-white coats are as individual as human fingerprints, grazing tough top grasses before selective grazers arrive.',
    ecologicalRole: 'Pioneer grazer preparing pastures for wildebeest and antelope',
    diet: 'Herbivore — coarse savanna grasses, sedges, and occasional herbs',
    activityPattern: 'Diurnal; stays alert in tight family harems at night',
    stats: {
      weight: '220–350 kg',
      heightOrLength: '1.3–1.5 m shoulder',
      lifespan: '20–25 years',
      topSpeed: '65 km/h',
    },
    position: [-30, 22],
    rotationY: 0.95,
    cameraOffset: [7.2, 2.8, 7.2],
    lookAtHeight: 1.15,
    facts: [
      {
        title: 'Anti-Parasite Optical Dazzle',
        detail:
          'High-contrast stripes disrupt the polarized light cues that biting tsetse flies and horseflies use to land, sharply reducing disease transmission.',
      },
      {
        title: 'Motion Dazzle in Herds',
        detail:
          'When a harem runs together, overlapping stripes create visual confusion that impairs a predator’s ability to isolate a single target’s trajectory.',
      },
      {
        title: 'Mutual Grooming & Sentinel Bonds',
        detail:
          'Family members rest chin-to-rump in alternating directions so each zebra watches the other’s blind spot while nibbling parasites from the coat.',
      },
    ],
    vocalProfile: {
      label: 'High-Pitched Contact Bark',
      description: 'Sharp two-syllable "kwa-ha" bark used to locate herd mates.',
      kind: 'bark',
    },
  },
  {
    id: 'rhino',
    index: 5,
    commonName: 'White Rhinoceros',
    scientificName: 'Ceratotherium simum',
    biome: 'savanna',
    biomeLabel: 'Savanna Plains',
    conservationStatus: 'Near Threatened',
    populationTrend: 'Protected under intensive anti-poaching stewardship',
    summary:
      'Not actually white—derived from the Dutch "wijde" (wide) describing its broad square lip—this mega-grazer mows short grasslands into lush grazing lawns.',
    ecologicalRole: 'Mega-grazer maintaining short-grass biodiversity patches',
    diet: 'Herbivore — short nutritious savanna grasses',
    activityPattern: 'Diurnal & crepuscular; wallows in mud during heat',
    stats: {
      weight: '1,800–2,400 kg',
      heightOrLength: '1.7–1.85 m shoulder',
      lifespan: '40–50 years',
      topSpeed: '50 km/h',
    },
    position: [-28, -20],
    rotationY: 0.65,
    cameraOffset: [8.0, 3.0, 8.2],
    lookAtHeight: 1.25,
    facts: [
      {
        title: 'Keratin, Not Bone',
        detail:
          'A rhinoceros’s dual horns contain no bony core; they are densely compacted fibers of keratin—the same structural protein found in human hair and hooves.',
      },
      {
        title: 'Lawnmower Ecology',
        detail:
          'By cropping short swards with its wide square lip, the white rhino creates open "grazing lawns" favored by zebras, impalas, and ground-nesting birds.',
      },
      {
        title: 'Olfactory Territory Maps',
        detail:
          'Though eyesight is modest beyond 30 meters, a keen sense of smell and communal dung middens convey age, identity, and reproductive state across territories.',
      },
    ],
    vocalProfile: {
      label: 'Snort & Territorial Pant',
      description: 'Forceful breathy snort paired with low chest grunts.',
      kind: 'grunt',
    },
  },
  {
    id: 'hippo',
    index: 6,
    commonName: 'Nile Hippopotamus',
    scientificName: 'Hippopotamus amphibius',
    biome: 'riverine',
    biomeLabel: 'Riverine Basin',
    conservationStatus: 'Vulnerable',
    populationTrend: 'Vulnerable to river drying and wetland loss',
    summary:
      'Semi-aquatic titans that spend sunlit hours submerged in cool river basins before emerging at dusk to graze lush lakeside meadows.',
    ecologicalRole: 'Nutrient vector linking terrestrial grasslands to river food webs',
    diet: 'Herbivore — nocturnal grazing of short riverine grasses (40 kg/night)',
    activityPattern: 'Aquatic by day; emerges at dusk to graze on land',
    stats: {
      weight: '1,300–1,800 kg',
      heightOrLength: '1.4–1.6 m shoulder',
      lifespan: '40–50 years',
      topSpeed: '30 km/h (on land)',
    },
    position: [-7, 9],
    rotationY: 0.5,
    cameraOffset: [7.6, 2.9, 7.6],
    lookAtHeight: 0.9,
    facts: [
      {
        title: 'Natural Red Sunscreen',
        detail:
          'Hippo skin lacks sweat glands and secretes a viscous fluid containing hipposudoric acid—turning orange-red in sunlight to block UV rays and inhibit bacteria.',
      },
      {
        title: 'Aquatic Bottom-Walking',
        detail:
          'Too dense to float effortlessly, hippos propel themselves along riverbeds in graceful slow-motion bounds, holding their breath for up to five minutes.',
      },
      {
        title: 'Riverine Nutrient Pump',
        detail:
          'Depositing digested grass nutrients into the waterhole supports algae, aquatic invertebrates, and fish populations throughout the basin.',
      },
    ],
    vocalProfile: {
      label: 'Amphibious Wheeze-Honk',
      description: 'Deep resonant underwater-to-air honking rumble.',
      kind: 'honk',
    },
  },
  {
    id: 'cheetah',
    index: 7,
    commonName: 'Savanna Cheetah',
    scientificName: 'Acinonyx jubatus',
    biome: 'savanna',
    biomeLabel: 'Savanna Plains',
    conservationStatus: 'Vulnerable',
    populationTrend: 'Fewer than 7,100 individuals remain in the wild',
    summary:
      'Built for unmatched acceleration, using elevated termite mounds as daytime vantage points to scan open grasslands while avoiding nocturnal lions.',
    ecologicalRole: 'Diurnal cursorial predator balancing swift gazelle populations',
    diet: 'Carnivore — Thomson’s gazelle, impala, hares, and ground birds',
    activityPattern: 'Strictly diurnal; hunts in cool morning and late afternoon',
    stats: {
      weight: '38–65 kg',
      heightOrLength: '0.75–0.9 m shoulder',
      lifespan: '10–12 years',
      topSpeed: '105–112 km/h',
    },
    position: [18, 34],
    rotationY: -2.45,
    cameraOffset: [-6.0, 2.4, 6.2],
    lookAtHeight: 1.0,
    facts: [
      {
        title: 'Semi-Retractable Cleat Claws',
        detail:
          'Unlike other cats, cheetah claws remain exposed like running-shoe cleats, biting into savanna soil for explosive traction during 7-meter strides.',
      },
      {
        title: 'Anti-Glare Tear Stripes',
        detail:
          'Dark malar stripes curving from eyes to mouth absorb harsh savanna sunlight glare, sharpening daytime visual tracking at high speed.',
      },
      {
        title: 'Rudder Tail Balance',
        detail:
          'A muscular, flat-tipped tail swings laterally as a counterweight so the cheetah can pivot sharply mid-pursuit without losing stability.',
      },
    ],
    vocalProfile: {
      label: 'High-Frequency Chirp',
      description: 'Bird-like contact chirp—cheetahs cannot roar like lions.',
      kind: 'chirp',
    },
  },
  {
    id: 'flamingo',
    index: 8,
    commonName: 'Greater Flamingo Flock',
    scientificName: 'Phoenicopterus roseus',
    biome: 'riverine',
    biomeLabel: 'Riverine Basin',
    conservationStatus: 'Least Concern',
    populationTrend: 'Stable across seasonal alkaline and freshwater wetlands',
    summary:
      'Graceful wading filter-feeders whose rosy coral plumage comes from carotenoid pigments in the microscopic crustaceans and algae of the waterhole.',
    ecologicalRole: 'Wetland filter-feeder cycling shallow-water plankton & sediments',
    diet: 'Omnivore — brine shrimp, copepods, insect larvae, and blue-green algae',
    activityPattern: 'Diurnal & crepuscular wading and synchronized preening',
    stats: {
      weight: '2.1–4.1 kg',
      heightOrLength: '1.1–1.5 m tall',
      lifespan: '30–40 years',
      topSpeed: '56 km/h (flight)',
    },
    position: [-14, -2],
    rotationY: 0.7,
    cameraOffset: [5.8, 2.4, 5.8],
    lookAtHeight: 1.0,
    facts: [
      {
        title: 'Upside-Down Filter Bill',
        detail:
          'Flamingos feed with their heads inverted: a piston-like tongue pumps water through comb-like lamellae inside the upper mandible to trap tiny prey.',
      },
      {
        title: 'Unipedal Heat Conservation',
        detail:
          'Standing on one leg locks a passive tendon mechanism requiring almost zero muscle effort while cutting convective heat loss to cool water in half.',
      },
      {
        title: 'Diet-Driven Plumage',
        detail:
          'Chicks hatch snowy gray; their signature salmon-pink feathers develop gradually over two years from beta-carotene rich wetland diets.',
      },
    ],
    vocalProfile: {
      label: 'Nasal Flock Honk',
      description: 'Soft goose-like nasal calls exchanged across the shallows.',
      kind: 'rumble',
    },
  },
];

export function formatTimeOfDay(hours: number): string {
  const normalized = ((hours % 24) + 24) % 24;
  const h = Math.floor(normalized);
  const m = Math.floor((normalized - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function getDayPhaseLabel(hours: number): string {
  const h = ((hours % 24) + 24) % 24;
  if (h >= 5 && h < 7.5) return 'Dawn';
  if (h >= 7.5 && h < 11.5) return 'Morning';
  if (h >= 11.5 && h < 15.5) return 'Midday';
  if (h >= 15.5 && h < 18.5) return 'Golden Hour';
  if (h >= 18.5 && h < 20.5) return 'Dusk';
  return 'Night';
}
