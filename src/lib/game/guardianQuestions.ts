/**
 * Guardian Question Pool.
 *
 * A reusable, purely local bank of Guardian Battle questions grouped by
 * Knowledge Domain. Each Guardian draws from the pool for its own domain
 * (its `weakness` domain — the knowledge it is bound to).
 *
 * Adding questions is intentionally trivial: append an object to
 * `GUARDIAN_QUESTION_POOL`. Nothing in the Battle system needs to change.
 *
 *   {
 *     questionId, guardianId?, domain, category, question,
 *     answers, correctAnswer, difficulty, explanation, xpReward, damageValue
 *   }
 *
 * `guardianId` is optional: omit it and the question is shared by every
 * Guardian of that domain; set it to pin a question to one Guardian.
 */
import type { KnowledgeDomain } from "@/lib/knowledgeCards";
import type { QuizQuestion } from "./quiz";

export type QuestionDifficulty = "Easy" | "Medium" | "Hard";

export type GuardianQuestion = {
  questionId: string;
  /** Optional — when set, only this Guardian may ask the question. */
  guardianId?: string;
  domain: KnowledgeDomain;
  category: string;
  question: string;
  answers: string[];
  correctAnswer: string;
  difficulty: QuestionDifficulty;
  explanation: string;
  xpReward: number;
  damageValue: number;
};

const TF = ["True", "False"];

