const weatherContainer = document.querySelector('footer[class="primary"]');

if (weatherContainer) {
  const weatherWidget = document.createElement("article");
  weatherWidget.className = "widget";
  weatherWidget.setAttribute("aria-labelledby", "local-weather-title");

  const heading = document.createElement("h3");
  heading.id = "local-weather-title";
  heading.textContent = "Local Info";

  const status = document.createElement("p");
  status.setAttribute("aria-live", "polite");
  status.textContent = "Getting your location...";

  weatherWidget.append(heading, status);
  weatherContainer.prepend(weatherWidget);

  function showError(message) {
    status.textContent = message;
  }

  function showWeather(position) {
    const { latitude, longitude } = position.coords;
    const parameters = new URLSearchParams({
      latitude,
      longitude,
      current: "temperature_2m",
      temperature_unit: "fahrenheit",
      timezone: "auto",
    });

    fetch(`https://api.open-meteo.com/v1/forecast?${parameters}`)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Weather service returned ${response.status}.`);
        }
        return response.json();
      })
      .then((data) => {
        const current = data.current;
        if (!current) {
          throw new Error("Current weather data is unavailable.");
        }

        const timeParts = current.time?.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
        if (!timeParts || !Number.isFinite(current.temperature_2m)) {
          throw new Error("Current weather data is incomplete.");
        }

        const [, year, month, day, hour, minute] = timeParts;
        const localDateTime = new Date(Date.UTC(
          Number(year),
          Number(month) - 1,
          Number(day),
          Number(hour),
          Number(minute),
        ));
        const localDate = new Intl.DateTimeFormat("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
          timeZone: "UTC",
        }).format(localDateTime);
        const localTime = new Intl.DateTimeFormat("en-US", {
          hour: "numeric",
          minute: "2-digit",
          timeZone: "UTC",
        }).format(localDateTime);
        const details = [
          `Local time: ${localTime}`,
          `Current date: ${localDate}`,
          `Temperature: ${current.temperature_2m}°F`,
        ];

        status.replaceChildren(
          ...details.map((detail) => {
            const line = document.createElement("p");
            line.textContent = detail;
            return line;
          }),
        );
      })
      .catch((error) => {
        console.error("Unable to load local weather:", error);
        showError("Weather is currently unavailable. Please try again later.");
      });
  }

  if (!("geolocation" in navigator)) {
    showError("Your browser does not support location access.");
  } else {
    navigator.geolocation.getCurrentPosition(
      showWeather,
      (error) => {
        const messages = {
          1: "Location access was denied. Allow location access to see local weather.",
          2: "Your location could not be determined.",
          3: "The location request timed out. Please try again.",
        };
        showError(messages[error.code] || "Unable to get your location.");
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  }
}

