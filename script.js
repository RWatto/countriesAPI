// The page asks our tiny server for the country stuff.
const countriesApiUrl = "/api/countries";
let countries = [];
let countriesLoaded = false;

// Grab the page bits we're gonna mess with.

const homeView = document.querySelector("#home-view");
const detailView = document.querySelector("#detail-view");
const countryGrid = document.querySelector("#country-grid");
const countryDetail = document.querySelector("#country-detail");
const searchInput = document.querySelector("#search-input");
const regionFilter = document.querySelector("#region-filter");
const statusMessage = document.querySelector("#status-message");
const backButton = document.querySelector("#back-button");
const themeButton = document.querySelector("#theme-button");

// Make a flag pic; if it bails, show a little "nope" message instead.


function makeFlag(country, extraClass) {
	const flagBox = document.createElement("div");
	flagBox.className = `flag-box ${extraClass}`;



	const flagImage = document.createElement("img");
	flagImage.alt = `Flag of ${country.name}`;
	flagImage.loading = "lazy";

	

	const errorMessage = document.createElement("span");
	errorMessage.className = "flag-error";
	errorMessage.textContent = "Flag unavailable";
	errorMessage.hidden = true;

	function showFlagError() {
		flagImage.hidden = true;
		errorMessage.hidden = false;
	}

	flagImage.addEventListener("error", showFlagError);
	if (country.flag) {
		flagImage.src = country.flag;
	} else {
		showFlagError();
	}

	flagBox.append(flagImage, errorMessage);
	return flagBox;
}

// Make one little "Region: Europe" line so we don't repeat the same bits.
function makeFact(label, value) {
	const fact = document.createElement("p");
fact.className = "mb-1";
const factLabel = document.createElement("strong");
factLabel.textContent = `${label}: `;
	fact.append(factLabel, document.createTextNode(value || "N/A"));
	return fact;
}

// Only keep the countries that match what was typed or picked.
function showCountries() {
	if (!countriesLoaded) {
		return;
	}

	const searchText = searchInput.value.trim().toLowerCase();
	const selectedRegion = regionFilter.value;
	const matchingCountries = countries.filter(function (country) {
		const matchesSearch =
			country.name.toLowerCase().includes(searchText) ||
			country.officialName.toLowerCase().includes(searchText);
		const matchesRegion = !selectedRegion || country.region === selectedRegion;
		return matchesSearch && matchesRegion;
	});

	// Clear out the old cards and update that little result message.
	countryGrid.replaceChildren();
	statusMessage.textContent = matchingCountries.length
		? `${matchingCountries.length} ${matchingCountries.length === 1 ? "country" : "countries"} found.`
		: "No countries match your search.";

	// Make a Bootstrap card for each country that made the cut.
	matchingCountries.forEach(function (country) {
		const column = document.createElement("div");
		column.className = "col";

		const card = document.createElement("a");
		card.className = "card country-card h-100 text-body text-decoration-none shadow-sm";
	card.href = `${window.location.pathname}?country=${encodeURIComponent(country.code)}`;
	card.setAttribute("aria-label", `View details for ${country.name}`);
		card.append(makeFlag(country, "card-flag"));

		const info = document.createElement("div");
		info.className = "card-body";

		const name = document.createElement("h2");
		name.className = "card-title h5 fw-bold mb-3";
		name.textContent = country.name;
		info.append(name);
		info.append(
			makeFact("Population", country.population.toLocaleString("en-US")),
			makeFact("Region", country.region),
			makeFact("Capital", country.capital)
		);
		card.append(info);
		column.append(card);
		countryGrid.append(column);
	});
}

// Find the country from the URL and pop its info onto the page.

