// Trail data from AllTrails (Hat Noppharat Thara - Mu Koh Phi Phi National Park).
// Lengths/gains converted from AllTrails metric values. No GPS geometry is bundled:
// use the AllTrails link to get the route, then import the GPX on the Map tab.
const AT = (slug) => `https://www.alltrails.com/trail/thailand/krabi/${slug}`

export const TRAILS = [
  { id: 10321003, name: 'Phi Phi Island Viewpoint', area: 'Ton Sai', difficulty: 'Moderate', rating: 4.6, minutes: 40, km: 1.4, gain: 126, route: 'Out & back', features: ['views', 'forest', 'wildlife'], note: 'The classic. Part paved, part dirt, shops with water and snacks at the top. Go early.', url: AT('koh-phi-phi-island-viewpoint') },
  { id: 11153255, name: 'Ton Sai South – Viewpoint', area: 'Ton Sai', difficulty: 'Moderate', rating: 4.0, minutes: 47, km: 2.7, gain: 153, route: 'Point to point', features: ['views', 'beach', 'kids'], note: 'Kid-friendly per AllTrails; partly paved.', url: AT('ton-sai-beach-south-koh-phi-phi-viewpoint') },
  { id: 11503159, name: 'Viewpoint 2 via Loh Dalum', area: 'Ton Sai', difficulty: 'Moderate', rating: 3.7, minutes: 49, km: 2.3, gain: 119, route: 'Out & back', features: ['views', 'beach'], note: 'Approach via Loh Dalum beach.', url: AT('viewpoint-2-via-loh-dalum-beach') },
  { id: 11020472, name: 'Long Beach – Viewpoint 3', area: 'Hat Yao', difficulty: 'Moderate', rating: 4.4, minutes: 115, km: 6.8, gain: 210, route: 'Out & back', features: ['views', 'beach', 'forest'], note: 'Longer outing to the third viewpoint, partly paved.', url: AT('haad-yao-long-beach-koh-phi-phi-viewpoint-3') },
  { id: 10586268, name: 'Loh Lana Bay – Viewpoints Loop', area: 'Loh Lana', difficulty: 'Moderate', rating: 4.6, minutes: 128, km: 7.4, gain: 240, route: 'Loop', features: ['views', 'beach', 'historic'], note: 'Highest rated big loop linking the viewpoints.', url: AT('loh-lana-bay-phi-phi-viewpoints-loop') },
  { id: 11080365, name: 'South to North – Coastal Trail', area: 'Island-wide', difficulty: 'Moderate', rating: 4.4, minutes: 83, km: 5.5, gain: 119, route: 'Point to point', features: ['beach', 'views', 'historic'], note: 'Coastal alternative to the inland route.', url: AT('koh-phi-phi-island-south-north-via-coastal-trail') },
  { id: 11080368, name: 'South to North', area: 'Island-wide', difficulty: 'Moderate', rating: 4.5, minutes: 131, km: 6.9, gain: 275, route: 'Point to point', features: ['beach', 'views', 'historic'], note: 'Inland route across the island, more climbing.', url: AT('koh-phi-phi-island-south-north') },
  { id: 11080372, name: 'Ton Sai – Laem Tong Beach', area: 'North', difficulty: 'Moderate', rating: 4.6, minutes: 90, km: 6.1, gain: 121, route: 'Point to point', features: ['beach', 'views', 'historic'], note: 'To the north tip and the sea gypsy village. Shops en route for water. Plan your way back (boat/taxi).', url: AT('ton-sai-beach-laem-tong-beach') },
  { id: 11080369, name: 'Ton Sai – Ran Tee Beach', area: 'Ton Sai', difficulty: 'Moderate', rating: 4.2, minutes: 71, km: 3.2, gain: 177, route: 'Point to point', features: ['beach', 'views'], note: 'Quieter beach destination.', url: AT('ton-sai-beach-ran-tee-beach') },
  { id: 11080447, name: 'Phak Nam – Viewpoint – Rantee', area: 'Ton Sai', difficulty: 'Moderate', rating: 4.2, minutes: 63, km: 2.6, gain: 181, route: 'Point to point', features: ['beach', 'views'], note: 'Short but steep.', url: AT('haad-phak-nam-beach-viewpoint-rantee-beach') },
  { id: 11080445, name: 'Island Extended Loop', area: 'Island-wide', difficulty: 'Hard', rating: 4.3, minutes: 255, km: 15.1, gain: 456, route: 'Loop', features: ['beach', 'views', 'historic'], note: 'The full-day one. Carry plenty of water and start at first light.', url: AT('koh-phi-phi-island-extended-loop') },
  { id: 10419478, name: 'West Coastal Trail', area: 'Ton Sai', difficulty: 'Easy', rating: 4.2, minutes: 44, km: 2.6, gain: 82, route: 'Point to point', features: ['beach', 'views'], note: 'Gentle coastal walk.', url: AT('west-koh-phi-phi-coastal-trail') },
  { id: 11080380, name: 'Laem Tong Beach Viewpoint', area: 'North', difficulty: 'Easy', rating: 4.8, minutes: 46, km: 3.5, gain: 34, route: 'Point to point', features: ['beach', 'views', 'kids'], note: 'Top rated and nearly flat. Partly paved, kid-friendly.', url: AT('laem-tong-beach-viewpoint') },
  { id: 11080379, name: 'Laem Tong North Tip', area: 'North', difficulty: 'Easy', rating: 4.5, minutes: 43, km: 2.6, gain: 77, route: 'Out & back', features: ['beach', 'views', 'kids'], note: 'Easy out and back at the north end.', url: AT('laem-tong-beach-north-tip') },
  { id: 11080437, name: 'Loh Lana – Nui Beach', area: 'Loh Lana', difficulty: 'Easy', rating: 4.7, minutes: 20, km: 1.4, gain: 24, route: 'Out & back', features: ['beach', 'kids', 'historic'], note: 'Short beach hop.', url: AT('loh-lana-beach-nui-beach') },
  { id: 11080439, name: 'Maya Beach – Losahmah Bay', area: 'Phi Phi Leh', difficulty: 'Easy', rating: 4.7, minutes: 9, km: 0.8, gain: 4, route: 'Out & back', features: ['beach', 'kids'], note: 'Very short stroll on Phi Phi Leh.', url: AT('maya-beach-losahmah-bay') },
]

