
# Travel Mate

Travel Mate is a responsive trip-planning website built using HTML5, CSS3 and Vanilla JavaScript.

## Features

- **Single Mode:** Create an itinerary for an individual trip.
- **Group Mode:** Create a group itinerary with a group name and traveller count.
- **Destination Search:** Search for real destinations using OpenStreetMap.
- **Travel Estimates:** Calculate estimated driving time and distance between destinations.
- **Budget Tracker:** Enter a trip budget and additional expenses.
- **Saved Trips:** Save, load and delete itineraries.
- **Travel Suggestions:** Receive suggestions based on the categories of places you save.
- **Print:** Print the page or your saved places.

## Project Files

- `index.html` — Website structure and content.
- `style.css` — Website styling and responsive layout.
- `script.js` — Website functionality.
- `README.md` — Project documentation.

## Technologies Used

- HTML5
- CSS3
- Vanilla JavaScript
- Browser Local Storage
- OpenStreetMap Nominatim API
- OSRM Routing API

## How to Run

1. Download or clone this repository.
2. Keep all four files in the same folder.
3. Open `index.html` in a modern browser.
4. Make sure you have an internet connection for destination search and route estimates.

## Publishing with GitHub Pages

1. Create a GitHub repository.
2. Upload all four files to the repository.
3. Open **Settings → Pages**.
4. Under **Build and deployment**, select **Deploy from a branch**.
5. Select the `main` branch and `/ (root)`.
6. Save your settings.
7. Open the website URL provided by GitHub Pages.

## Important Limitations

- Place search uses OpenStreetMap Nominatim. Follow its usage policy.
- Driving routes use the public OSRM demo service. Availability is not guaranteed.
- Travel estimates are not live traffic predictions.
- The website currently calculates driving routes only.
- Saved trips are stored in the browser using Local Storage.
- Saved trips do not automatically synchronise across different devices.
- Group Mode organises a group itinerary but does not provide live collaboration.
- A backend or shared database would be required for cross-device group syncing.
- Costs are entered manually. The website does not automatically fetch hotel, food, fuel or ticket prices.
- Recommendations are rule-based and use saved destination categories. They are not AI-generated.
