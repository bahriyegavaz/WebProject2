async function loadFleet() {
  const fleet = await fetch("../data/fleet.json").then(r => r.json());
  return fleet;
}

async function loadShipments() {
  const shipments = await fetch("../data/shipment.json").then((r) => r.json());
  return shipments;
}

function calculateTripExpense(vehicle, distance) {
  const fuelExpense = vehicle.fuelCostPerKm * distance;
  const crewExpense = vehicle.crewOrDriverCost;
  const maintenanceExpense = vehicle.maintenance;
  const totalExpense = fuelExpense + crewExpense + maintenanceExpense;

  return {
    vehicle: vehicle.name,
    distance,
    fuelExpense,
    crewExpense,
    maintenanceExpense,
    totalExpense
  };
}

async function generateComprehensiveFinancialReport(distance = 1000) {
  const fleet = await loadFleet();
  const shipments = await loadShipments();

  // Calculate Fleet Expenses
  const fleetReports = fleet.map((vehicle) => calculateTripExpense(vehicle, distance));
  const totalFleetExpense = fleetReports.reduce((sum, report) => sum + report.totalExpense, 0);

  // Calculate Revenue
  const totalRevenue = shipments
    .filter((shipment) => shipment.status === "Completed")
    .reduce((sum, shipment) => sum + shipment.cost, 0);

  // Calculate Financial Metrics
  const netIncome = totalRevenue - totalFleetExpense;
  const tax = netIncome * 0.2;
  const profitAfterTax = netIncome - tax;

  displayComprehensiveFinancialReport(fleetReports, totalRevenue, totalFleetExpense, netIncome, tax, profitAfterTax);
}

function displayComprehensiveFinancialReport(fleetReports, revenue, expenses, netIncome, tax, profit) {
  const container = document.getElementById("financial-report");
  if (!container) return;

  container.innerHTML = `
    <h2>Comprehensive Financial Report</h2>
    <table border="1" cellpadding="6" cellspacing="0">
      <thead>
        <tr>
          <th>Total Revenue (₺)</th>
          <th>Total Expenses (₺)</th>
          <th>Net Income (₺)</th>
          <th>Tax (₺)</th>
          <th>Profit After Tax (₺)</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>${revenue.toLocaleString()}</td>
          <td>${expenses.toLocaleString()}</td>
          <td>${netIncome.toLocaleString()}</td>
          <td>${tax.toLocaleString()}</td>
          <td><strong>${profit.toLocaleString()}</strong></td>
        </tr>
      </tbody>
    </table>

    <h3>Fleet Financial Details</h3>
    <table border="1" cellpadding="6" cellspacing="0">
      <thead>
        <tr>
          <th>Vehicle</th>
          <th>Distance (km)</th>
          <th>Fuel Expense (₺)</th>
          <th>Crew/Driver (₺)</th>
          <th>Maintenance (₺)</th>
          <th>Total Expense (₺)</th>
        </tr>
      </thead>
      <tbody>
        ${fleetReports
          .map(
            (r) => `
          <tr>
            <td>${r.vehicle}</td>
            <td>${r.distance}</td>
            <td>${r.fuelExpense.toLocaleString()}</td>
            <td>${r.crewExpense.toLocaleString()}</td>
            <td>${r.maintenanceExpense.toLocaleString()}</td>
            <td><strong>${r.totalExpense.toLocaleString()}</strong></td>
          </tr>
        `
          )
          .join("")}
      </tbody>
    </table>
  `;
}

