// Static UI labels & local thumbnails mapped directly to backend ExperienceCategory enum values.
// Matches com.jetbrains.experience.enums.ExperienceCategory — contains NO mock experiences or fake stats.
export const CATEGORIES = [
  { id: 'all', enumValue: null, name: 'All Activities', photo: null },
  { id: 'boardgames', enumValue: 'BOARD_GAMES', name: 'Board Games & Tabletop', photo: '/media/real-boardgames.jpg' },
  { id: 'sports', enumValue: 'SPORTS', name: 'Sports & Turf', photo: '/media/real-pickleball.jpg' },
  { id: 'coffee', enumValue: 'COFFEE', name: 'Coffee Labs & Cafe Socials', photo: '/media/real-pourover.jpg' },
  { id: 'crafts', enumValue: 'CRAFTS', name: 'Pottery, Art & DIY Crafts', photo: '/media/real-pottery.jpg' },
  { id: 'outdoors', enumValue: 'OUTDOORS', name: 'Hiking & Treks', photo: '/media/exp-trek.jpg' },
  { id: 'food', enumValue: 'FOOD', name: 'Food Walks, Tastings & Baking', photo: '/media/real-supper.jpg' },
  { id: 'photography', enumValue: 'PHOTOGRAPHY', name: 'Photo & Heritage Walks', photo: '/media/heritage-wada.jpg' },
  { id: 'wellness', enumValue: 'WELLNESS', name: 'Yoga, Breathwork & Mindfulness', photo: '/media/hero-poster.jpg' },
  { id: 'fitness', enumValue: 'FITNESS', name: 'Fitness & Run Clubs', photo: null },
  { id: 'music', enumValue: 'MUSIC_STAGE', name: 'Music Jams, Open Mics & Comedy', photo: null },
  { id: 'books', enumValue: 'BOOKS_FILM', name: 'Book Clubs, Writing & Cinema', photo: null },
  { id: 'nature', enumValue: 'NATURE_ASTRO', name: 'Birding, Nature & Stargazing', photo: '/media/real-birding.jpg' },
  { id: 'tech', enumValue: 'TECH_BUILD', name: 'Tech, Design & Co-Building', photo: null },
  { id: 'community', enumValue: 'VOLUNTEER', name: 'Volunteering & Community Impact', photo: null },
  { id: 'other', enumValue: 'OTHER', name: 'Other', photo: null },
];
