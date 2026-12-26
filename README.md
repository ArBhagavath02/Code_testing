# STRIDE — Dark-Themed Sneaker E-Commerce Storefront

A Spotify-inspired dark-theme sneaker e-commerce web app showcasing the latest **Nike**, **Puma**, and **Adidas** collections.

## Live Demo
- **GitHub Pages:** https://arbhagavath02.github.io/Code_testing/
- **Repository:** https://github.com/ArBhagavath02/Code_testing

## Features
- **Spotify-Inspired Dark Theme:** Deep charcoal/black surfaces (`#000000`, `#121212`, `#181818`), signature emerald green (`#1DB954`) accents, left navigation rail, pill filters, and sticky bottom status bar.
- **3 Curated Brands (6 Latest Drops):**
  - **Nike:** Pegasus Premium, Zoom Vomero 5
  - **Puma:** FAST-R NITRO™ Elite 3, Speedcat OG
  - **Adidas:** Ultraboost 5X, Handball Spezial
- **Cohesive Dark-Studio Product Imagery:** All sneaker photos and the hero banner are stored locally in `assets/` (zero broken external links).
- **50% Discount Pop-up on App Open:** Launches automatically with promo code **`DROP50`** and options to claim or continue without the offer.
- **Strict Cart Total Billing Discount Rule:**
  - Product cards and cart line items display **regular retail prices** (INR `₹`).
  - The **50% discount is NOT deducted** while browsing or on an empty cart.
  - When proceeding to **Total Billing** with items in the cart, **`DROP50`** deducts **50% OFF** from the **Cart Total Billing** (and can be toggled on/off to test both states).
- **Full Interactive Storefront:** Live search, brand/style filters, sorting, quick-view modal with UK 6–11 size selector, wishlist/saved kicks (`localStorage`), persistent cart (`localStorage`), and simulated order confirmation.

## Project Structure
```text
├── index.html
├── styles.css
├── app.js
├── data/
│   └── shoes.js
└── assets/
    ├── hero-sneakers.jpg
    ├── nike-pegasus-premium.jpg
    ├── nike-zoom-vomero-5.jpg
    ├── puma-fastr-nitro-3.jpg
    ├── puma-speedcat-og.jpg
    ├── adidas-ultraboost-5x.jpg
    └── adidas-handball-spezial.jpg
```

## Run Locally or in Codespaces
No build step required — serve the folder with any static server:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.
