// Inventory Management System
document.addEventListener('DOMContentLoaded', () => {
  // Initialize inventory if not exists
  if (!localStorage.getItem('inventory')) {
    const initialInventory = {
      Fresh: { amount: 500000, minStock: 500000 },
      Frozen: { amount: 500000, minStock: 500000 },
      Organic: { amount: 500000, minStock: 500000 }
    };
    localStorage.setItem('inventory', JSON.stringify(initialInventory));
  }

  // Update inventory display
  function updateInventoryDisplay() {
    const inventory = JSON.parse(localStorage.getItem('inventory')) || {};
    
    Object.entries(inventory).forEach(([type, data]) => {
      const cardId = `${type.toLowerCase()}Stock`;
      const card = document.getElementById(cardId);
      
      if (card) {
        const amountEl = card.querySelector('.stock-amount');
        const statusEl = card.querySelector('.stock-status');
        
        if (amountEl) {
          amountEl.textContent = data.amount.toLocaleString();
        }
        
        if (statusEl) {
          if (data.amount < data.minStock) {
            statusEl.textContent = 'LOW';
            statusEl.className = 'stock-status low';
          } else {
            statusEl.textContent = 'OK';
            statusEl.className = 'stock-status ok';
          }
        }
      }
    });
  }

  // Add stock button handling
  const addStockBtn = document.getElementById('addStockBtn');
  if (addStockBtn) {
    addStockBtn.addEventListener('click', () => {
      const modal = document.getElementById('addStockModal');
      if (modal) modal.classList.add('active');
    });
  }

  // Close modal function
  window.closeModal = function() {
    const modal = document.getElementById('addStockModal');
    if (modal) modal.classList.remove('active');
  };

  // Handle adding stock
  const addStockForm = document.getElementById('addStockForm');
  if (addStockForm) {
    addStockForm.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const type = document.getElementById('productType').value;
      const amount = parseInt(document.getElementById('amount').value);
      
      if (!type || !amount || amount <= 0) {
        alert('Please enter a valid product type and amount');
        return;
      }

      const inventory = JSON.parse(localStorage.getItem('inventory')) || {};
      
      if (inventory[type]) {
        inventory[type].amount += amount;
        localStorage.setItem('inventory', JSON.stringify(inventory));
        
        // Update display immediately
        updateInventoryDisplay();
        
        // Close modal
        closeModal();
        
        // Reset form
        addStockForm.reset();
        
        alert(`Successfully added ${amount.toLocaleString()} kg of ${type} products to inventory!`);
      }
    });
  }

  // Handle stock reduction for shipments
  window.updateInventoryForShipment = function(shipment) {
    if (!shipment || !shipment.productCategory || !shipment.productWeight) return;

    const inventory = JSON.parse(localStorage.getItem('inventory')) || {};
    const category = shipment.productCategory;

    if (inventory[category]) {
      // Check if enough stock
      if (inventory[category].amount < shipment.productWeight) {
        throw new Error(`Insufficient ${category} stock for shipment`);
      }

      // Reduce stock
      inventory[category].amount -= shipment.productWeight;
      
      // Save updated inventory
      localStorage.setItem('inventory', JSON.stringify(inventory));
      
      // Update display if on inventory page
      updateInventoryDisplay();

      // Check if stock is low
      if (inventory[category].amount < inventory[category].minStock) {
        console.warn(`⚠️ Warning: ${category} stock is running low (${inventory[category].amount.toLocaleString()} kg remaining)`);
      }
    }
  };

  // Initial render
  updateInventoryDisplay();
});
