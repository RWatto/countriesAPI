// FlagsAPI gives us flag pictures. The country names are in this small list.
const countries = [
	{ name: "Afghanistan", code: "AF" },
	{ name: "Albania", code: "AL" },
	{ name: "Algeria", code: "DZ" },
	{ name: "Argentina", code: "AR" },
	{ name: "Australia", code: "AU" },
	{ name: "Austria", code: "AT" },
	{ name: "Bangladesh", code: "BD" },
	{ name: "Belgium", code: "BE" },
	{ name: "Brazil", code: "BR" },
	{ name: "Canada", code: "CA" },
	{ name: "Chile", code: "CL" },
	{ name: "China", code: "CN" },
	{ name: "Colombia", code: "CO" },
	{ name: "Denmark", code: "DK" },
	{ name: "Egypt", code: "EG" },
	{ name: "Finland", code: "FI" },
	{ name: "France", code: "FR" },
	{ name: "Germany", code: "DE" },
	{ name: "Ghana", code: "GH" },
	{ name: "Greece", code: "GR" },
	{ name: "Iceland", code: "IS" },
	{ name: "India", code: "IN" },
	{ name: "Indonesia", code: "ID" },
	{ name: "Ireland", code: "IE" },
	{ name: "Israel", code: "IL" },
	{ name: "Italy", code: "IT" },
	{ name: "Jamaica", code: "JM" },
	{ name: "Japan", code: "JP" },
	{ name: "Kenya", code: "KE" },
	{ name: "Malaysia", code: "MY" },
	{ name: "Mexico", code: "MX" },
	{ name: "Morocco", code: "MA" },
	{ name: "Nepal", code: "NP" },
	{ name: "Netherlands", code: "NL" },
	{ name: "New Zealand", code: "NZ" },
	{ name: "Nigeria", code: "NG" },
	{ name: "Norway", code: "NO" },
	{ name: "Pakistan", code: "PK" },
	{ name: "Peru", code: "PE" },
	{ name: "Philippines", code: "PH" },
	{ name: "Poland", code: "PL" },
	{ name: "Portugal", code: "PT" },
	{ name: "Saudi Arabia", code: "SA" },
	{ name: "Singapore", code: "SG" },
	{ name: "South Africa", code: "ZA" },
	{ name: "South Korea", code: "KR" },
	{ name: "Spain", code: "ES" },
	{ name: "Sweden", code: "SE" },
	{ name: "Switzerland", code: "CH" },
	{ name: "Thailand", code: "TH" },
	{ name: "Turkey", code: "TR" },
	{ name: "Ukraine", code: "UA" },
	{ name: "United Arab Emirates", code: "AE" },
	{ name: "United Kingdom", code: "GB" },
	{ name: "United States", code: "US" },
	{ name: "Vietnam", code: "VN" }
];

// Grab the page pieces that JavaScript needs to update.
const homeView = document.querySelector("#home-view");
const detailView = document.querySelector("#detail-view");
const countryGrid = document.querySelector("#country-grid");
const countryDetail = document.querySelector("#country-detail");
const searchInput = document.querySelector("#search-input");
const statusMessage = document.querySelector("#status-message");
const backButton = document.querySelector("#back-button");
const themeButton = document.querySelector("#theme-button");

// Make a FlagsAPI link from the country's two-letter code.
function getFlagUrl(countryCode) {
	return `https://flagsapi.com/${countryCode}/flat/64.png`;
}

// Make a little box with the flag and a message in case it can't load.
function makeFlag(country, extraClass) {
	const flagBox = document.createElement("span");
	flagBox.className = `flag-box ${extraClass}`;

	const flagImage = document.createElement("img");
	flagImage.src = getFlagUrl(country.code);
	flagImage.alt = `Flag of ${country.name}`;
	flagImage.width = 64;
	flagImage.height = 43;
	flagImage.loading = "lazy";

	const errorMessage = document.createElement("span");
	errorMessage.className = "flag-error";
	errorMessage.textContent = "Flag unavailable";
	errorMessage.hidden = true;

	// If the image server has a problem, show a simple message instead.
	flagImage.addEventListener("error", function () {
		flagImage.hidden = true;
		errorMessage.hidden = false;
	});

	flagBox.append(flagImage, errorMessage);
	return flagBox;
}

// Show the countries that match what was typed in the search box.
function showCountries() {
	const searchText = searchInput.value.trim().toLowerCase();
	const matchingCountries = countries.filter(function (country) {
		return country.name.toLowerCase().includes(searchText);
	});

	// Clear the old cards so we can draw the updated list.
	countryGrid.replaceChildren();
	statusMessage.textContent = matchingCountries.length
		? `${matchingCountries.length} countries found.`
		: "No countries match your search.";

	matchingCountries.forEach(function (country) {
		// Each card is a link to a simple detail view.
		const card = document.createElement("a");
		card.className = "country-card";
		card.href = `?country=${country.code}`;
		card.setAttribute("aria-label", `See the flag for ${country.name}`);

		const name = document.createElement("h2");
		name.textContent = country.name;

		card.append(makeFlag(country, "card-flag"), name);
		countryGrid.append(card);
	});
}

// Show just the chosen country's name and flag on its own view.
function showCountryDetail(countryCode) {
	const country = countries.find(function (item) {
		return item.code === countryCode.toUpperCase();
	});

	countryDetail.replaceChildren();

	if (!country) {
		const message = document.createElement("p");
		message.className = "detail-message";
		message.textContent = "Sorry, that country is not on this list.";
		countryDetail.append(message);
		return;
	}

	const name = document.createElement("h1");
	name.textContent = country.name;

	countryDetail.append(makeFlag(country, "detail-flag"), name);
}

// Use the address to decide if we should show one country or the list.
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

// Update the list whenever someone types in the search box.
searchInput.addEventListener("input", showCountries);

// Go straight back to the country list.
backButton.addEventListener("click", function () {
	window.location.href = window.location.pathname;
});

// Switch between the light and dark colors.
themeButton.addEventListener("click", function () {
	const darkModeIsOn = document.body.dataset.theme === "dark";
	document.body.dataset.theme = darkModeIsOn ? "light" : "dark";
	themeButton.setAttribute("aria-pressed", String(!darkModeIsOn));
	themeButton.textContent = darkModeIsOn ? "☾ Dark mode" : "☀ Light mode";
});

// Draw the right view when the page first opens.
showCurrentPage();
