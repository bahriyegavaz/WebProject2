// Tab switching functionality
document.addEventListener('DOMContentLoaded', () => {
  console.log('Admin panel loaded');
  
  const navButtons = document.querySelectorAll('.nav-button');
  const tabContents = document.querySelectorAll('.tab-content');

  // Initialize state
  let shipments = JSON.parse(localStorage.getItem('shipments')) || [];
  let containers = JSON.parse(localStorage.getItem('containers')) || [];
  
  // Initialize inventory with default values if not exists
  if (!localStorage.getItem('inventory')) {
    const initialInventory = {
      Fresh: { amount: 500000, minStock: 500000 },
      Frozen: { amount: 500000, minStock: 500000 },
      Organic: { amount: 500000, minStock: 500000 }
    };
    localStorage.setItem('inventory', JSON.stringify(initialInventory));
  }

  // Tab switching
  navButtons.forEach(button => {
    button.addEventListener('click', () => {
      console.log('Tab clicked:', button.dataset.tab);
      navButtons.forEach(btn => btn.classList.remove('active'));
      tabContents.forEach(tab => tab.classList.remove('active'));
      
      button.classList.add('active');
      const targetTab = document.getElementById(button.dataset.tab);
      if (targetTab) {
        targetTab.classList.add('active');
      }
      
      // Refresh data when switching tabs
      if (button.dataset.tab === 'shipments') {
        renderShipmentsTable();
      } else if (button.dataset.tab === 'optimization') {
        renderContainersTable();
      } else if (button.dataset.tab === 'inventory') {
        updateInventoryDisplay();
      }
    });
  });

  // Initialize shipments table
  function renderShipmentsTable() {
    const tableBody = document.getElementById('shipmentTableBody');
    if (!tableBody) return;

    shipments = JSON.parse(localStorage.getItem('shipments')) || [];
    tableBody.innerHTML = '';
    
    if (shipments.length === 0) {
      tableBody.innerHTML = '<tr><td colspan="8" style="text-align: center; padding: 2rem;">No shipments yet. Create a shipment from the customer portal.</td></tr>';
      return;
    }
    
    shipments.forEach(shipment => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${shipment.id}</td>
        <td>${shipment.customerName}</td>
        <td>${shipment.productName}</td>
        <td>${shipment.productWeight} kg</td>
        <td>${shipment.destination}</td>
        <td>${shipment.containerType}</td>
        <td><span class="status status-${shipment.status.toLowerCase().replace(/\s/g, '')}">${shipment.status}</span></td>
        <td>₺${shipment.cost}</td>
      `;
      tableBody.appendChild(row);
    });
  }

  // Container optimization
  const optimizeBtn = document.getElementById('optimizeBtn');
  if (optimizeBtn) {
    optimizeBtn.addEventListener('click', optimizeContainers);
  }

  function optimizeContainers() {
    shipments = JSON.parse(localStorage.getItem('shipments')) || [];
    const pendingShipments = shipments.filter(s => s.status === 'Pending');
    
    if (pendingShipments.length === 0) {
      alert('No pending shipments to optimize');
      return;
    }
    
    // Group shipments by destination and transport mode
    const shipmentGroups = {};
    pendingShipments.forEach(shipment => {
      const key = `${shipment.destination}-${shipment.transportMode}`;
      if (!shipmentGroups[key]) {
        shipmentGroups[key] = [];
      }
      shipmentGroups[key].push(shipment);
    });

    // Process each group
    Object.values(shipmentGroups).forEach(group => {
      // Sort shipments by weight (largest first)
      group.sort((a, b) => b.productWeight - a.productWeight);
      
      // Find or create container
      let container = containers.find(c => 
        c.type === group[0].containerType && 
        (c.status === 'Empty' || !c.status)
      );

      if (!container) {
        container = {
          id: 'CNT-' + Date.now(),
          type: group[0].containerType,
          capacity: getContainerCapacity(group[0].containerType),
          currentLoad: 0,
          shipments: [],
          status: 'Empty'
        };
        containers.push(container);
      }

      // Fill container
      group.forEach(shipment => {
        if (container.currentLoad + shipment.productWeight <= container.capacity) {
          container.shipments.push(shipment.id);
          container.currentLoad += shipment.productWeight;
          shipment.status = 'Ready for Transport';
          shipment.containerId = container.id;
        }
      });

      container.status = container.currentLoad > 0 ? 'Ready' : 'Empty';
    });

    // Update storage and UI
    localStorage.setItem('containers', JSON.stringify(containers));
    localStorage.setItem('shipments', JSON.stringify(shipments));
    renderContainersTable();
    renderShipmentsTable();
    alert(`Optimization complete! ${containers.filter(c => c.status === 'Ready').length} containers prepared for transport.`);
  }

  function getContainerCapacity(type) {
    const capacities = {
      'Small': 2000,
      'Medium': 5000,
      'Large': 10000
    };
    return capacities[type] || 2000;
  }

  // Render containers table
  function renderContainersTable() {
    const tableBody = document.getElementById('containerTableBody');
    if (!tableBody) return;

    containers = JSON.parse(localStorage.getItem('containers')) || [];
    tableBody.innerHTML = '';
    
    if (containers.length === 0) {
      tableBody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 2rem;">No containers yet. Click "Optimize Containers" to create containers from pending shipments.</td></tr>';
      return;
    }
    
    containers.forEach(container => {
      const row = document.createElement('tr');
      const canDispatch = container.status === 'Ready';
      const isInTransit = container.status === 'In Transit';
      
      row.innerHTML = `
        <td>${container.id}</td>
        <td>${container.type}</td>
        <td>${container.capacity} kg</td>
        <td>${container.currentLoad} kg</td>
        <td>${container.shipments.length > 0 ? container.shipments.join(', ') : 'Empty'}</td>
        <td><span class="status status-${container.status.toLowerCase().replace(/\s/g, '')}">${container.status}</span></td>
        <td>
          ${canDispatch ? `<button class="admin-button" onclick="dispatchContainer('${container.id}')">Dispatch</button>` : ''}
          ${isInTransit ? `<button class="admin-button" onclick="markContainerArrived('${container.id}')">Mark Arrived</button>` : ''}
        </td>
      `;
      tableBody.appendChild(row);
    });
  }

  // Container actions
  window.dispatchContainer = function(containerId) {
    containers = JSON.parse(localStorage.getItem('containers')) || [];
    shipments = JSON.parse(localStorage.getItem('shipments')) || [];
    
    const container = containers.find(c => c.id.toString() === containerId);
    if (container) {
      container.status = 'In Transit';
      container.shipments.forEach(shipmentId => {
        const shipment = shipments.find(s => s.id.toString() === shipmentId.toString());
        if (shipment) {
          shipment.status = 'In Transit';
        }
      });
      
      localStorage.setItem('containers', JSON.stringify(containers));
      localStorage.setItem('shipments', JSON.stringify(shipments));
      renderContainersTable();
      renderShipmentsTable();
      alert('Container dispatched successfully!');
    }
  };

  window.markContainerArrived = function(containerId) {
    containers = JSON.parse(localStorage.getItem('containers')) || [];
    shipments = JSON.parse(localStorage.getItem('shipments')) || [];
    
    const container = containers.find(c => c.id.toString() === containerId);
    if (container) {
      container.status = 'Delivered';
      container.shipments.forEach(shipmentId => {
        const shipment = shipments.find(s => s.id.toString() === shipmentId.toString());
        if (shipment) {
          shipment.status = 'Delivered';
        }
      });
      
      localStorage.setItem('containers', JSON.stringify(containers));
      localStorage.setItem('shipments', JSON.stringify(shipments));
      renderContainersTable();
      renderShipmentsTable();
      
      // Update financials
      if (typeof updateFinancials === 'function') {
        updateFinancials();
      }
      alert('Container marked as arrived!');
    }
  };

  // Inventory Management
  function updateInventoryDisplay() {
    const inventory = JSON.parse(localStorage.getItem('inventory')) || {};
    
    Object.entries(inventory).forEach(([type, data]) => {
      const card = document.getElementById(`${type.toLowerCase()}Stock`);
      if (card) {
        const amountEl = card.querySelector('.stock-amount');
        const statusEl = card.querySelector('.stock-status');
        
        if (amountEl) amountEl.textContent = data.amount.toLocaleString();
        
        if (statusEl) {
          if (data.amount < data.minStock) {
            statusEl.textContent = '⚠️ LOW';
            statusEl.className = 'stock-status low';
          } else {
            statusEl.textContent = '✓ OK';
            statusEl.className = 'stock-status ok';
          }
        }
      }
    });
  }

  // Add Stock Modal
  const addStockBtn = document.getElementById('addStockBtn');
  const addStockModal = document.getElementById('addStockModal');
  const addStockForm = document.getElementById('addStockForm');

  if (addStockBtn) {
    addStockBtn.addEventListener('click', () => {
      if (addStockModal) {
        addStockModal.classList.add('active');
      }
    });
  }

  window.closeModal = function() {
    if (addStockModal) {
      addStockModal.classList.remove('active');
    }
  };

  if (addStockForm) {
    addStockForm.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const type = document.getElementById('productType').value;
      const amount = parseInt(document.getElementById('amount').value);

      if (type && amount && amount > 0) {
        let inventory = JSON.parse(localStorage.getItem('inventory')) || {};
        
        if (!inventory[type]) {
          inventory[type] = { amount: 0, minStock: 500000 };
        }
        
        inventory[type].amount += amount;
        localStorage.setItem('inventory', JSON.stringify(inventory));
        updateInventoryDisplay();
        closeModal();
        addStockForm.reset();
        alert(`Successfully added ${amount.toLocaleString()} kg of ${type} products!`);
      }
    });
  }

  // Initial render
  renderShipmentsTable();
  renderContainersTable();
  updateInventoryDisplay();
});
