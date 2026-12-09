# Branding and footer

Consume [site identity and contact](../core/site.md). Choose the appropriate localized name and fall back to the other locale if needed. Use a dark logo when supplied and retain a readable primary logo fallback. Use the supplied favicon and colors through the Frontend's own design system and contrast rules.

Render every telegram_channels entry, retaining a supplied label. Use a localized generic label only for entries without one. Keep social links and contact display separate from stored identity. Handle null values by omitting optional actions. Refresh dynamically where the frontend is intended to reflect changes without rebuilding, and check any static build strategy explicitly.