document.addEventListener('DOMContentLoaded', () => {
  // Financial state
  let financialData = {
    grossRevenue: 0,
    totalExpenses: 0,
    taxAmount: 0,
    netProfit: 0,
    expenseBreakdown: {
      fuel: 0,
      crew: 0,
      maintenance: 0,
      other: 0
    }
  };

  // Update financial overview
  function updateFinancials() {
    // Calculate gross revenue from delivered shipments
    const shipments = JSON.parse(localStorage.getItem('shipments')) || [];
    const deliveredShipments = shipments.filter(s => s.status === 'Delivered');
    
    financialData.grossRevenue = deliveredShipments.reduce((sum, s) => sum + s.cost, 0);

    // Calculate expenses from fleet operations
    const fleet = JSON.parse(localStorage.getItem('fleet')) || [];
    let totalFuelExpense = 0;
    let totalCrewExpense = 0;
    let totalMaintenance = 0;

    fleet.forEach(vehicle => {
      if (vehicle.lastTripExpense) {
        totalFuelExpense += vehicle.fuelCost || 0;
        totalCrewExpense += vehicle.type === 'Ship' ? vehicle.crewCost : vehicle.driverCost;
        totalMaintenance += vehicle.maintenance;
      }
    });

    financialData.expenseBreakdown = {
      fuel: totalFuelExpense,
      crew: totalCrewExpense,
      maintenance: totalMaintenance,
      other: totalFuelExpense * 0.1 // Miscellaneous expenses
    };

    financialData.totalExpenses = Object.values(financialData.expenseBreakdown)
      .reduce((sum, expense) => sum + expense, 0);

    // Calculate tax and net profit
    financialData.taxAmount = Math.max(0, (financialData.grossRevenue - financialData.totalExpenses) * 0.20);
    financialData.netProfit = financialData.grossRevenue - financialData.totalExpenses - financialData.taxAmount;

    // Save financial data
    localStorage.setItem('financialData', JSON.stringify(financialData));

    // Update UI
    updateFinancialDisplay();
  }

  // Update financial display
  function updateFinancialDisplay() {
    // Update amount displays
    document.getElementById('grossRevenue').textContent = formatCurrency(financialData.grossRevenue);
    document.getElementById('totalExpenses').textContent = formatCurrency(financialData.totalExpenses);
    document.getElementById('taxAmount').textContent = formatCurrency(financialData.taxAmount);
    document.getElementById('netProfit').textContent = formatCurrency(financialData.netProfit);

    // Update expense chart
    updateExpenseChart();
  }

  // Update expense breakdown chart
  function updateExpenseChart() {
    const chartContainer = document.getElementById('expenseChart');
    if (!chartContainer) return;

    const total = Object.values(financialData.expenseBreakdown).reduce((sum, val) => sum + val, 0);
    
    const chartHTML = Object.entries(financialData.expenseBreakdown)
      .map(([category, amount]) => {
        const percentage = total ? ((amount / total) * 100).toFixed(1) : 0;
        return `
          <div class="expense-category">
            <div class="expense-label">
              <span class="category-name">${capitalizeFirst(category)}</span>
              <span class="category-amount">${formatCurrency(amount)}</span>
            </div>
            <div class="progress-bar">
              <div class="progress" style="width: ${percentage}%"></div>
            </div>
            <span class="percentage">${percentage}%</span>
          </div>
        `;
      })
      .join('');

    chartContainer.innerHTML = chartHTML;
  }

  // Helper function to format currency
  function formatCurrency(amount) {
    return '₺' + amount.toLocaleString('tr-TR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  // Helper function to capitalize first letter
  function capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  // Generate financial report
  window.generateFinancialReport = function() {
    const report = {
      generatedAt: new Date().toISOString(),
      financialSummary: { ...financialData },
      fleetStatus: JSON.parse(localStorage.getItem('fleet')) || [],
      activeShipments: (JSON.parse(localStorage.getItem('shipments')) || [])
        .filter(s => s.status === 'In Transit'),
      deliveredShipments: (JSON.parse(localStorage.getItem('shipments')) || [])
        .filter(s => s.status === 'Delivered'),
      inventory: JSON.parse(localStorage.getItem('inventory')) || {}
    };

    // Generate report HTML
    const reportContainer = document.getElementById('reportContent');
    if (reportContainer) {
      reportContainer.innerHTML = `
        <div class="report-section">
          <h3>Financial Summary</h3>
          <div class="report-grid">
            <div class="report-item">
              <span>Gross Revenue:</span>
              <strong>${formatCurrency(report.financialSummary.grossRevenue)}</strong>
            </div>
            <div class="report-item">
              <span>Total Expenses:</span>
              <strong>${formatCurrency(report.financialSummary.totalExpenses)}</strong>
            </div>
            <div class="report-item">
              <span>Tax Amount:</span>
              <strong>${formatCurrency(report.financialSummary.taxAmount)}</strong>
            </div>
            <div class="report-item">
              <span>Net Profit:</span>
              <strong>${formatCurrency(report.financialSummary.netProfit)}</strong>
            </div>
          </div>
        </div>

        <div class="report-section">
          <h3>Fleet Status</h3>
          <table class="report-table">
            <thead>
              <tr>
                <th>Vehicle</th>
                <th>Type</th>
                <th>Status</th>
                <th>Last Trip Expense</th>
              </tr>
            </thead>
            <tbody>
              ${report.fleetStatus.map(vehicle => `
                <tr>
                  <td>${vehicle.name}</td>
                  <td>${vehicle.type}</td>
                  <td>${vehicle.status || 'Available'}</td>
                  <td>${vehicle.lastTripExpense ? formatCurrency(vehicle.lastTripExpense) : '-'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <div class="report-section">
          <h3>Shipments Summary</h3>
          <div class="report-grid">
            <div class="report-item">
              <span>Active Shipments:</span>
              <strong>${report.activeShipments.length}</strong>
            </div>
            <div class="report-item">
              <span>Delivered Shipments:</span>
              <strong>${report.deliveredShipments.length}</strong>
            </div>
          </div>
        </div>

        <div class="report-section">
          <h3>Inventory Levels</h3>
          <table class="report-table">
            <thead>
              <tr>
                <th>Product Type</th>
                <th>Current Stock (kg)</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${Object.entries(report.inventory).map(([type, data]) => `
                <tr>
                  <td>${type}</td>
                  <td>${data.amount}</td>
                  <td>${data.amount < data.minStock ? 'Low' : 'OK'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <div class="report-footer">
          <p>Report generated on ${new Date().toLocaleString()}</p>
        </div>
      `;
    }
  };

  // Export report as PDF
  window.exportReportAsPDF = function() {
    // Bu fonksiyon daha sonra PDF export işlemi için implement edilecek
    alert('PDF export feature coming soon!');
  };

  // Initialize financials on load
  updateFinancials();

  // Make updateFinancials available globally
  window.updateFinancials = updateFinancials;
});