export const GUARDIAN_QUESTION_POOL: GuardianQuestion[] = [
  /* ------------------------------- Science -------------------------------- */
  q("sci", 1, "Science", "Astronomy", "Which is the largest planet in our Solar System?", ["Jupiter", "Saturn", "Earth", "Neptune"], "Jupiter", "Easy", "Jupiter is the largest planet in our Solar System."),
  q("sci", 2, "Science", "Astronomy", "True or False: the Sun is a star.", TF, "True", "Easy", "The Sun is an ordinary main-sequence star, simply very close to us."),
  q("sci", 3, "Science", "Astronomy", "What force keeps planets in orbit around the Sun?", ["Gravity", "Magnetism", "Friction", "Air pressure"], "Gravity", "Easy", "Gravity curves each planet's path into an orbit."),
  q("sci", 4, "Science", "Physics", "Energy cannot be created or destroyed. This is the law of…", ["Conservation of energy", "Gravity", "Entropy reversal", "Refraction"], "Conservation of energy", "Easy", "The first law of thermodynamics: energy is conserved."),
  q("sci", 5, "Science", "Physics", "Which unit measures energy, including heat?", ["Joule", "Lumen", "Hertz", "Pascal"], "Joule", "Medium", "The joule is the SI unit of energy."),
  q("sci", 6, "Science", "Physics", "A ball rolls slower and stops on carpet. Which force best explains it?", ["Friction", "Buoyancy", "Magnetism", "Tension"], "Friction", "Medium", "Friction between ball and carpet converts motion into heat."),
  q("sci", 7, "Science", "Physics", "Light travels fastest through which of these?", ["A vacuum", "Water", "Glass", "Diamond"], "A vacuum", "Medium", "Light slows in any medium; it is fastest in a vacuum."),
  q("sci", 8, "Science", "Chemistry", "What is the chemical symbol for water?", ["H2O", "CO2", "O2", "NaCl"], "H2O", "Easy", "Water is two hydrogen atoms bonded to one oxygen atom."),
  q("sci", 9, "Science", "Chemistry", "Which particle carries a negative charge?", ["Electron", "Proton", "Neutron", "Photon"], "Electron", "Easy", "Electrons carry a negative charge and orbit the nucleus."),
  q("sci", 10, "Science", "Chemistry", "Substances with a pH below 7 are…", ["Acidic", "Basic", "Neutral", "Inert"], "Acidic", "Medium", "Below 7 is acidic, above 7 is alkaline, exactly 7 is neutral."),
  q("sci", 11, "Science", "Chemistry", "True or False: the periodic table orders elements by atomic number.", TF, "True", "Medium", "Mendeleev ordered by mass; the modern table uses atomic number."),
  q("sci", 12, "Science", "Biology", "Which organelle is called the powerhouse of the cell?", ["Mitochondrion", "Ribosome", "Nucleus", "Vacuole"], "Mitochondrion", "Easy", "Mitochondria release energy as ATP for the cell."),
  q("sci", 13, "Science", "Biology", "DNA carries information using how many base letters?", ["Four", "Two", "Twenty", "Twelve"], "Four", "Medium", "A, T, C and G spell out every gene."),
  q("sci", 14, "Science", "Biology", "Which body system transports oxygen to your tissues?", ["Circulatory", "Skeletal", "Digestive", "Nervous"], "Circulatory", "Easy", "Blood carries oxygen from the lungs to every tissue."),
  q("sci", 15, "Science", "Discoveries", "Who proposed the theory of general relativity?", ["Albert Einstein", "Isaac Newton", "Marie Curie", "Galileo Galilei"], "Albert Einstein", "Medium", "Einstein published general relativity in 1915."),
  q("sci", 16, "Science", "Discoveries", "Marie Curie won Nobel Prizes in which two fields?", ["Physics and Chemistry", "Physics and Medicine", "Chemistry and Peace", "Medicine and Literature"], "Physics and Chemistry", "Hard", "She remains the only person honoured in two different sciences."),
  q("sci", 17, "Science", "Discoveries", "Penicillin, the first widely used antibiotic, was discovered by…", ["Alexander Fleming", "Louis Pasteur", "Edward Jenner", "Robert Koch"], "Alexander Fleming", "Hard", "Fleming noticed mould killing bacteria on a stray dish in 1928."),
  q("sci", 18, "Science", "Method", "A scientific hypothesis must above all be…", ["Testable", "Popular", "Ancient", "Complicated"], "Testable", "Medium", "If no observation could contradict it, it is not a hypothesis."),
  q("sci", 19, "Science", "Method", "In an experiment, the control group is there to…", ["Provide a baseline for comparison", "Guarantee the result", "Speed up the test", "Replace measurement"], "Provide a baseline for comparison", "Hard", "Without a baseline you cannot attribute any change to the variable."),
  q("sci", 20, "Science", "Application", "Your ice cream melts fastest in which setting?", ["A warm, sunny table", "A shaded bench", "An air-conditioned room", "A freezer bag"], "A warm, sunny table", "Easy", "Heat transfer is fastest where the temperature difference is greatest."),

  /* ------------------------------- History -------------------------------- */
  q("his", 1, "History", "Sources", "A 'primary source' is best described as…", ["A first-hand record from the time", "A modern textbook", "A book review", "An encyclopedia summary"], "A first-hand record from the time", "Easy", "Primary sources are created by witnesses or participants."),
  q("his", 2, "History", "Singapore", "In which year did Singapore become independent?", ["1965", "1959", "1942", "1971"], "1965", "Easy", "Singapore separated from Malaysia on 9 August 1965."),
  q("his", 3, "History", "Singapore", "Singapore's National Library opened its Stamford Road building in which decade?", ["1960s", "1990s", "2010s", "1830s"], "1960s", "Hard", "The much-loved red-brick Stamford Road library opened in 1960."),
  q("his", 4, "History", "Singapore", "Who signed the 1819 treaty establishing a British trading post in Singapore?", ["Stamford Raffles", "Francis Light", "James Brooke", "William Farquhar"], "Stamford Raffles", "Medium", "Raffles signed with the Temenggong and Sultan Hussein in 1819."),
  q("his", 5, "History", "Singapore", "True or False: Singapore was occupied by Japan during the Second World War.", TF, "True", "Easy", "The occupation lasted from 1942 to 1945, renaming the island Syonan-to."),
  q("his", 6, "History", "Ancient", "Which civilisation built the pyramids at Giza?", ["Ancient Egyptians", "Romans", "Aztecs", "Sumerians"], "Ancient Egyptians", "Easy", "The Giza pyramids were royal tombs of Egypt's Old Kingdom."),
  q("his", 7, "History", "Ancient", "Cuneiform, one of the earliest writing systems, came from…", ["Mesopotamia", "Greece", "China", "Peru"], "Mesopotamia", "Medium", "Sumerian scribes pressed cuneiform into clay tablets."),
  q("his", 8, "History", "Ancient", "The Great Wall was built mainly to defend which empire?", ["China", "Persia", "Rome", "Mali"], "China", "Easy", "Successive Chinese dynasties fortified the northern frontier."),
  q("his", 9, "History", "Ancient", "Democracy is usually traced to which ancient city-state?", ["Athens", "Sparta", "Carthage", "Babylon"], "Athens", "Medium", "Athenian citizens voted directly in the assembly."),
  q("his", 10, "History", "Events", "The French Revolution began in which year?", ["1789", "1848", "1714", "1815"], "1789", "Medium", "The storming of the Bastille took place on 14 July 1789."),
  q("his", 11, "History", "Events", "The Second World War ended in which year?", ["1945", "1939", "1918", "1950"], "1945", "Easy", "Fighting ended in Europe in May and in Asia in August 1945."),
  q("his", 12, "History", "Events", "The Industrial Revolution began in which country?", ["Britain", "Japan", "Brazil", "Russia"], "Britain", "Medium", "Steam power and textile mills transformed 18th-century Britain."),
  q("his", 13, "History", "Events", "The printing press with movable metal type spread in Europe after work by…", ["Johannes Gutenberg", "Leonardo da Vinci", "Copernicus", "Christopher Columbus"], "Johannes Gutenberg", "Medium", "Gutenberg's press made books affordable and knowledge portable."),
  q("his", 14, "History", "Figures", "Who led India's non-violent independence movement?", ["Mahatma Gandhi", "Nelson Mandela", "Sun Yat-sen", "Simon Bolivar"], "Mahatma Gandhi", "Easy", "Gandhi's satyagraha campaigns pressed for independence, won in 1947."),
  q("his", 15, "History", "Figures", "Zheng He is remembered for…", ["Great naval voyages", "Building the Colosseum", "Writing the Iliad", "Discovering penicillin"], "Great naval voyages", "Hard", "The Ming admiral's treasure fleets reached Africa in the 1400s."),
  q("his", 16, "History", "Figures", "Nelson Mandela became president of which country?", ["South Africa", "Kenya", "Nigeria", "Egypt"], "South Africa", "Easy", "He was elected in 1994 after the end of apartheid."),
  q("his", 17, "History", "World", "The Silk Road primarily connected…", ["Asia and Europe", "Australia and Africa", "North and South America", "Iceland and Japan"], "Asia and Europe", "Medium", "Goods, faiths and ideas travelled its overland routes for centuries."),
  q("his", 18, "History", "World", "True or False: the Renaissance began in Italy.", TF, "True", "Medium", "It flourished first in Florence and other Italian city-states."),
  q("his", 19, "History", "Application", "A diary written during a battle counts as which kind of source?", ["Primary", "Secondary", "Tertiary", "Fictional"], "Primary", "Medium", "It is a contemporary, first-hand account of the event."),
  q("his", 20, "History", "Method", "Historians 'corroborate' a claim by…", ["Checking it against other sources", "Repeating it louder", "Guessing the date", "Ignoring context"], "Checking it against other sources", "Hard", "Corroboration tests a claim against independent evidence."),

  /* ----------------------------- Technology ------------------------------- */
  q("tec", 1, "Technology", "Computing", "What does an algorithm describe?", ["A step-by-step procedure", "A type of screen", "A battery", "A font"], "A step-by-step procedure", "Easy", "An algorithm is a finite sequence of well-defined steps."),
  q("tec", 2, "Technology", "Libraries", "In libraries, what does an ISBN identify?", ["A specific book edition", "A borrower", "A shelf", "A library branch"], "A specific book edition", "Medium", "The ISBN uniquely identifies a book edition."),
  q("tec", 3, "Technology", "Computing", "What does CPU stand for?", ["Central Processing Unit", "Computer Power Unit", "Central Program Utility", "Core Peripheral Unit"], "Central Processing Unit", "Easy", "The CPU executes the instructions that make up a program."),
  q("tec", 4, "Technology", "Computing", "Computers store data using which number system?", ["Binary", "Roman numerals", "Base 12", "Hexadecimal only"], "Binary", "Easy", "Every value is ultimately stored as 1s and 0s."),
  q("tec", 5, "Technology", "Computing", "RAM differs from a hard drive because RAM…", ["Loses its contents when power is off", "Holds files forever", "Is always larger", "Cannot be upgraded"], "Loses its contents when power is off", "Medium", "RAM is volatile working memory; storage is persistent."),
  q("tec", 6, "Technology", "Programming", "A 'bug' in programming refers to…", ["An error in the code", "A cooling fan", "A network cable", "A backup file"], "An error in the code", "Easy", "The term dates to a moth found in an early relay computer."),
  q("tec", 7, "Technology", "Programming", "A loop in a program is used to…", ["Repeat instructions", "Delete files", "Print a page", "Encrypt data"], "Repeat instructions", "Easy", "Loops repeat a block until a condition changes."),
  q("tec", 8, "Technology", "Programming", "A variable in code is best described as…", ["A named container for a value", "A physical chip", "A screen pixel", "A password"], "A named container for a value", "Medium", "Variables label values so code can reuse and change them."),
  q("tec", 9, "Technology", "Programming", "Which language is primarily used to style web pages?", ["CSS", "Python", "SQL", "C++"], "CSS", "Medium", "CSS describes how HTML elements should be presented."),
  q("tec", 10, "Technology", "AI", "Machine learning systems mainly learn from…", ["Data", "Magnets", "Sunlight", "Random noise alone"], "Data", "Easy", "Models adjust their parameters by finding patterns in data."),
  q("tec", 11, "Technology", "AI", "True or False: an AI model can repeat biases present in its training data.", TF, "True", "Medium", "Models mirror the data they learn from, including its biases."),
  q("tec", 12, "Technology", "AI", "The Turing Test asks whether a machine can…", ["Converse indistinguishably from a human", "Lift heavy weights", "Calculate faster than a human", "Repair itself"], "Converse indistinguishably from a human", "Hard", "Turing proposed conversation as a practical test of machine intelligence."),
  q("tec", 13, "Technology", "Networks", "What does the 'www' in a web address stand for?", ["World Wide Web", "Wide World Wire", "Web Work Widget", "World Web Works"], "World Wide Web", "Easy", "Tim Berners-Lee's World Wide Web launched publicly in 1991."),
  q("tec", 14, "Technology", "Networks", "An IP address is used to…", ["Identify a device on a network", "Store passwords", "Compress images", "Cool a server"], "Identify a device on a network", "Medium", "Routing depends on each device having an addressable identity."),
  q("tec", 15, "Technology", "Security", "The safest of these passwords is…", ["A long random passphrase", "password123", "Your birthday", "1234"], "A long random passphrase", "Easy", "Length and unpredictability defeat guessing attacks."),
  q("tec", 16, "Technology", "Security", "Encryption protects data by…", ["Scrambling it so only a key can read it", "Deleting it", "Renaming the file", "Hiding the folder"], "Scrambling it so only a key can read it", "Medium", "Ciphertext is unreadable without the correct key."),
  q("tec", 17, "Technology", "Engineering", "A prototype is built in order to…", ["Test an idea before full production", "Replace the final product", "Sell immediately", "Store spare parts"], "Test an idea before full production", "Medium", "Prototypes surface design flaws cheaply and early."),
  q("tec", 18, "Technology", "Engineering", "3D printing builds objects by…", ["Adding material layer by layer", "Cutting from a block", "Melting metal in a mould", "Weaving fibres"], "Adding material layer by layer", "Medium", "It is also called additive manufacturing."),
  q("tec", 19, "Technology", "Digital", "A QR code stores information as…", ["A two-dimensional pattern", "A magnetic strip", "A sound signal", "A radio pulse"], "A two-dimensional pattern", "Easy", "Cameras decode the black-and-white grid into text or a link."),
  q("tec", 20, "Technology", "Application", "Your app runs slowly on a phone but fine on a laptop. The most likely cause is…", ["Limited device resources", "The alphabet used", "The screen colour", "The Wi-Fi password"], "Limited device resources", "Hard", "Phones have tighter CPU, memory and power budgets."),

  /* -------------------------------- Nature -------------------------------- */
  q("nat", 1, "Nature", "Plants", "Photosynthesis converts light energy into…", ["Chemical energy", "Sound", "Magnetism", "Static"], "Chemical energy", "Easy", "Plants store light energy as chemical energy in sugars."),
  q("nat", 2, "Nature", "Singapore", "Which habitat is Singapore's Sungei Buloh best known for?", ["Mangrove wetlands", "Alpine tundra", "Desert dunes", "Coral caves"], "Mangrove wetlands", "Medium", "Sungei Buloh protects mangrove wetlands and migratory birds."),
  q("nat", 3, "Nature", "Animals", "Which of these animals is a mammal?", ["Dolphin", "Shark", "Crocodile", "Tuna"], "Dolphin", "Easy", "Dolphins breathe air, are warm-blooded and nurse their young."),
  q("nat", 4, "Nature", "Animals", "A group of ants living together is called a…", ["Colony", "Herd", "Flock", "Pod"], "Colony", "Easy", "Ant colonies divide labour between queens, workers and soldiers."),
  q("nat", 5, "Nature", "Animals", "True or False: bats are the only mammals capable of true flight.", TF, "True", "Medium", "Other 'flying' mammals only glide."),
  q("nat", 6, "Nature", "Animals", "Amphibians are distinctive because they…", ["Live partly in water and partly on land", "Have feathers", "Are always venomous", "Never lay eggs"], "Live partly in water and partly on land", "Medium", "Most begin life as aquatic larvae before maturing on land."),
  q("nat", 7, "Nature", "Plants", "Which part of a plant usually absorbs water?", ["Roots", "Petals", "Leaves", "Bark"], "Roots", "Easy", "Root hairs draw water and minerals from the soil."),
  q("nat", 8, "Nature", "Plants", "Pollination most often happens with help from…", ["Insects", "Earthquakes", "Moonlight", "Lightning"], "Insects", "Easy", "Bees and other insects carry pollen between flowers."),
  q("nat", 9, "Nature", "Ecosystems", "In a food chain, plants are usually the…", ["Producers", "Predators", "Decomposers", "Scavengers"], "Producers", "Easy", "Producers make their own food and feed everything above them."),
  q("nat", 10, "Nature", "Ecosystems", "Which organisms break down dead material and return nutrients to soil?", ["Decomposers", "Herbivores", "Apex predators", "Pollinators"], "Decomposers", "Medium", "Fungi and bacteria recycle nutrients back into the ecosystem."),
  q("nat", 11, "Nature", "Ecosystems", "Coral reefs are often called the rainforests of the sea because they…", ["Support enormous biodiversity", "Grow the tallest trees", "Produce all rainfall", "Contain fresh water"], "Support enormous biodiversity", "Medium", "Reefs cover little seabed but shelter a quarter of marine species."),
  q("nat", 12, "Nature", "Conservation", "An 'endangered' species is one that…", ["Risks extinction", "Has just been discovered", "Is very common", "Lives only in zoos"], "Risks extinction", "Easy", "Endangered species face a high risk of dying out in the wild."),
  q("nat", 13, "Nature", "Conservation", "The single biggest driver of species loss worldwide is…", ["Habitat destruction", "Photography", "Birdsong", "Rainbows"], "Habitat destruction", "Hard", "When habitat disappears, populations have nowhere to live."),
  q("nat", 14, "Nature", "Conservation", "Which action most directly reduces plastic waste?", ["Reusing a water bottle", "Printing more receipts", "Leaving lights on", "Buying bottled water daily"], "Reusing a water bottle", "Easy", "Reuse prevents single-use plastic from being made at all."),
  q("nat", 15, "Nature", "Earth Science", "The water cycle stage where vapour becomes liquid is called…", ["Condensation", "Evaporation", "Erosion", "Sublimation"], "Condensation", "Medium", "Cooling vapour condenses into cloud droplets."),
  q("nat", 16, "Nature", "Earth Science", "Earthquakes are caused mainly by movement of…", ["Tectonic plates", "Ocean tides", "Clouds", "Tree roots"], "Tectonic plates", "Easy", "Stress released along faults between plates shakes the ground."),
  q("nat", 17, "Nature", "Earth Science", "Which gas do we most associate with the greenhouse effect?", ["Carbon dioxide", "Helium", "Neon", "Argon"], "Carbon dioxide", "Easy", "CO2 traps heat radiated from the Earth's surface."),
  q("nat", 18, "Nature", "Earth Science", "Singapore's climate is best described as…", ["Tropical rainforest", "Mediterranean", "Polar", "Arid desert"], "Tropical rainforest", "Medium", "It is hot and humid year round with abundant rainfall."),
  q("nat", 19, "Nature", "Identification", "An animal that eats only plants is called a…", ["Herbivore", "Carnivore", "Omnivore", "Detritivore"], "Herbivore", "Easy", "Herbivores feed exclusively on plant material."),
  q("nat", 20, "Nature", "Application", "A garden pond fills with algae after fertiliser runoff. This is an example of…", ["Nutrient pollution", "Deforestation", "Desertification", "Ozone depletion"], "Nutrient pollution", "Hard", "Excess nutrients trigger algal blooms that starve water of oxygen."),

  /* ------------------------------- Fantasy -------------------------------- */
  q("fan", 1, "Fantasy", "Literature", "In classic storytelling, what is a 'quest narrative' built around?", ["A journey toward a goal", "A single room", "A recipe", "A ledger"], "A journey toward a goal", "Easy", "Quest narratives follow a hero travelling toward a meaningful goal."),
  q("fan", 2, "Fantasy", "Literature", "Which term describes an invented world with its own rules and history?", ["Secondary world", "Footnote", "Index", "Errata"], "Secondary world", "Medium", "Tolkien called invented settings 'secondary worlds'."),
  q("fan", 3, "Fantasy", "Literature", "Who wrote The Lord of the Rings?", ["J. R. R. Tolkien", "C. S. Lewis", "Ursula K. Le Guin", "Terry Pratchett"], "J. R. R. Tolkien", "Easy", "Tolkien published the trilogy between 1954 and 1955."),
  q("fan", 4, "Fantasy", "Literature", "Narnia is entered, famously, through a…", ["Wardrobe", "Mirror", "Well", "Painting of a ship"], "Wardrobe", "Easy", "The Lion, the Witch and the Wardrobe opens the passage."),
  q("fan", 5, "Fantasy", "Literature", "In Earthsea, magic works through the power of…", ["True names", "Gunpowder", "Star charts", "Coins"], "True names", "Hard", "Le Guin's wizards command a thing only by knowing its true name."),
  q("fan", 6, "Fantasy", "Mythology", "In Greek mythology, who is king of the gods?", ["Zeus", "Apollo", "Hades", "Ares"], "Zeus", "Easy", "Zeus rules Olympus and wields the thunderbolt."),
  q("fan", 7, "Fantasy", "Mythology", "Thor belongs to which mythology?", ["Norse", "Egyptian", "Aztec", "Celtic"], "Norse", "Easy", "Thor is the Norse god of thunder, son of Odin."),
  q("fan", 8, "Fantasy", "Mythology", "The phoenix is best known for…", ["Rising reborn from its ashes", "Turning water to stone", "Guarding the moon", "Weaving fate"], "Rising reborn from its ashes", "Medium", "The phoenix is an enduring symbol of renewal."),
  q("fan", 9, "Fantasy", "Mythology", "In Egyptian myth, Anubis is associated with…", ["The dead and mummification", "The harvest", "Ocean storms", "Blacksmithing"], "The dead and mummification", "Medium", "The jackal-headed god guided souls and guarded tombs."),
  q("fan", 10, "Fantasy", "Mythology", "The Minotaur was kept inside a…", ["Labyrinth", "Tower", "Ship", "Temple garden"], "Labyrinth", "Medium", "Daedalus built the maze beneath Knossos to contain it."),
  q("fan", 11, "Fantasy", "Folklore", "In Southeast Asian folklore, the Merlion combines which two creatures?", ["A lion and a fish", "An eagle and a snake", "A tiger and a bird", "A horse and a dragon"], "A lion and a fish", "Easy", "The lion head recalls Singapura; the fish tail recalls Temasek."),
  q("fan", 12, "Fantasy", "Folklore", "Malay folklore's pontianak is a type of…", ["Spirit", "Sword", "Mountain", "Festival"], "Spirit", "Medium", "It is a well-known vengeful spirit of regional ghost stories."),
  q("fan", 13, "Fantasy", "Folklore", "Chinese dragons are traditionally seen as…", ["Auspicious and linked to water", "Purely evil", "Mechanical beings", "Invisible"], "Auspicious and linked to water", "Medium", "They bring rain and good fortune, unlike many Western dragons."),
  q("fan", 14, "Fantasy", "Legends", "King Arthur is associated with which round object?", ["The Round Table", "The Golden Compass", "The Iron Wheel", "The Silver Coin"], "The Round Table", "Easy", "Its shape meant no knight sat above another."),
  q("fan", 15, "Fantasy", "Legends", "Excalibur is a legendary…", ["Sword", "Crown", "Horse", "Book"], "Sword", "Easy", "The sword marks Arthur's right to rule."),
  q("fan", 16, "Fantasy", "Magical Traditions", "An alchemist traditionally sought to turn base metal into…", ["Gold", "Glass", "Salt", "Paper"], "Gold", "Medium", "Transmutation and the philosopher's stone were alchemy's great goals."),
  q("fan", 17, "Fantasy", "Magical Traditions", "A 'grimoire' is a book of…", ["Spells and magical instruction", "Maps", "Recipes for bread", "Ship logs"], "Spells and magical instruction", "Medium", "Grimoires collect rituals, symbols and invocations."),
  q("fan", 18, "Fantasy", "Craft", "True or False: worldbuilding means inventing a setting's rules, history and cultures.", TF, "True", "Easy", "Consistent internal rules make an invented world believable."),
  q("fan", 19, "Fantasy", "Craft", "A 'deus ex machina' ending is criticised because it…", ["Resolves the plot with an unearned rescue", "Takes too long", "Uses too much dialogue", "Has no villain"], "Resolves the plot with an unearned rescue", "Hard", "The solution arrives from outside the story's own logic."),
  q("fan", 20, "Fantasy", "Application", "A story's magic has a clear cost and limit. This is usually called a…", ["Hard magic system", "Soft reboot", "Frame story", "Prologue"], "Hard magic system", "Hard", "Defined rules and costs let readers anticipate what magic can do."),

  /* ------------------------------ Languages -------------------------------- */
  q("lan", 1, "Languages", "Vocabulary", "A word with the same spelling but different meanings is a…", ["Homonym", "Synonym", "Acronym", "Antonym"], "Homonym", "Medium", "Homonyms share form but differ in meaning."),
  q("lan", 2, "Languages", "Singapore", "Which of these is one of Singapore's four official languages?", ["Tamil", "Latin", "Dutch", "Swahili"], "Tamil", "Easy", "English, Malay, Mandarin and Tamil are official languages."),
  q("lan", 3, "Languages", "Grammar", "A word that describes a noun is a…", ["Adjective", "Verb", "Adverb", "Conjunction"], "Adjective", "Easy", "Adjectives modify nouns: a quiet library."),
  q("lan", 4, "Languages", "Grammar", "A verb expresses…", ["An action or state", "A place only", "A colour", "A number"], "An action or state", "Easy", "Verbs carry the action or state of being in a sentence."),
  q("lan", 5, "Languages", "Vocabulary", "'Big' and 'large' are examples of…", ["Synonyms", "Antonyms", "Homophones", "Prefixes"], "Synonyms", "Easy", "Synonyms share a similar meaning."),
  q("lan", 6, "Languages", "Vocabulary", "The prefix 'bi-' means…", ["Two", "Before", "Against", "Under"], "Two", "Medium", "Bilingual, bicycle, bimonthly all involve two."),
  q("lan", 7, "Languages", "Writing", "A metaphor differs from a simile because it…", ["Omits 'like' or 'as'", "Always rhymes", "Must be true", "Uses numbers"], "Omits 'like' or 'as'", "Medium", "A metaphor states the comparison directly."),
  q("lan", 8, "Languages", "Writing", "The main idea of a paragraph is usually carried by its…", ["Topic sentence", "Page number", "Last comma", "Footnote"], "Topic sentence", "Medium", "The topic sentence announces what the paragraph will argue."),
  q("lan", 9, "Languages", "World Languages", "Which language has the most native speakers worldwide?", ["Mandarin Chinese", "French", "Russian", "Korean"], "Mandarin Chinese", "Hard", "Mandarin leads by native speakers; English leads by total speakers."),
  q("lan", 10, "Languages", "Scripts", "Arabic script is traditionally written…", ["Right to left", "Left to right", "Top to bottom only", "In a spiral"], "Right to left", "Medium", "Arabic and Hebrew both run right to left."),
  q("lan", 11, "Languages", "Etymology", "Etymology is the study of…", ["Word origins", "Handwriting", "Grammar tests", "Public speaking"], "Word origins", "Medium", "Etymology traces how words entered and changed in a language."),
  q("lan", 12, "Languages", "Application", "A dictionary entry's pronunciation guide helps you…", ["Say the word correctly", "Spell it backwards", "Date the word", "Translate a whole book"], "Say the word correctly", "Easy", "Phonetic symbols show the sounds of the word."),

  /* ------------------------------- Business -------------------------------- */
  q("bus", 1, "Business", "Finance", "Revenue minus costs equals…", ["Profit", "Equity", "Inventory", "Tax"], "Profit", "Easy", "Profit is what remains after costs are subtracted from revenue."),
  q("bus", 2, "Business", "Economics", "When supply falls and demand stays the same, prices usually…", ["Rise", "Fall", "Vanish", "Freeze"], "Rise", "Medium", "Scarcity relative to demand pushes prices up."),
  q("bus", 3, "Business", "Finance", "A budget is best described as…", ["A plan for income and spending", "A type of loan", "A tax form", "A sales receipt"], "A plan for income and spending", "Easy", "Budgets allocate limited money across planned needs."),
  q("bus", 4, "Business", "Finance", "Compound interest means interest is earned on…", ["Both principal and past interest", "Principal only", "Losses only", "Tax refunds"], "Both principal and past interest", "Medium", "Compounding accelerates growth over time."),
  q("bus", 5, "Business", "Entrepreneurship", "A start-up's 'runway' refers to…", ["How long its money lasts", "Its office length", "Its logo design", "Its staff count"], "How long its money lasts", "Hard", "Runway is cash divided by monthly burn rate."),
  q("bus", 6, "Business", "Marketing", "A brand's target audience is…", ["The group it aims to reach", "Its accounting team", "Its landlord", "Its printer"], "The group it aims to reach", "Easy", "Messaging is designed around this specific group."),
  q("bus", 7, "Business", "Management", "Delegation means…", ["Assigning work to others", "Doing everything yourself", "Cancelling a project", "Hiring only friends"], "Assigning work to others", "Easy", "Good delegation matches tasks to the right skills."),
  q("bus", 8, "Business", "Economics", "Inflation describes…", ["A general rise in prices", "A drop in population", "A stock split", "A tax rebate"], "A general rise in prices", "Medium", "Inflation reduces what each dollar can buy."),
  q("bus", 9, "Business", "Finance", "An asset is something that…", ["Has economic value you own", "You owe to others", "Always loses money", "Cannot be sold"], "Has economic value you own", "Medium", "Liabilities are owed; assets are owned."),
  q("bus", 10, "Business", "Application", "A shop sells at a loss every month. The most direct fix is to…", ["Raise prices or cut costs", "Print more receipts", "Repaint the sign", "Open later"], "Raise prices or cut costs", "Medium", "Losses close only when revenue exceeds costs."),
  q("bus", 11, "Business", "Ethics", "True or False: businesses can have responsibilities beyond profit.", TF, "True", "Easy", "Stakeholders include staff, customers, community and environment."),
  q("bus", 12, "Business", "Strategy", "A SWOT analysis examines strengths, weaknesses, opportunities and…", ["Threats", "Taxes", "Trends", "Trademarks"], "Threats", "Hard", "SWOT pairs internal factors with external ones."),

  /* --------------------------------- Arts ---------------------------------- */
  q("art", 1, "Arts", "Music", "In music, 'tempo' refers to…", ["Speed", "Loudness", "Pitch", "Colour"], "Speed", "Easy", "Tempo is how fast or slow a piece is played."),
  q("art", 2, "Arts", "Music", "Which of these is a string instrument?", ["Violin", "Flute", "Trumpet", "Snare drum"], "Violin", "Easy", "The violin produces sound from bowed or plucked strings."),
  q("art", 3, "Arts", "Painting", "Who painted the Mona Lisa?", ["Leonardo da Vinci", "Michelangelo", "Vincent van Gogh", "Claude Monet"], "Leonardo da Vinci", "Easy", "Leonardo worked on it in the early 1500s."),
  q("art", 4, "Arts", "Colour", "Mixing blue and yellow paint produces…", ["Green", "Purple", "Orange", "Grey"], "Green", "Easy", "Blue and yellow are subtractive primaries that make green."),
  q("art", 5, "Arts", "Painting", "Impressionism is known for…", ["Capturing light and fleeting moments", "Exact photographic realism", "Only black and white", "Sculpting marble"], "Capturing light and fleeting moments", "Medium", "Monet and peers painted quickly, outdoors, chasing changing light."),
  q("art", 6, "Arts", "Theatre", "A soliloquy is a speech delivered…", ["By a character alone on stage", "By the whole cast", "By the audience", "Before the play begins"], "By a character alone on stage", "Medium", "It reveals a character's private thoughts."),
  q("art", 7, "Arts", "Photography", "A camera's aperture controls…", ["How much light enters", "The file name", "The shutter colour", "The lens weight"], "How much light enters", "Medium", "Aperture also shapes depth of field."),
  q("art", 8, "Arts", "Design", "Negative space in design refers to…", ["The empty area around a subject", "A printing error", "A dark colour", "A missing font"], "The empty area around a subject", "Hard", "Skilled use of empty space gives a composition room to breathe."),
  q("art", 9, "Arts", "Architecture", "A dome is primarily used to…", ["Span a space without internal columns", "Store water", "Reduce daylight", "Support a fence"], "Span a space without internal columns", "Hard", "Domes distribute load outward, opening the interior."),
  q("art", 10, "Arts", "Music", "A composer of the Baroque era was…", ["Johann Sebastian Bach", "Igor Stravinsky", "Claude Debussy", "Philip Glass"], "Johann Sebastian Bach", "Medium", "Bach's work sits at the height of the Baroque period."),
  q("art", 11, "Arts", "Craft", "Batik is a textile art that uses…", ["Wax-resist dyeing", "Metal casting", "Glass blowing", "Stone carving"], "Wax-resist dyeing", "Medium", "It is a celebrated craft across the Malay Archipelago."),
  q("art", 12, "Arts", "Application", "You want a poster's title to stand out. The most effective change is…", ["Increase contrast and size", "Use ten fonts", "Shrink it", "Match it to the background"], "Increase contrast and size", "Easy", "Visual hierarchy is built with contrast, scale and space."),
];

