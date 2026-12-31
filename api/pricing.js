'use strict';

// Public catalog only. Do not forward cookies, request headers, query strings or
// arbitrary fields from the private registry to the marketing website.
const tiers = [
  ['starter', 'Starter', 10],
  ['business', 'Business', 25],
  ['professional', 'Professional', 50],
  ['enterprise', 'Enterprise', 100],
  ['government', 'Government', null]
];
function publicCatalog(data) {
  if (data?.currency !== 'usd' || !Number.isSafeInteger(data.version) || data.version < 0 ||
      !Array.isArray(data.plans) || data.plans.length !== tiers.length) throw Error('Incomplete catalog');
  const plans = tiers.map(([id, name, maxUsers]) => {
    const plan = data.plans.find(item => item?.id === id);
    if (!plan || plan.name !== name || plan.maxUsers !== maxUsers) throw Error('Unexpected tier');
    const {price} = plan;
    const valid = id === 'government' ? price === null
      : Number.isFinite(price) && price > 0 && price <= 9999999.99 && Math.round(price * 100) / 100 === price;
    if (!valid) throw Error('Invalid price');
    return {id, name, price, maxUsers};
  });
  return {version: data.version, currency: 'usd', plans};
}

module.exports = async function pricing(req, res) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('CDN-Cache-Control', 'no-store');
  res.setHeader('Vercel-CDN-Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({error: 'Use GET.'});
  }
  try {
    const response = await fetch('https://app.autominds.org/api/pricing', {
      headers: {Accept: 'application/json'}, cache: 'no-store', redirect: 'error',
      signal: AbortSignal.timeout(5000)
    });
    if (!response.ok) throw Error('Catalog unavailable');
    return res.status(200).json(publicCatalog(await response.json()));
  } catch {
    return res.status(503).json({error: 'Contact AutoMinds for the current rates.'});
  }
};
