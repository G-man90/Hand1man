// List of available services with search labels and the section (card) they link to
const services = [
  { label: "Event catering", target: "catering" },
  { label: "Home meal delivery", target: "catering" },
  { label: "Party catering", target: "catering" },
  { label: "Buffet setup", target: "catering" },
  { label: "Private chef services", target: "catering" },
  { label: "Car washing", target: "vehicle" },
  { label: "Engine diagnostics", target: "vehicle" },
  { label: "Oil change", target: "vehicle" },
  { label: "Brake repair", target: "vehicle" },
  { label: "Battery replacement", target: "vehicle" },
  { label: "Tire change", target: "vehicle" },
  { label: "Plumbing repair", target: "home" },
  { label: "Electrical installation", target: "home" },
  { label: "AC servicing", target: "home" },
  { label: "TV wall mounting", target: "home" },
  { label: "Furniture assembly", target: "home" },
  { label: "Door/lock fixing", target: "home" },
  { label: "Clothes washing", target: "laundry" },
  { label: "Ironing and folding", target: "laundry" },
  { label: "Dry cleaning", target: "laundry" },
  { label: "Pickup and drop-off laundry", target: "laundry" },
  { label: "Stain treatment", target: "laundry" },
  { label: "Parcel delivery", target: "delivery" },
  { label: "Food delivery", target: "delivery" },
  { label: "Same-day courier", target: "delivery" },
  { label: "Medicine delivery", target: "delivery" },
  { label: "Document pickup", target: "delivery" },
  { label: "Home cleaning", target: "janitorial" },
  { label: "Office cleaning", target: "janitorial" },
  { label: "Deep cleaning", target: "janitorial" },
  { label: "Post-construction cleanup", target: "janitorial" },
  { label: "Disinfection services", target: "janitorial" }
];

// Mapping of target names to their respective subpage URLs
const cardLinks = {
  catering: "./SubPages/Catering Service/catering.html",
  vehicle: "./SubPages/Vehicle Services/vehicle.html",
  home: "./SubPages/Home Services/home.html",
  laundry: "./SubPages/Laundry Services/laundry.html",
  delivery: "./SubPages/Delivery and Pickup Services/delivery.html",
  janitorial: "./SubPages/Janitorial Services/janitorial.html"
};

// Select relevant DOM elements
const searchInput = document.getElementById("searchInput");
const dropdown = document.getElementById("dropdown");
const Stuff = document.getElementById("stuff");
const pfp = document.getElementById("pfpClick");

// Debugging: Check if elements are found
if (!searchInput || !dropdown) {
  console.error("searchInput or dropdown element not found!");
}

// Store the current matching services
let currentMatches = [];

/**
* Renders the dropdown items based on currentMatches
*/
function updateDropdown() {
  console.log("Updating dropdown with matches:", currentMatches); // Debug
  dropdown.innerHTML = "";

  if (currentMatches.length === 0) {
      const noMatch = document.createElement("div");
      noMatch.textContent = "No match found";
      noMatch.style.padding = "8px";
      noMatch.style.color = "gray";
      dropdown.appendChild(noMatch);
      dropdown.style.display = "block"; // Ensure dropdown is visible
      return;
  }

  currentMatches.forEach(match => {
      const div = document.createElement("div");
      div.className = "dropdown-item";

      // Highlight matching input using <mark>
      const regex = new RegExp(`(${searchInput.value})`, "gi");
      div.innerHTML = match.label.replace(regex, "<mark>$1</mark>");

      // Style
      div.style.padding = "8px";
      div.style.cursor = "pointer";
      div.style.borderBottom = "1px solid #eee";

      // Hover effects
      div.onmouseover = () => {
          div.style.background = "#f0f0f0";
      };
      div.onmouseout = () => {
          div.style.background = "white";
      };

      // Click to navigate
      div.onclick = () => {
          const page = cardLinks[match.target];
          if (page) {
              console.log("Navigating to:", page); // Debug
              window.location.href = page;
          } else {
              console.warn(`No page found for target: ${match.target}`);
          }
      };

      dropdown.appendChild(div);
  });

  dropdown.style.display = "block"; // Ensure dropdown is visible
}

/**
* Filters services based on input value
*/
searchInput.addEventListener("input", () => {
  console.log("Input value:", searchInput.value); // Debug
  const inputValue = searchInput.value.trim().toLowerCase();

  if (!inputValue) {
      dropdown.style.display = "none";
      currentMatches = [];
      return;
  }

  currentMatches = services.filter(service =>
      service.label.toLowerCase().includes(inputValue)
  );

  updateDropdown();
});

/**
* Hide dropdown when clicking outside
*/
document.addEventListener("click", event => {
  if (!event.target.closest(".dropdown") && event.target !== searchInput) {
      dropdown.style.display = "none";
      console.log("Dropdown hidden"); // Debug
  }
});

/**
* Make all service cards clickable and link to their respective pages
*/
document.querySelectorAll(".card").forEach(card => {
  card.addEventListener("click", () => {
      const id = card.id;
      const targetPage = cardLinks[id];
      if (targetPage) {
          console.log("Card clicked, navigating to:", targetPage); // Debug
          window.location.href = targetPage;
      } else {
          console.warn(`No page found for card: ${id}`);
      }
  });
});

//Pfp click brings out sidebar
pfp.addEventListener("click", (e)=>{
  console.log("open");
  e.preventDefault()
  Stuff.classList.toggle("show")
  pfp.classList.toggle("show")
})

document.addEventListener("click", event => {
  if (!event.target.closest(".pfp")) {
      Stuff.classList.toggle("noshow")
      console.log("Sidebar hidden"); // Debug
  }
});