/** Compact constructor keeping the pool readable; rewards scale with difficulty. */
function q(
  prefix: string,
  n: number,
  domain: KnowledgeDomain,
  category: string,
  question: string,
  answers: string[],
  correctAnswer: string,
  difficulty: QuestionDifficulty,
  explanation: string,
): GuardianQuestion {
  const xp = difficulty === "Easy" ? 10 : difficulty === "Medium" ? 15 : 25;
  const damage = difficulty === "Easy" ? 55 : difficulty === "Medium" ? 70 : 90;
  return {
    questionId: `gq-${prefix}-${n}`,
    domain,
    category,
    question,
    answers,
    correctAnswer,
    difficulty,
    explanation,
    xpReward: xp,
    damageValue: damage,
  };
}

/* ------------------------------- selection -------------------------------- */

export const GUARDIAN_BATTLE_QUESTIONS = 8;

const DIFFICULTY_LEVEL: Record<QuestionDifficulty, 1 | 2 | 3> = {
  Easy: 1,
  Medium: 2,
  Hard: 3,
};

function shuffle<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

/** Every question a given Guardian may be asked. */
export function guardianPool(guardianId: string, domain: KnowledgeDomain): GuardianQuestion[] {
  return GUARDIAN_QUESTION_POOL.filter(
    (item) => item.domain === domain && (!item.guardianId || item.guardianId === guardianId),
  );
}

