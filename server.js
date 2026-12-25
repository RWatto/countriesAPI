// These built-in Node tools help run the server and read the page files.
const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");

// Use the port from the host, or 3000 when we're running it locally.
const port = Number(process.env.PORT) || 3000;
const apiUrl = new URL("https://api.restcountries.com/countries/v5");

// Ask the API for just the country info this page actually uses.
const responseFields = [
	"names.common",
	"names.official",
	"names.native",
	"codes.alpha_2",
	"codes.alpha_3",
	"flag.url_svg",
	"flag.url_png",
	"population",
	"region",
	"subregion",
	"capitals.name",
	"tlds",
	"currencies.name",
	"languages.name",
	"borders"
].join(",");

// Keep the fetched list around for a bit so reloads don't call the API again.
const cacheDuration = 15 * 60 * 1000;
let cachedCountries;
let cacheUpdatedAt = 0;

// Send a JSON reply back to the browser.
function sendJson(response, status, data) {
	response.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
	response.end(JSON.stringify(data));
}

// Get every page of countries from REST Countries, then save the result.
async function getCountries() {
	if (cachedCountries && Date.now() - cacheUpdatedAt < cacheDuration) {
		return cachedCountries;
	}

	const apiKey = process.env.REST_COUNTRIES_API_KEY;
	if (!apiKey) {
		throw new Error("Set the REST_COUNTRIES_API_KEY environment variable to use the API.");
	}

	const countries = [];
	const limit = 100;
	let offset = 0;
	let total = Infinity;

	while (offset < total) {
		// The API sends up to 100 countries at a time, so ask for the next page.
		const requestUrl = new URL(apiUrl);
		requestUrl.searchParams.set("limit", String(limit));
		requestUrl.searchParams.set("offset", String(offset));
		requestUrl.searchParams.set("response_fields", responseFields);

		const apiResponse = await fetch(requestUrl, {
			headers: { Authorization: `Bearer ${apiKey}` }
		});
		const payload = await apiResponse.json();

		// Stop here if the API reply isn't the country list we expected.
		if (!apiResponse.ok || payload.errors?.length || !Array.isArray(payload.data?.objects)) {
			throw new Error("REST Countries could not return country data.");
		}

		const batch = payload.data.objects;
		countries.push(...batch);
		offset += batch.length;
		total = Number(payload.data.meta?.total) || offset;

		if (batch.length < limit) {
			break;
		}
	}

	if (!countries.length) {
		throw new Error("REST Countries returned no countries.");
	}

	cachedCountries = countries;
	cacheUpdatedAt = Date.now();
	return countries;
}

// These are the only files the little web server needs to hand out.
const staticFiles = {
	"/": ["index.html", "text/html; charset=utf-8"],
	"/index.html": ["index.html", "text/html; charset=utf-8"],
	"/style.css": ["style.css", "text/css; charset=utf-8"],
	"/script.js": ["script.js", "text/javascript; charset=utf-8"]
};

// Route browser requests to either the API or one of the page files.
const server = http.createServer(async function (request, response) {
	const requestUrl = new URL(request.url, "http://localhost");

	// This simple app only needs to answer GET requests.
	if (request.method !== "GET") {
		sendJson(response, 405, { error: "Only GET requests are supported." });
		return;
	}

	// The browser gets country data from here; the API key stays on the server.
	
	if (requestUrl.pathname === "/api/countries") {
		try {
			sendJson(response, 200, await getCountries());
		} catch (error) {
			console.error(error.message);
			sendJson(response, 502, {
				error: "Could not load country data. Check the API key and try again."
			});
		}
		return;
	}

	// Serve the HTML, CSS, and JavaScript files for the site.
	const file = staticFiles[requestUrl.pathname];
	if (!file) {
		response.writeHead(404);
		response.end("Not found");
		return;
	}

	try {
		const fileContents = await fs.readFile(path.join(__dirname, file[0]));
		response.writeHead(200, { "Content-Type": file[1] });
		response.end(fileContents);
	} catch (error) {
		console.error(`Could not read ${file[0]}:`, error);
		response.writeHead(500);
		response.end("Could not load the page.");
	}
});

// Start listening so the browser can open the app.
server.listen(port, "127.0.0.1", function () {
	console.log(`REST Countries app is running at http://localhost:${port}`);
});
