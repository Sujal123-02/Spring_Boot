// Editorial names mapped directly to live database experience titles.
// Contains NO mock experience objects.
const features = [
  ['exp-3', 'Wheel pottery & chai', 'Aundh', 'real-pottery', 'Terracotta Wheel Throwing & Wood-Fired Chai Social'],
  ['exp-mum-5', 'Bamboo trail & chai', 'Kanheri', 'exp-trek', 'SGNP Kanheri Bamboo Trail & Morning Chai Trek'],
  ['exp-bg', 'Board games & gelato', 'Koregaon Park', 'real-boardgames', 'Koregaon Park Saturday Twilight Board Game Cafe & Gelato Social'],
  ['exp-5', 'Sunset pickleball', 'Baner', 'racquet-rally', 'Baner Saturday Sunset Pickleball & Craft Tonic Social'],
  ['exp-4', 'Kayaking & campfire jam', 'Mulshi Lake', 'real-kayak', 'Mulshi Lake Golden-Hour Kayak & Campfire Acoustic Jam'],
  ['exp-mum-2', 'Coffee & sketch walk', 'Bandra', 'real-pourover', 'Bandra Pali Hill Specialty Coffee Cupping & Sketch Walk'],
  ['exp-1', 'Bouldering & Chemex', 'ARAI Hills', 'bouldering-chalk', 'Sunrise Bouldering & Artisan Chemex Pour-Over Lab'],
  ['exp-6', 'Heritage walk & misal', 'Old Pune', 'heritage-wada', 'Old Pune Heritage Walk, Secret Wada Courtyards & Misal Crawl'],
  ['exp-2', 'Dawn birding', 'Pashan Lake', 'real-birding', 'Pashan Lake Dawn Birding & Wildlife Lens Craft'],
];

const normalize = (value) => value?.trim().toLowerCase();

const displayDate = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

// Spring's LocalDateTime represents venue time. Keep explicit offsets when supplied.
function nextSession(slots = []) {
  const now = Date.now();
  let next;
  for (const slot of slots) {
    const stamp = slot.startDateTime;
    if (!stamp || slot.status !== 'OPEN' || slot.availableSpots <= 0) continue;
    const start = Date.parse(/(Z|[+-]\d\d:?\d\d)$/i.test(stamp) ? stamp : stamp + '+05:30');
    if (start > now && (!next || start < next.start)) next = { start, price: slot.price };
  }
  return next;
}

export function homeExperiences(experiences = []) {
  return features.map(([id, name, area, image, title]) => {
    const item = (experiences || []).find(
      (exp) => exp.id === id || normalize(exp.title) === normalize(title)
    );
    const photo = '/media/' + image + '.jpg';
    const cover = item?.coverImage || item?.images?.[0];
    const place = [area, item?.location?.city].filter(Boolean).join(' · ');
    const session = nextSession(item?.sessions);
    const price = session?.price ?? (item?.price > 0 ? item.price : undefined);
    return {
      id: item?.id || id,
      key: id,
      name,
      place,
      item,
      photo,
      cover: cover || photo,
      timing: session
        ? displayDate.format(session.start)
        : item?.duration?.replace(/(?:\.0)? Hours?$/i, ' hrs'),
      price: Number.isFinite(price) ? '₹' + price.toLocaleString('en-IN') : null,
    };
  });
}