/** Questions asked in each Guardian's previous battle, so they can be avoided. */
const lastAsked = new Map<string, string[]>();

export function rememberAsked(guardianId: string, questionIds: string[]) {
  lastAsked.set(guardianId, questionIds);
}

/**
 * Randomised, unique selection for one battle. Questions from the player's
 * previous battle with this Guardian are pushed to the back of the queue and
 * only reused when the pool is too small to avoid them.
 */
export function selectBattleQuestions(
  guardianId: string,
  domain: KnowledgeDomain,
  count = GUARDIAN_BATTLE_QUESTIONS,
): GuardianQuestion[] {
  const pool = guardianPool(guardianId, domain);
  const recent = new Set(lastAsked.get(guardianId) ?? []);
  const fresh = shuffle(pool.filter((item) => !recent.has(item.questionId)));
  const repeats = shuffle(pool.filter((item) => recent.has(item.questionId)));
  const picked = [...fresh, ...repeats].slice(0, Math.min(count, pool.length));
  rememberAsked(guardianId, picked.map((item) => item.questionId));
  return picked;
}

/** Adapts a pool question to the runtime quiz shape, shuffling the answers. */
export function toQuizQuestion(item: GuardianQuestion): QuizQuestion & {
  category: string;
  xpReward: number;
  damageValue: number;
  difficultyLabel: QuestionDifficulty;
} {
  const choices = shuffle(item.answers);
  return {
    id: item.questionId,
    domain: item.domain,
    prompt: item.question,
    choices,
    answerIndex: choices.indexOf(item.correctAnswer),
    explanation: item.explanation,
    difficulty: DIFFICULTY_LEVEL[item.difficulty],
    category: item.category,
    xpReward: item.xpReward,
    damageValue: item.damageValue,
    difficultyLabel: item.difficulty,
  };
}

/** Full battle set, already adapted for the battle engine. */
export function buildGuardianQuiz(
  guardianId: string,
  domain: KnowledgeDomain,
  count = GUARDIAN_BATTLE_QUESTIONS,
) {
  return selectBattleQuestions(guardianId, domain, count).map(toQuizQuestion);
}
