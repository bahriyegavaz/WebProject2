// Fleet Management - Simple data display
document.addEventListener('DOMContentLoaded', () => {
  let fleet = [];

  // Load fleet data from JSON
  async function loadFleetData() {
    try {
      const response = await fetch('data/fleet.json');
      fleet = await response.json();
      renderFleetTable();
    } catch (error) {
      console.error('Error loading fleet data:', error);
      const tableBody = document.getElementById('fleetTableBody');
      if (tableBody) {
        tableBody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 2rem; color: red;">Error loading fleet data</td></tr>';
      }
    }
  }

  // Render fleet table
  function renderFleetTable() {
    const tableBody = document.getElementById('fleetTableBody');
    if (!tableBody) return;

    tableBody.innerHTML = '';
    
    if (fleet.length === 0) {
      tableBody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 2rem;">No fleet data available</td></tr>';
      return;
    }

    fleet.forEach(vehicle => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${vehicle.name}</td>
        <td>${vehicle.type}</td>
        <td>${vehicle.capacityKg.toLocaleString()}</td>
        <td>₺${vehicle.fuelCost}</td>
        <td>₺${vehicle.type === 'Ship' ? vehicle.crewCost : vehicle.driverCost}</td>
        <td>₺${vehicle.maintenance}</td>
        <td><span class="status status-available">${vehicle.status || 'Available'}</span></td>
      `;
      tableBody.appendChild(row);
    });
  }

  // Initialize
  loadFleetData();
});
