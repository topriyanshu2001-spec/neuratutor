/**
 * COMPLETE NEET SYLLABUS
 * Question targets calculated to hit 300-400 per subject:
 * Biology:   38 chapters × 11q = 418
 * Chemistry: 29 chapters × 12q = 348
 * Physics:   19 chapters × 16q = 304
 */

export const NEET_CHAPTERS = {
  Biology: {
    subject: "Biology",
    color: "#22c55e",
    icon: "🧬",
    examWeight: 50,
    targetQuestions: 400,
    qPerChapter: 11,
    chapters: [
      { id: "bio_01", name: "The Living World",                          class: 11, unit: "Diversity",         priority: 2 },
      { id: "bio_02", name: "Biological Classification",                 class: 11, unit: "Diversity",         priority: 3 },
      { id: "bio_03", name: "Plant Kingdom",                             class: 11, unit: "Diversity",         priority: 3 },
      { id: "bio_04", name: "Animal Kingdom",                            class: 11, unit: "Diversity",         priority: 3 },
      { id: "bio_05", name: "Morphology of Flowering Plants",            class: 11, unit: "Structure",         priority: 3 },
      { id: "bio_06", name: "Anatomy of Flowering Plants",               class: 11, unit: "Structure",         priority: 2 },
      { id: "bio_07", name: "Structural Organisation in Animals",        class: 11, unit: "Structure",         priority: 2 },
      { id: "bio_08", name: "Cell: The Unit of Life",                    class: 11, unit: "Cell",              priority: 3 },
      { id: "bio_09", name: "Biomolecules",                              class: 11, unit: "Cell",              priority: 3 },
      { id: "bio_10", name: "Cell Cycle and Cell Division",              class: 11, unit: "Cell",              priority: 3 },
      { id: "bio_11", name: "Transport in Plants",                       class: 11, unit: "Plant Physiology",  priority: 2 },
      { id: "bio_12", name: "Mineral Nutrition",                         class: 11, unit: "Plant Physiology",  priority: 2 },
      { id: "bio_13", name: "Photosynthesis in Higher Plants",           class: 11, unit: "Plant Physiology",  priority: 3 },
      { id: "bio_14", name: "Respiration in Plants",                     class: 11, unit: "Plant Physiology",  priority: 3 },
      { id: "bio_15", name: "Plant Growth and Development",              class: 11, unit: "Plant Physiology",  priority: 2 },
      { id: "bio_16", name: "Digestion and Absorption",                  class: 11, unit: "Human Physiology",  priority: 3 },
      { id: "bio_17", name: "Breathing and Exchange of Gases",           class: 11, unit: "Human Physiology",  priority: 3 },
      { id: "bio_18", name: "Body Fluids and Circulation",               class: 11, unit: "Human Physiology",  priority: 3 },
      { id: "bio_19", name: "Excretory Products and Elimination",        class: 11, unit: "Human Physiology",  priority: 3 },
      { id: "bio_20", name: "Locomotion and Movement",                   class: 11, unit: "Human Physiology",  priority: 2 },
      { id: "bio_21", name: "Neural Control and Coordination",           class: 11, unit: "Human Physiology",  priority: 3 },
      { id: "bio_22", name: "Chemical Coordination and Integration",     class: 11, unit: "Human Physiology",  priority: 3 },
      { id: "bio_23", name: "Reproduction in Organisms",                 class: 12, unit: "Reproduction",      priority: 2 },
      { id: "bio_24", name: "Sexual Reproduction in Flowering Plants",   class: 12, unit: "Reproduction",      priority: 3 },
      { id: "bio_25", name: "Human Reproduction",                        class: 12, unit: "Reproduction",      priority: 3 },
      { id: "bio_26", name: "Reproductive Health",                       class: 12, unit: "Reproduction",      priority: 2 },
      { id: "bio_27", name: "Principles of Inheritance and Variation",   class: 12, unit: "Genetics",          priority: 3 },
      { id: "bio_28", name: "Molecular Basis of Inheritance",            class: 12, unit: "Genetics",          priority: 3 },
      { id: "bio_29", name: "Evolution",                                 class: 12, unit: "Genetics",          priority: 2 },
      { id: "bio_30", name: "Human Health and Disease",                  class: 12, unit: "Welfare",           priority: 3 },
      { id: "bio_31", name: "Strategies for Enhancement in Food Production", class: 12, unit: "Welfare",      priority: 2 },
      { id: "bio_32", name: "Microbes in Human Welfare",                 class: 12, unit: "Welfare",           priority: 3 },
      { id: "bio_33", name: "Biotechnology: Principles and Processes",   class: 12, unit: "Biotechnology",    priority: 3 },
      { id: "bio_34", name: "Biotechnology and its Applications",        class: 12, unit: "Biotechnology",    priority: 3 },
      { id: "bio_35", name: "Organisms and Populations",                 class: 12, unit: "Ecology",           priority: 2 },
      { id: "bio_36", name: "Ecosystem",                                 class: 12, unit: "Ecology",           priority: 3 },
      { id: "bio_37", name: "Biodiversity and Conservation",             class: 12, unit: "Ecology",           priority: 2 },
      { id: "bio_38", name: "Environmental Issues",                      class: 12, unit: "Ecology",           priority: 1 },
    ],
  },

  Chemistry: {
    subject: "Chemistry",
    color: "#f59e0b",
    icon: "⚗️",
    examWeight: 25,
    targetQuestions: 350,
    qPerChapter: 12,
    chapters: [
      { id: "chem_01", name: "Some Basic Concepts of Chemistry",        class: 11, unit: "Physical",   priority: 2 },
      { id: "chem_02", name: "Structure of Atom",                       class: 11, unit: "Physical",   priority: 3 },
      { id: "chem_03", name: "Classification of Elements and Periodicity", class: 11, unit: "Physical", priority: 3 },
      { id: "chem_04", name: "Chemical Bonding and Molecular Structure", class: 11, unit: "Physical",  priority: 3 },
      { id: "chem_05", name: "States of Matter",                        class: 11, unit: "Physical",   priority: 2 },
      { id: "chem_06", name: "Thermodynamics",                          class: 11, unit: "Physical",   priority: 3 },
      { id: "chem_07", name: "Equilibrium",                             class: 11, unit: "Physical",   priority: 3 },
      { id: "chem_08", name: "Redox Reactions",                         class: 11, unit: "Physical",   priority: 2 },
      { id: "chem_09", name: "Hydrogen",                                class: 11, unit: "Inorganic",  priority: 1 },
      { id: "chem_10", name: "The s-Block Elements",                    class: 11, unit: "Inorganic",  priority: 3 },
      { id: "chem_11", name: "The p-Block Elements Class 11",           class: 11, unit: "Inorganic",  priority: 3 },
      { id: "chem_12", name: "Organic Chemistry Basic Principles",      class: 11, unit: "Organic",    priority: 3 },
      { id: "chem_13", name: "Hydrocarbons",                            class: 11, unit: "Organic",    priority: 3 },
      { id: "chem_14", name: "Environmental Chemistry",                 class: 11, unit: "Organic",    priority: 1 },
      { id: "chem_15", name: "Solutions",                               class: 12, unit: "Physical",   priority: 3 },
      { id: "chem_16", name: "Electrochemistry",                        class: 12, unit: "Physical",   priority: 3 },
      { id: "chem_17", name: "Chemical Kinetics",                       class: 12, unit: "Physical",   priority: 3 },
      { id: "chem_18", name: "Surface Chemistry",                       class: 12, unit: "Physical",   priority: 2 },
      { id: "chem_19", name: "General Principles of Isolation of Elements", class: 12, unit: "Inorganic", priority: 2 },
      { id: "chem_20", name: "The p-Block Elements Class 12",           class: 12, unit: "Inorganic",  priority: 3 },
      { id: "chem_21", name: "The d and f Block Elements",              class: 12, unit: "Inorganic",  priority: 3 },
      { id: "chem_22", name: "Coordination Compounds",                  class: 12, unit: "Inorganic",  priority: 3 },
      { id: "chem_23", name: "Haloalkanes and Haloarenes",              class: 12, unit: "Organic",    priority: 3 },
      { id: "chem_24", name: "Alcohols Phenols and Ethers",             class: 12, unit: "Organic",    priority: 3 },
      { id: "chem_25", name: "Aldehydes Ketones and Carboxylic Acids",  class: 12, unit: "Organic",    priority: 3 },
      { id: "chem_26", name: "Amines",                                  class: 12, unit: "Organic",    priority: 3 },
      { id: "chem_27", name: "Biomolecules",                            class: 12, unit: "Organic",    priority: 3 },
      { id: "chem_28", name: "Polymers",                                class: 12, unit: "Organic",    priority: 2 },
      { id: "chem_29", name: "Chemistry in Everyday Life",              class: 12, unit: "Organic",    priority: 2 },
    ],
  },

  Physics: {
    subject: "Physics",
    color: "#3b82f6",
    icon: "⚡",
    examWeight: 25,
    targetQuestions: 300,
    qPerChapter: 16,
    chapters: [
      { id: "phy_01", name: "Physical World and Measurement",           class: 11, unit: "Mechanics",       priority: 1 },
      { id: "phy_02", name: "Kinematics",                               class: 11, unit: "Mechanics",       priority: 3 },
      { id: "phy_03", name: "Laws of Motion",                           class: 11, unit: "Mechanics",       priority: 3 },
      { id: "phy_04", name: "Work Energy and Power",                    class: 11, unit: "Mechanics",       priority: 3 },
      { id: "phy_05", name: "Motion of System of Particles",            class: 11, unit: "Mechanics",       priority: 2 },
      { id: "phy_06", name: "Gravitation",                              class: 11, unit: "Mechanics",       priority: 3 },
      { id: "phy_07", name: "Properties of Bulk Matter",                class: 11, unit: "Mechanics",       priority: 2 },
      { id: "phy_08", name: "Thermodynamics",                           class: 11, unit: "Thermodynamics",  priority: 3 },
      { id: "phy_09", name: "Kinetic Theory of Gases",                  class: 11, unit: "Thermodynamics",  priority: 3 },
      { id: "phy_10", name: "Oscillations and Waves",                   class: 11, unit: "Waves",           priority: 3 },
      { id: "phy_11", name: "Electrostatics",                           class: 12, unit: "Electromagnetism", priority: 3 },
      { id: "phy_12", name: "Current Electricity",                      class: 12, unit: "Electromagnetism", priority: 3 },
      { id: "phy_13", name: "Magnetic Effects of Current",              class: 12, unit: "Electromagnetism", priority: 3 },
      { id: "phy_14", name: "Electromagnetic Induction and AC",         class: 12, unit: "Electromagnetism", priority: 3 },
      { id: "phy_15", name: "Electromagnetic Waves",                    class: 12, unit: "Electromagnetism", priority: 2 },
      { id: "phy_16", name: "Optics",                                   class: 12, unit: "Optics",          priority: 3 },
      { id: "phy_17", name: "Dual Nature of Radiation and Matter",      class: 12, unit: "Modern Physics",  priority: 3 },
      { id: "phy_18", name: "Atoms and Nuclei",                        class: 12, unit: "Modern Physics",  priority: 3 },
      { id: "phy_19", name: "Electronic Devices",                       class: 12, unit: "Modern Physics",  priority: 2 },
    ],
  },
};

// Flat list sorted by priority (high first)
export const ALL_CHAPTERS = Object.values(NEET_CHAPTERS)
  .flatMap((s) => s.chapters.map((ch) => ({ ...ch, subject: s.subject, qTarget: s.qPerChapter })))
  .sort((a, b) => b.priority - a.priority);

export const CHAPTER_MAP = Object.fromEntries(ALL_CHAPTERS.map((c) => [c.id, c]));

export const STATS = {
  totalChapters: ALL_CHAPTERS.length,
  biology: NEET_CHAPTERS.Biology.chapters.length,
  chemistry: NEET_CHAPTERS.Chemistry.chapters.length,
  physics: NEET_CHAPTERS.Physics.chapters.length,
  estimatedQuestions: {
    biology:   NEET_CHAPTERS.Biology.chapters.length   * NEET_CHAPTERS.Biology.qPerChapter,
    chemistry: NEET_CHAPTERS.Chemistry.chapters.length * NEET_CHAPTERS.Chemistry.qPerChapter,
    physics:   NEET_CHAPTERS.Physics.chapters.length   * NEET_CHAPTERS.Physics.qPerChapter,
  },
};
