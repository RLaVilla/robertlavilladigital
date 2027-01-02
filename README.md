# Robert LaVilla Digital

Marketing site for Robert LaVilla Digital: website refreshes and new website launches for small businesses, with Shopify a specialty.

## Stack

- Static HTML, CSS and vanilla JS. No framework, no build step.
- Lead forms use Netlify Forms (form detection must be on in the Netlify project); Meta Pixel fires `Lead` after a successful submit.
- Time-limited offer: `js/offer.js` shows `.offer` elements until its end date, then `.offer-off` ones.
- Deployed on Netlify.

## Standards

The site is held to the same bar as the sites it reviews:

- 95+ mobile PageSpeed
- Semantic, accessible markup (WCAG 2.2 AA)
- Structured data (JSON-LD) and clear FAQ content for SEO and AI search

## Local preview

Any static server works, for example:

```bash
npx serve .
```
