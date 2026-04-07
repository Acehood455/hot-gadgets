# Hot Gadgets

Vanilla JavaScript phone search project built for the assignment. It uses the Phone Hunting API to search phones, open phone details by clicking cards, and show a larger catalog view.

## What I built

- A polished UI with a hero section, search area, quick search filters, phone result cards, and a sticky details panel.
- Default featured phone cards that load on startup and automatically show the first phone's detailed information.
- Search functionality that calls the API, shows matching phones, and immediately loads the first result into the details card.
- A `Show All Phones` flow that displays a larger phone catalog assembled from multiple popular-brand searches because the API does not provide a single "all phones" endpoint.
- A `Show All Search Results` button when the current search has more matches than the preview grid shows.

## JavaScript functionality used

- `fetch()` to call the phone search endpoint and the phone details endpoint.
- `async/await` for handling API requests cleanly.
- `Promise.all()` to build the default catalog from multiple brand searches.
- DOM selection and updates with `querySelector`, `getElementById`, `innerHTML`, and `createElement`.
- Event listeners for search submit, reset, quick filter chips, show-all actions, and card clicks.
- Array methods like `map()`, `forEach()`, `slice()`, and `flat()` to clean and render API data.
- A `Map` cache so already-opened phone details do not need to be fetched again.

## API endpoints used

- Search phones: `https://openapi.programming-hero.com/api/phones?search=oppo`
- Phone details: `https://openapi.programming-hero.com/api/phone/{slug}`

## How to run

1. Open the `hot-gadgets` folder in your editor.
2. Use Live Server or deploy it to GitHub Pages / Netlify.
3. Search by brand or model name, click cards to load details, and use `Show All Phones` to browse the larger catalog.

## Submission notes

- Add your GitHub repository link here after pushing.
- Add your hosted link here after deploying.

## Video explanation talking points

1. Show the default featured phones and explain that clicking a card loads that phone's details.
2. Search for a phone like `iphone` or `samsung` and show that the first result loads automatically.
3. Click another result card to show the details panel updating.
4. Use `Show All Phones` to display the full catalog used in the project.
5. Point out that the app is built with HTML, CSS, JavaScript, `fetch()`, event listeners, and dynamic DOM rendering.