export const TIPS = [
  'Best season is roughly November to May. Trails can wash out in the July–October monsoon.',
  'Start early: viewpoints get crowded and hot by mid-morning.',
  'Wear sturdy shoes (steep, sometimes muddy). Bring water and bug spray.',
  'Point-to-point trails need a plan to get back (longtail boat or walk).',
]

export const TON_SAI = [7.7407, 98.7784]

// Name patterns used to find each trail's start/landmarks in OpenStreetMap
export const KW = {
  10321003: 'view ?point|ton ?sai|ต้นไทร', 11153255: 'view ?point|ton ?sai|ต้นไทร', 11503159: 'view ?point|dalum|ดาลัม',
  11020472: 'hat ?yao|long beach|haad ?yao|view ?point|หาดยาว', 10586268: 'lana|โล๊ะลา|โละลา|ลานา|view ?point',
  11080365: 'ton ?sai|laem ?tong|ต้นไทร|แหลมตง', 11080368: 'ton ?sai|laem ?tong|ต้นไทร|แหลมตง', 11080372: 'ton ?sai|laem ?tong|tong|แหลมตง|ต้นไทร',
  11080369: 'ton ?sai|ran ?tee|rantee|ranti|รันที|รันตี|ต้นไทร', 11080447: 'phak ?nam|ปากน้ำ|ran ?tee|รันที|รันตี|view ?point',
  11080445: 'ton ?sai|laem ?tong|view ?point|ต้นไทร', 10419478: 'ton ?sai|loh ?dalum|dalum|ต้นไทร|ดาลัม',
  11080380: 'laem ?tong|tong|แหลมตง', 11080379: 'laem ?tong|tong|แหลมตง', 11080437: 'nui|นุ้ย|lana|โล๊ะลา|ลานา', 11080439: 'maya|losahmah|lo ?sama|มาหยา|ซะมะ',
}

// Start/end landmarks (name patterns) used to find a route along OSM paths
export const ROUTES = {
  10321003: { from: 'ต้นไทร|ton ?sai', to: 'view ?point ?1' },
  11153255: { from: 'ต้นไทร|ton ?sai', to: 'view ?point ?1' },
  11503159: { from: 'ดาลัม|dalum', to: 'view ?point ?2' },
  11020472: { from: 'หาดยาว|hat ?yao|haad ?yao|long ?beach', to: 'view ?point ?3' },
  11080365: { from: 'ต้นไทร|ton ?sai', to: 'แหลมตง|laem ?tong' },
  11080368: { from: 'ต้นไทร|ton ?sai', to: 'แหลมตง|laem ?tong' },
  11080372: { from: 'ต้นไทร|ton ?sai', to: 'แหลมตง|laem ?tong' },
  11080369: { from: 'ต้นไทร|ton ?sai', to: 'รันที|รันตี|ran ?tee|rantee' },
  11080447: { from: 'ปากน้ำ|phak ?nam', to: 'รันที|รันตี|ran ?tee|rantee' },
  11080437: { from: 'โล๊ะลา|โละลา|ลานา|lana', to: 'นุ้ย|nui' },
}
