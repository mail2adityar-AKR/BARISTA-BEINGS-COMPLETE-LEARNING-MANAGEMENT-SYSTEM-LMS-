export const ACADEMY_MEDIA = {
  heroTraining: '/src/assets/images/hero_barista_training_1798698929765.jpg',
  espressoBarista: '/src/assets/images/course_espresso_barista_1798698929676.jpg',
  latteArt: '/src/assets/images/course_latte_art_1798698928724.jpg',
  manualBrewing: '/src/assets/images/course_manual_brewing_1798698931385.jpg',
  cafeStartup: '/src/assets/images/course_cafe_startup_1798698931216.jpg',
  trainerLead: '/src/assets/images/trainer_portrait_lead_1798698931501.jpg',
} as const;

export const COURSE_IMAGE_BY_KEY: Record<string, string> = {
  espresso: ACADEMY_MEDIA.espressoBarista,
  latte: ACADEMY_MEDIA.latteArt,
  brewing: ACADEMY_MEDIA.manualBrewing,
  lab: ACADEMY_MEDIA.cafeStartup,
  hero: ACADEMY_MEDIA.heroTraining,
};
