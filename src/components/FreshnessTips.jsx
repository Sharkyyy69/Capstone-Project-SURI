import { describeResult } from '../lib/freshness';

/**
 * FreshnessTips — explains WHY the item was classified as it was,
 * and shows food-safety handling tips per product type.
 *
 * Props:
 *   result      {string}  'Fresh' | 'Overripe' | 'Spoiled' | 'Questionable'
 *   productType {string}  'fruit' | 'meat'
 *   itemName    {string}  e.g. 'Mango', 'Beef'
 */

const explanations = {
  fruit: {
    Fresh:        'The surface shows vibrant color, firm texture, and no visible blemishes or discoloration — all strong indicators of good freshness.',
    Overripe:     'Soft spots, browning skin, or surface wrinkling suggest the fruit is past its peak. It may still be safe to eat but flavor and texture are degraded.',
    Spoiled:      'Dark spots, mold growth, strong odor cues, or excessive discoloration indicate spoilage. Consuming this item poses a food safety risk.',
    Questionable: 'Visual cues are mixed. Some areas look acceptable while others show early signs of degradation. Inspect closely before consuming.',
  },
  meat: {
    Fresh:        'The color is consistent and typical for this cut, with no grayish patches or slimy surface sheen — indicating the meat is within safe freshness.',
    Questionable: 'Color inconsistency or slight surface changes suggest the meat is nearing the end of its safe window. Cook thoroughly if used.',
    Spoiled:      'Gray or brown discoloration, possible surface sliminess, or off-color patches are strong indicators of spoilage. Do not consume.',
    Overripe:     'Structural breakdown is visible. The meat has deteriorated beyond safe consumption.',
  },
};

const safetyTips = {
  fruit: [
    'Store fruits at the correct temperature — most tropical fruits do best at room temperature until ripe, then refrigerated.',
    'Keep fruits away from ethylene-producing items (apples, bananas) if you want to slow ripening.',
    'Wash thoroughly under running water before eating, even if you plan to peel the skin.',
    'Cut fruits should be covered and refrigerated, consumed within 1–2 days.',
  ],
  meat: [
    'Keep raw meat refrigerated at 4°C (40°F) or below, and use within 1–2 days of purchase.',
    'Never leave raw meat at room temperature for more than 2 hours.',
    'Store meat on the lowest shelf of the refrigerator to prevent cross-contamination.',
    'Cook to safe internal temperatures: beef 71°C (160°F), pork 63°C (145°F).',
    'Never refreeze thawed meat without cooking it first.',
  ],
};

export default function FreshnessTips({ result = '', productType = 'fruit', itemName = '' }) {
  const type = productType === 'meat' ? 'meat' : 'fruit';
  const explanation = explanations[type][result] || 'No explanation available for this classification.';
  const tips = safetyTips[type];

  const label = describeResult(result, productType).label.toLowerCase();

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section className="rounded-xl border border-line bg-paper px-5 py-4">
        <h2 className="font-bold">
          Why this {(itemName || productType).toLowerCase()} looks {label}
        </h2>
        <p className="mt-1.5 text-muted">{explanation}</p>
      </section>

      <section className="rounded-xl border border-line bg-paper px-5 py-4">
        <h2 className="font-bold">Handling {type === 'meat' ? 'meat' : 'fruit'} safely</h2>
        <ul className="mt-1.5 list-disc space-y-1 pl-5 text-muted">
          {tips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
