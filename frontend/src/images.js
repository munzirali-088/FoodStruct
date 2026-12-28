// FoodStruct food photos (Unsplash). Category ke hisaab se photo milti hai.

const photo = (id, width = 900) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=80`;

export const HERO_IMAGE = photo('photo-1504674900247-0877df9cc836', 1600);
export const CATERING_IMAGE = photo('photo-1555244162-803834f70033', 1200);
export const CLUB_IMAGE = photo('photo-1517248135467-4c7edcad34c4', 1200);

export const CATEGORY_CARDS = [
  { name: 'Burgers', image: photo('photo-1568901346375-23c9450c58cd') },
  { name: 'Pizza', image: photo('photo-1513104890138-7c749659a591') },
  { name: 'Desi', image: photo('photo-1589302168068-964664d93dc0') },
  { name: 'Sides', image: photo('photo-1541592106381-b31e9677c0e5') },
  { name: 'Drinks', image: photo('photo-1544787219-7f47ccb76574') },
  { name: 'Desserts', image: photo('photo-1551024506-0bccd828d307') },
];

const CATEGORY_IMAGES = {
  burgers: 'photo-1568901346375-23c9450c58cd',
  'fast food': 'photo-1568901346375-23c9450c58cd',
  pizza: 'photo-1513104890138-7c749659a591',
  desi: 'photo-1565557623262-b51c2513a641',
  rice: 'photo-1589302168068-964664d93dc0',
  sides: 'photo-1541592106381-b31e9677c0e5',
  drinks: 'photo-1544787219-7f47ccb76574',
  cafe: 'photo-1554118811-1e0d58224f24',
  breakfast: 'photo-1533089860892-a7c6f0a88666',
  desserts: 'photo-1551024506-0bccd828d307',
  traditional: 'photo-1565557623262-b51c2513a641',
  chinese: 'photo-1585032226651-759b368d7246',
  healthy: 'photo-1512621776951-a57141f2eefd',
  bbq: 'photo-1555939594-58d7cb561ad1',
  continental: 'photo-1544025162-d76694265947',
  seafood: 'photo-1615141982883-c7ad0e69fd62',
  rolls: 'photo-1626700051175-6818013e1d4f',
  paratha: 'photo-1565557623262-b51c2513a641',
  chai: 'photo-1544787219-7f47ccb76574',
  juice: 'photo-1600271886742-f049cd451bba',
};

export function categoryImage(category, width = 400) {
  const id =
    CATEGORY_IMAGES[String(category || '').trim().toLowerCase()] ||
    'photo-1504674900247-0877df9cc836';
  return photo(id, width);
}
