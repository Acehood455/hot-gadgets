# Video Script

## Intro

Hello, this is my Hot Gadgets JavaScript project. It is a vanilla HTML, CSS, and JavaScript app that uses the Phone Hunting API to search phones and show detailed information.

## Default view

When the page loads, it automatically fetches a starter catalog of phones and displays featured phone cards on the screen. The first phone is also selected automatically, and its detailed information appears in the details panel on the right.

## Click on a default card

If I click any default phone card, the app fetches the detailed information for that phone and updates the details card. This lets the user quickly inspect different phones without leaving the page.

## Search functionality

At the top, I can search by brand or model name. For example, if I search for `samsung`, the app fetches matching phones from the API and displays the search results. It also automatically loads the first matching phone into the details card.

## Show all functionality

The `Show All Phones` button displays the larger phone catalog used in the project. This allows users to browse more available devices and still click any card to inspect its details.

## JavaScript concepts used

To build this project, I used `fetch()` for the API calls, `async/await` for asynchronous programming, event listeners for search and button actions, and dynamic DOM rendering to display phone cards and details.

## Closing

This project satisfies the required functionality by providing a user-friendly interface, phone search, clickable default cards, automatic detail display for search results, and a show-all browsing experience.
