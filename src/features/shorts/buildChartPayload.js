export function buildChartPayload(short, transit, lagnaMapping) {
  const houseBySign = Object.fromEntries(lagnaMapping.map((row) => [row.sign, row.house]));

  return {
    date: short.date,
    location: {
      country: 'Sri Lanka',
      city: 'Colombo',
    },
    lagna: short.lagna,
    planets: transit.map((row) => ({
      name: row.planet,
      house: houseBySign[row.rashi] ?? null,
      rashi: row.rashi,
      degree: Number(row.degree_in_sign),
      nakshatra: row.nakshatra,
      pada: row.pada,
    })),
  };
}
