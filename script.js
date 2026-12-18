// Ask the API for the country details this page uses.
const API_URL = "https://api.restcountries.com/countries/v5?response_fields=names.common,names.native,codes.alpha_3,capitals,flag.url_svg,flag.url_png,region,subregion,population,borders,currencies,languages,tlds&limit=100";
// The API checks this key when we ask it for country data.
const API_KEY = "rc_live_155a5ffc53d74b70bb3622668cc59e05";

// Grab the page pieces that JavaScript needs to update.
const homeView = document.querySelector("#home-view");
const detailView = document.querySelector("#detail-view");
const countryGrid = document.querySelector("#country-grid");
const countryDetail = document.querySelector("#country-detail");
const searchInput = document.querySelector("#search-input");
const regionSelect = document.querySelector("#region-select");
const statusMessage = document.querySelector("#status-message");
const backButton = document.querySelector("#back-button");

// I'll put all the country data in this list after it loads.
let countries = [];

// Get all the countries, then show either the list or one country's page.
async function loadCountries() {
	try {
		let offset = 0;
		let hasMore = true;

		// The API sends a page at a time, so keep asking while there are more.
		while (hasMore) {
			const response = await fetch(`${API_URL}&offset=${offset}`, {
				headers: { Authorization: `Bearer ${API_KEY}` },
			});
			if (!response.ok) throw new Error("The country list could not be loaded.");
			const result = await response.json();
			const page = result.data.objects;
			// Add this batch to our full list, then move to the next batch.
			countries.push(...page);
			offset += page.length;
			hasMore = result.data.meta.more;
		}

		// Once the data is ready, decide which view the URL asks for.
		showCurrentPage();
	} catch (error) {
		// If something went wrong, give a useful message instead of a blank page.
		statusMessage.textContent = "Country data could not load. Check the API key and allow this page's origin in its settings (for local testing: http://localhost:8000).";
	}
}

// The country name in the URL tells us whether to show the list or details.
function showCurrentPage() {
	const countryName = new URLSearchParams(window.location.search).get("country");
	if (countryName) {
		homeView.hidden = true;
		detailView.hidden = false;
		showCountryDetail(countryName);
	} else {
		detailView.hidden = true;
		homeView.hidden = false;
		showCountries();
	}
}

// Filter the list, then make a card for every country that matches.
function showCountries() {
	// Search ignores upper/lowercase, and the region is optional.
	const searchText = searchInput.value.trim().toLowerCase();
	const selectedRegion = regionSelect.value;
	const visibleCountries = countries.filter((country) => {
		const matchesName = country.names.common.toLowerCase().includes(searchText);
		const matchesRegion = !selectedRegion || country.region === selectedRegion;
		return matchesName && matchesRegion;
	});



	countryGrid.replaceChildren();
	statusMessage.textContent = visibleCountries.length ? "" : "No countries match your search.";

	visibleCountries.forEach((country) => {


		// Each card is also a link to that country's detail view.
		const card = document.createElement("a");
		card.className = "country-card";
		card.href = `?country=${encodeURIComponent(country.names.common)}`;
		card.setAttribute("aria-label", `View details for ${country.names.common}`);

		// Show the flag and a few facts on the card.
		const flag = document.createElement("img");
		flag.src = country.flag.url_svg || country.flag.url_png;
		flag.alt = `Flag of ${country.names.common}`;
		flag.loading = "lazy";

		const copy = document.createElement("div");
		copy.className = "country-card-copy";
		copy.innerHTML = `
			<h2>${escapeHTML(country.names.common)}</h2>
			<p><strong>Population:</strong> ${country.population.toLocaleString()}</p>
			<p><strong>Region:</strong> ${escapeHTML(country.region || "Unknown")}</p>
			<p><strong>Capital:</strong> ${escapeHTML((country.capitals || [{ name: "Unknown" }])[0].name)}</p>
		`;

		card.append(flag, copy);
		countryGrid.append(card);
	});
}

// Find one country and fill the detail page with its info.
function showCountryDetail(countryName) {
	const country = countries.find((item) => item.names.common.toLowerCase() === countryName.toLowerCase());
	if (!country) {
		countryDetail.innerHTML = '<p class="detail-message">Sorry, we could not find that country.</p>';
		return;
	}

	// Some countries have more than one language, currency, or name.
	const nativeName = country.names.native ? Object.values(country.names.native)[0].common : country.names.common;
	const currencies = country.currencies ? country.currencies.map((currency) => currency.name).join(", ") : "Unknown";
	const languages = country.languages ? country.languages.map((language) => language.name).join(", ") : "Unknown";
	const borders = country.borders || [];
	const capital = (country.capitals || [{ name: "Unknown" }])[0].name;

	// Put the flag, country facts, and border links into the page.
	countryDetail.innerHTML = `
		<img class="detail-flag" src="${escapeHTML(country.flag.url_svg || country.flag.url_png)}" alt="Flag of ${escapeHTML(country.names.common)}">
		<div class="detail-copy">
			<h1>${escapeHTML(country.names.common)}</h1>
			<div class="detail-facts">
				<p class="fact-primary"><strong>Native Name:</strong> ${escapeHTML(nativeName)}</p>
				<p class="fact-primary"><strong>Population:</strong> ${country.population.toLocaleString()}</p>
				<p class="fact-primary"><strong>Region:</strong> ${escapeHTML(country.region || "Unknown")}</p>
				<p class="fact-primary"><strong>Sub Region:</strong> ${escapeHTML(country.subregion || "Unknown")}</p>
				<p class="fact-primary"><strong>Capital:</strong> ${escapeHTML(capital)}</p>
				<p class="fact-secondary"><strong>Top Level Domain:</strong> ${escapeHTML((country.tlds || ["Unknown"]).join(", "))}</p>
				<p class="fact-secondary"><strong>Currencies:</strong> ${escapeHTML(currencies)}</p>
				<p class="fact-secondary"><strong>Languages:</strong> ${escapeHTML(languages)}</p>
			</div>
			<div class="border-list">
				<strong>Border Countries:</strong>
				${borders.length ? borders.map((code) => {
					  // Border codes point us to the neighbor's name in the full list.
					  const neighbor = countries.find((item) => item.codes.alpha_3 === code);
					  return neighbor ? `<a href="?country=${encodeURIComponent(neighbor.names.common)}">${escapeHTML(neighbor.names.common)}</a>` : "";
				}).join("") : "<span>None</span>"}
			</div>
		</div>
	`;
}

// Turn special characters into plain text so country names display safely.
function escapeHTML(value) {
	return String(value).replace(/[&<>"']/g, (character) => ({
		"&": "&amp;",
		"<": "&lt;",
		">": "&gt;",
		'"': "&quot;",
		"'": "&#39;",
	})[character]);
}

// Update the cards whenever someone types or picks a new region.
searchInput.addEventListener("input", showCountries);
regionSelect.addEventListener("change", showCountries);

// Go back to the last page, or to the homepage if there isn't one.
backButton.addEventListener("click", () => {
	if (window.history.length > 1) window.history.back();
	else window.location.href = "./";
});

// Keep the view in sync when the browser back/forward buttons are used.
window.addEventListener("popstate", showCurrentPage);
loadCountries();
