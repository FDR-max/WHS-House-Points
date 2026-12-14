const sheetQueryUrl = "https://docs.google.com/spreadsheets/d/1k3m8QPVJctwcXX-jmMzKU6Fl3bh8u7of7PbEo4xHx_Y/gviz/tq?range=M3%3AN6&headers=0";
const statusElement = document.getElementById("status");
const refreshButton = document.getElementById("refresh");
const houseContainer = document.getElementById("house-container");
let loading = false;

function setStatus(message, state) {
  statusElement.textContent = message;
  statusElement.dataset.state = state || "";
}

function getPoints(dataTable, row) {
  const rawPoints = dataTable.getValue(row, 1);
  if (typeof rawPoints === "number") return rawPoints;

  const pointsText = String(rawPoints || "").replace(/,/g, "").trim();
  if (!pointsText) return Number.NEGATIVE_INFINITY;
  const points = Number(pointsText);
  return Number.isFinite(points) ? points : Number.NEGATIVE_INFINITY;
}

function getHouseColorClass(name) {
  const team = String(name).toLowerCase();
  if (/\bblue\b/.test(team)) return "house-blue";
  if (/\byellow\b/.test(team)) return "house-yellow";
  if (/\bgreen\b/.test(team)) return "house-green";
  if (/\bred\b/.test(team)) return "house-red";
  return "";
}

function getOrdinal(position) {
  const remainder = position % 100;
  if (remainder >= 11 && remainder <= 13) return `${position}th`;

  switch (position % 10) {
    case 1: return `${position}st`;
    case 2: return `${position}nd`;
    case 3: return `${position}rd`;
    default: return `${position}th`;
  }
}

function displayData(dataTable) {
  const rows = Array.from({ length: dataTable.getNumberOfRows() }, (_, row) => row);
  rows.sort((left, right) => getPoints(dataTable, right) - getPoints(dataTable, left));

  if (rows.length === 0) {
    const emptyMessage = document.createElement("p");
    emptyMessage.className = "empty";
    emptyMessage.textContent = "There is no house points data in cells M3:N6 yet.";
    houseContainer.replaceChildren(emptyMessage);
    return;
  }

  const houseCards = document.createDocumentFragment();
  rows.forEach((row, index) => {
    const name = dataTable.getFormattedValue(row, 0) || dataTable.getValue(row, 0) || "House";
    const points = dataTable.getFormattedValue(row, 1) || dataTable.getValue(row, 1) || "0";
    const houseCard = document.createElement("article");
    houseCard.classList.add("house-card");
    const houseColorClass = getHouseColorClass(name);
    if (houseColorClass) houseCard.classList.add(houseColorClass);

    const housePosition = document.createElement("span");
    housePosition.className = "house-position";
    housePosition.textContent = getOrdinal(index + 1);
    housePosition.setAttribute("aria-label", `Position ${index + 1}`);

    const houseName = document.createElement("h2");
    houseName.className = "house-name";
    houseName.textContent = name;

    const houseScore = document.createElement("p");
    houseScore.className = "house-score";
    const scoreLabel = document.createElement("span");
    scoreLabel.textContent = "Points";
    const scoreValue = document.createElement("strong");
    scoreValue.textContent = points;
    houseScore.append(scoreLabel, scoreValue);

    houseCard.append(housePosition, houseName, houseScore);
    houseCards.appendChild(houseCard);
  });
  houseContainer.replaceChildren(houseCards);
}

function loadSheetData() {
  if (loading) return;
  loading = true;
  refreshButton.disabled = true;
  setStatus("Loading the latest data…");

  const query = new google.visualization.Query(sheetQueryUrl);
  query.setTimeout(15000);
  query.send((response) => {
    loading = false;
    refreshButton.disabled = false;

    if (response.isError()) {
      setStatus("Could not load cells M3:N6. Check the sheet sharing settings and try again.", "error");
      return;
    }

    displayData(response.getDataTable());
    setStatus(`Last updated ${new Date().toLocaleTimeString()}.`);
  });
}

refreshButton.addEventListener("click", loadSheetData);

if (window.google && window.google.charts) {
  google.charts.load("current", { packages: ["table"] });
  google.charts.setOnLoadCallback(loadSheetData);
  window.setInterval(loadSheetData, 60000);
} else {
  refreshButton.disabled = true;
  setStatus("Could not load the Google Sheets viewer. Please reload the page.", "error");
}