function showCountryDetail(countryCode) {
	const country = countries.find(function (item) {
		return item.code.toLowerCase() === countryCode.toLowerCase();
	});

	countryDetail.replaceChildren();
	if (!country) {
		const message = document.createElement("p");
		message.className = "text-secondary";
		message.textContent = "Sorry, that country could not be found.";
		countryDetail.append(message);
		return;
	}

	// Set up a flag side and an info side. Bootstrap stacks them on phones.

	const layout = document.createElement("div");
	layout.className = "row align-items-center g-4 g-lg-5";

	const flagColumn = document.createElement("div");
	flagColumn.className = "col-12 col-lg-6";
	flagColumn.append(makeFlag(country, "detail-flag"));
	layout.append(flagColumn);

	const content = document.createElement("div");
	content.className = "col-12 col-lg-6 detail-content";

	const name = document.createElement("h1");
	name.className = "h2 fw-bold mb-4";
	name.textContent = country.name;
	content.append(name);

	// Here's the fact list, all the useful bits in one spot.

	const facts = document.createElement("div");
	facts.className = "country-facts row row-cols-1 row-cols-md-2 g-2";
	facts.append(
		makeFact("Native Name", country.nativeName),
		makeFact("Population", country.population.toLocaleString("en-US")),
		makeFact("Region", country.region),
		makeFact("Sub Region", country.subregion),
		makeFact("Capital", country.capital),
		makeFact("Top Level Domain", country.topLevelDomain),
		makeFact("Currencies", country.currencies),
		makeFact("Languages", country.languages)
	);
	content.append(facts);

	// Adding little links for the countries next door, if there are any.


	const borderSection = document.createElement("section");
	borderSection.className = "border-countries d-flex flex-wrap align-items-center gap-2 mt-4";
	borderSection.setAttribute("aria-label", "Border countries");

	const borderHeading = document.createElement("h2");
	borderHeading.className = "h6 fw-semibold mb-0 me-2";
	borderHeading.textContent = "Border Countries:";
	borderSection.append(borderHeading);

	if (country.borders.length) {
		country.borders.forEach(function (borderCode) {
			const borderCountry = countries.find(function (item) {
				return item.alpha3Code === borderCode;
			});
			const borderLink = document.createElement("a");
			borderLink.className = "btn btn-sm btn-outline-secondary border-link";
			borderLink.href = `${window.location.pathname}?country=${encodeURIComponent(
				borderCountry ? borderCountry.code : borderCode
			)}`;
			borderLink.textContent = borderCountry ? borderCountry.name : borderCode;
			borderSection.append(borderLink);
		});
	} else {
		const noBorders = document.createElement("span");
		noBorders.className = "text-secondary";
		noBorders.textContent = "None";
		borderSection.append(noBorders);
	}

	content.append(borderSection);
	layout.append(content);
	countryDetail.append(layout);
}

// Peek at the URL and decide which view to show.

function showCurrentPage() {
	const countryCode = new URLSearchParams(window.location.search).get("country");

	if (countryCode) {
		homeView.hidden = true;
		detailView.hidden = false;
		showCountryDetail(countryCode);
	} else {
		detailView.hidden = true;
		homeView.hidden = false;
		showCountries();
	}
}

// Grab the country list and tidy the API responce up a bit.

async function loadCountries() {
	statusMessage.textContent = "Loading countries...";

	try {
		const response = await fetch(countriesApiUrl);
		if (!response.ok) {
			throw new Error(`REST Countries returned HTTP ${response.status}`);
		}

		const data = await response.json();
		if (!Array.isArray(data) || data.length === 0) {
			throw new Error("REST Countries returned an unexpected response");
		}

		// The API nests some stuff, so make a simpler version for our page.
		countries = data
			.filter(function (country) {
				return country.names?.common && country.codes?.alpha_2;
			})
			.map(function (country) {
				const nativeNames = Object.values(country.names.native || {});
				const currencyList = country.currencies || [];
				const languageList = country.languages || [];

				return {
					name: country.names.common,
					officialName: country.names.official || country.names.common,
					code: country.codes.alpha_2,
					alpha3Code: country.codes.alpha_3,
					flag: country.flag?.url_svg || country.flag?.url_png || "",
					population: country.population || 0,
				region: country.region || "N/A",
					subregion: country.subregion || "N/A",
					capital: country.capitals?.map(function (capital) {
						return capital.name;
				}).join(", ") || "N/A",
					nativeName: nativeNames[0]?.common || country.names.common,
					topLevelDomain: country.tlds?.join(", ") || "N/A",
					currencies:
						currencyList.map(function (currency) {
							return currency.name;
						}).filter(Boolean).join(", ") || "N/A",
					languages: languageList.map(function (language) {
						return language.name;
					}).filter(Boolean).join(", ") || "N/A",
					borders: country.borders || []
				};
			})
			.sort(function (a, b) {
				return a.name.localeCompare(b.name);
			});

		if (!countries.length) {
			throw new Error("REST Countries did not return any usable countries");
		}

		countriesLoaded = true;
		showCurrentPage();
	} catch (error) {
		// If the request goes sideways, log it and show a friendly message.
		console.error("Could not load countries from REST Countries.", error);
		statusMessage.textContent = "Could not load countries. Please try again later.";
	}
}

// Keep the list up to date while someone types or picks a region.
searchInput.addEventListener("input", showCountries);
regionFilter.addEventListener("change", showCountries);

// Back to the country list we go.
backButton.addEventListener("click", function () {
	window.location.href = window.location.pathname;
});

// Flip the colors, then give the button a new little label.
themeButton.addEventListener("click", function () {
	const darkModeIsOn = document.body.dataset.theme === "dark";
	document.body.dataset.theme = darkModeIsOn ? "light" : "dark";
	themeButton.setAttribute("aria-pressed", String(!darkModeIsOn));
const icon = document.createElement("span");
	icon.setAttribute("aria-hidden", "true");
icon.textContent = darkModeIsOn ? "☾" : "☀";
	themeButton.replaceChildren(
		icon,
		document.createTextNode(darkModeIsOn ? " Dark mode" : " Light mode")
	);
});

// Start loading the countries when the page opens.
loadCountries();
