document.addEventListener("DOMContentLoaded", () => {
  const destinationSelect = document.getElementById("destination");
  const form = document.getElementById("shipmentForm");
  const tableBody = document.getElementById("shipmentTableBody");
  const trackingForm = document.getElementById("trackingForm");
  const trackingResult = document.getElementById("trackingResult");

  // Initialize shipments from localStorage
  let shipments = JSON.parse(localStorage.getItem("shipments")) || [];

  // Initialize inventory if not exists
  if (!localStorage.getItem('inventory')) {
    const initialInventory = {
      Fresh: { amount: 500000, minStock: 500000 },
      Frozen: { amount: 500000, minStock: 500000 },
      Organic: { amount: 500000, minStock: 500000 }
    };
    localStorage.setItem('inventory', JSON.stringify(initialInventory));
  }

  // Load destinations
  fetch("data/destination.json")
    .then((response) => {
      if (!response.ok) throw new Error("Failed to load destinations");
      return response.json();
    })
    .then((destinations) => {
      destinations.forEach((destination) => {
        const option = document.createElement("option");
        option.value = `${destination.city}, ${destination.country}`;
        option.textContent = `${destination.city}, ${destination.country}`;
        destinationSelect.appendChild(option);
      });
    })
    .catch((error) => {
      console.error("Error loading destinations:", error);
    });

  // Handle shipment form submission
  if (form) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();

      const customerName = document.getElementById("customerName").value.trim();
      const productName = document.getElementById("productName").value.trim();
      const productCategory = document.getElementById("productCategory").value;
      const productWeight = parseFloat(document.getElementById("productWeight").value);
      const containerType = document.getElementById("containerType").value;
      const destination = destinationSelect.value;
      const transportMode = document.getElementById("transportMode").value;

      if (!customerName || !productName || !productWeight || !destination || !containerType || !transportMode || !productCategory) {
        alert("Please fill in all required fields.");
        return;
      }

      // Check inventory
      const inventory = JSON.parse(localStorage.getItem('inventory')) || {};
      if (!inventory[productCategory] || inventory[productCategory].amount < productWeight) {
        alert(`⚠️ Insufficient ${productCategory} stock! Available: ${inventory[productCategory]?.amount || 0} kg`);
        return;
      }

      // Calculate shipping cost based on destination and container type
      fetch("data/destination.json")
        .then((response) => response.json())
        .then((destinations) => {
          const selectedDestination = destinations.find(
            (dest) => `${dest.city}, ${dest.country}` === destination
          );

          if (!selectedDestination) {
            alert("Invalid destination selected.");
            return;
          }

          const containerRates = {
            Small: 5,
            Medium: 8,
            Large: 12,
          };
          const ratePerKm = containerRates[containerType];
          const totalPrice = selectedDestination.distance * ratePerKm;

          // Generate unique ID for the shipment
          const shipmentId = Date.now().toString();

          // Create new shipment object
          const newShipment = {
            id: shipmentId,
            customerName,
            productName,
            productCategory,
            productWeight,
            containerType,
            destination,
            transportMode,
            cost: totalPrice,
            status: "Pending",
            createdAt: new Date().toISOString()
          };

          // Add to shipments array and save to localStorage
          shipments.push(newShipment);
          localStorage.setItem("shipments", JSON.stringify(shipments));

          // Update inventory - reduce stock
          inventory[productCategory].amount -= productWeight;
          localStorage.setItem('inventory', JSON.stringify(inventory));

          // Check if stock is low
          if (inventory[productCategory].amount < inventory[productCategory].minStock) {
            console.warn(`⚠️ ${productCategory} stock is running low: ${inventory[productCategory].amount.toLocaleString()} kg remaining`);
          }

          // Show success message with shipment ID
          alert(
            `✅ Shipment created successfully!\n\n` +
            `Shipment ID: ${shipmentId}\n` +
            `Customer: ${customerName}\n` +
            `Product: ${productName}\n` +
            `Category: ${productCategory}\n` +
            `Weight: ${productWeight} kg\n` +
            `Container: ${containerType}\n` +
            `Destination: ${destination}\n` +
            `Total Price: ₺${totalPrice}\n\n` +
            `Please save your Shipment ID for tracking!`
          );

          // Reset form and update table
          form.reset();
          renderShipmentTable();
        })
        .catch((error) => {
          console.error("Error creating shipment:", error);
          alert("Error creating shipment. Please try again.");
        });
    });
  }

  // Handle tracking form submission
  if (trackingForm) {
    trackingForm.addEventListener("submit", (event) => {
      event.preventDefault();

      const orderId = document.getElementById("orderId").value.trim();
      const shipment = shipments.find((s) => s.id === orderId);

      if (shipment) {
        trackingResult.innerHTML = `
          <div class="tracking-details">
            <h3>📦 Shipment Details</h3>
            <div class="detail-row">
              <p><strong>Order ID:</strong> ${shipment.id}</p>
              <p><strong>Status:</strong> <span class="status status-${shipment.status.toLowerCase()}">${shipment.status}</span></p>
            </div>
            <div class="detail-row">
              <p><strong>Customer:</strong> ${shipment.customerName}</p>
              <p><strong>Created:</strong> ${new Date(shipment.createdAt).toLocaleString()}</p>
            </div>
            <div class="detail-row">
              <p><strong>Product:</strong> ${shipment.productName}</p>
              <p><strong>Category:</strong> ${shipment.productCategory}</p>
            </div>
            <div class="detail-row">
              <p><strong>Weight:</strong> ${shipment.productWeight} kg</p>
              <p><strong>Container:</strong> ${shipment.containerType}</p>
            </div>
            <div class="detail-row">
              <p><strong>Destination:</strong> ${shipment.destination}</p>
              <p><strong>Transport Mode:</strong> ${shipment.transportMode}</p>
            </div>
            <div class="detail-row">
              <p><strong>Cost:</strong> ₺${shipment.cost}</p>
            </div>
          </div>
        `;
      } else {
        trackingResult.innerHTML = `
          <div class="tracking-error">
            <p>❌ Shipment not found. Please check the ID and try again.</p>
          </div>
        `;
      }
    });
  }

  // Helper function to render shipments table
  function renderShipmentTable() {
    if (!tableBody) return;
    
    tableBody.innerHTML = "";
    shipments.forEach((s) => {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td>${s.destination}</td>
        <td>${s.containerType}</td>
        <td>${s.productWeight} kg</td>
        <td>${s.transportMode}</td>
        <td><span class="status status-${s.status.toLowerCase()}">${s.status}</span></td>
        <td>₺${s.cost}</td>
      `;
      tableBody.appendChild(row);
    });
  }

  // Initial render of shipments table
  renderShipmentTable();
});
