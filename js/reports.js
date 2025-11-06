function exportShipmentsCSV() {
    const shipments = JSON.parse(localStorage.getItem("shipments")) || [];
    if (!shipments.length) { alert("No shipments"); return; }
    const keys = ["id","customer","product","category","weight","container","destination","mode","status","cost"];
    const csv = [keys.join(",")].concat(
      shipments.map(s => keys.map(k => `"${(s[k]||"").toString().replace(/"/g,'""')}"`).join(","))
    ).join("\n");
    const blob = new Blob([csv], {type:'text/csv'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "shipments_report.csv";
    a.click();
    URL.revokeObjectURL(url);
  }
  if (typeof window !== "undefined") window.exportShipmentsCSV = exportShipmentsCSV;

document.addEventListener('DOMContentLoaded', () => {
  // Initialize
  const generateReportBtn = document.getElementById('generateReportBtn');
  const exportReportBtn = document.getElementById('exportReportBtn');
  
  if (generateReportBtn) {
    generateReportBtn.addEventListener('click', generateComprehensiveReport);
  }
  
  if (exportReportBtn) {
    exportReportBtn.addEventListener('click', exportToPDF);
  }

  function generateComprehensiveReport() {
    const reportContainer = document.getElementById('reportContent');
    if (!reportContainer) return;

    // Gather all data
    const shipments = JSON.parse(localStorage.getItem('shipments')) || [];
    const containers = JSON.parse(localStorage.getItem('containers')) || [];
    const fleet = JSON.parse(localStorage.getItem('fleet')) || [];
    const inventory = JSON.parse(localStorage.getItem('inventory')) || {};
    
    // Calculate financials
    const totalRevenue = shipments.reduce((sum, s) => sum + (parseFloat(s.cost) || 0), 0);
    const totalExpenses = fleet.reduce((sum, v) => sum + (parseFloat(v.lastTripExpense) || 0), 0);
    const taxAmount = totalRevenue * 0.20;
    const netProfit = totalRevenue - totalExpenses - taxAmount;

    // Generate report sections
    const reportHTML = `
      <div class="report-container">
        <div class="report-header" style="text-align: center; padding: 2rem 0; border-bottom: 2px solid #e2e8f0;">
          <h2 style="margin: 0 0 0.5rem 0; color: #0f172a;">📊 Comprehensive Business Report</h2>
          <p style="color: #64748b; margin: 0;">Generated on: ${new Date().toLocaleString('tr-TR')}</p>
        </div>

        ${generateFinancialSection({ totalRevenue, totalExpenses, taxAmount, netProfit })}
        ${generateShipmentsSection(shipments)}
        ${generateFleetSection(fleet)}
        ${generateInventorySection(inventory)}
        ${generateContainersSection(containers)}
        
        <div class="report-footer" style="margin-top: 2rem; padding-top: 1rem; border-top: 2px solid #e2e8f0;">
          <p style="text-align: center; color: #64748b;">TransMugla Logistics - Confidential Report</p>
        </div>
      </div>
    `;
    
    reportContainer.innerHTML = reportHTML;
  }

  function generateFinancialSection(financials) {
    const { totalRevenue = 0, totalExpenses = 0, taxAmount = 0, netProfit = 0 } = financials;
    
    return `
      <section class="report-section">
        <h3>💰 Financial Overview</h3>
        <div class="report-grid">
          <div class="report-item" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 1.5rem; border-radius: 0.5rem;">
            <span style="opacity: 0.9;">Gross Revenue</span>
            <strong style="font-size: 1.5rem;">${formatCurrency(totalRevenue)}</strong>
          </div>
          <div class="report-item" style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: white; padding: 1.5rem; border-radius: 0.5rem;">
            <span style="opacity: 0.9;">Total Expenses</span>
            <strong style="font-size: 1.5rem;">${formatCurrency(totalExpenses)}</strong>
          </div>
          <div class="report-item" style="background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%); color: white; padding: 1.5rem; border-radius: 0.5rem;">
            <span style="opacity: 0.9;">Tax Amount (20%)</span>
            <strong style="font-size: 1.5rem;">${formatCurrency(taxAmount)}</strong>
          </div>
          <div class="report-item" style="background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%); color: white; padding: 1.5rem; border-radius: 0.5rem;">
            <span style="opacity: 0.9;">Net Profit</span>
            <strong style="font-size: 1.5rem;">${formatCurrency(netProfit)}</strong>
          </div>
        </div>
        <div style="margin-top: 1.5rem; padding: 1rem; background: #f8fafc; border-radius: 0.5rem;">
          <p style="margin: 0; color: #475569;"><strong>Profit Margin:</strong> ${((netProfit / totalRevenue) * 100).toFixed(2)}%</p>
        </div>
      </section>
    `;
  }

  function generateShipmentsSection(shipments) {
    const inTransit = shipments.filter(s => s.status === 'In Transit').length;
    const delivered = shipments.filter(s => s.status === 'Delivered').length;
    const pending = shipments.filter(s => s.status === 'Pending' || s.status === 'Ready for Transport').length;
    
    const totalWeight = shipments.reduce((sum, s) => sum + (parseFloat(s.productWeight) || 0), 0);
    
    return `
      <section class="report-section">
        <h3>📦 Shipments Analysis</h3>
        <div class="report-grid">
          <div class="report-item">
            <span>Total Shipments</span>
            <strong>${shipments.length}</strong>
          </div>
          <div class="report-item">
            <span>In Transit</span>
            <strong style="color: #2563eb;">${inTransit}</strong>
          </div>
          <div class="report-item">
            <span>Delivered</span>
            <strong style="color: #16a34a;">${delivered}</strong>
          </div>
          <div class="report-item">
            <span>Pending</span>
            <strong style="color: #ea580c;">${pending}</strong>
          </div>
        </div>
        <div style="margin-top: 1rem;">
          <p><strong>Total Weight Shipped:</strong> ${totalWeight.toLocaleString()} kg</p>
        </div>
      </section>
    `;
  }

  function generateFleetSection(fleet) {
    const ships = fleet.filter(v => v.type === 'Ship');
    const trucks = fleet.filter(v => v.type === 'Truck');
    const availableShips = ships.filter(v => v.status === 'Available').length;
    const availableTrucks = trucks.filter(v => v.status === 'Available').length;
    
    return `
      <section class="report-section">
        <h3>🚢 Fleet Status</h3>
        <div class="report-grid" style="margin-bottom: 1.5rem;">
          <div class="report-item">
            <span>Total Ships</span>
            <strong>${ships.length}</strong>
          </div>
          <div class="report-item">
            <span>Available Ships</span>
            <strong style="color: #16a34a;">${availableShips}</strong>
          </div>
          <div class="report-item">
            <span>Total Trucks</span>
            <strong>${trucks.length}</strong>
          </div>
          <div class="report-item">
            <span>Available Trucks</span>
            <strong style="color: #16a34a;">${availableTrucks}</strong>
          </div>
        </div>
        
        <div class="report-tables">
          <div class="report-subsection">
            <h4>Ships Overview</h4>
            <table class="report-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Capacity</th>
                  <th>Status</th>
                  <th>Last Trip Cost</th>
                </tr>
              </thead>
              <tbody>
                ${ships.length > 0 ? ships.map(ship => `
                  <tr>
                    <td>${ship.name}</td>
                    <td>${ship.capacityKg.toLocaleString()} kg</td>
                    <td><span class="status status-${(ship.status || 'Available').toLowerCase().replace(/\s+/g, '')}">${ship.status || 'Available'}</span></td>
                    <td>${ship.lastTripExpense ? formatCurrency(ship.lastTripExpense) : '₺0.00'}</td>
                  </tr>
                `).join('') : '<tr><td colspan="4" style="text-align: center;">No ships in fleet</td></tr>'}
              </tbody>
            </table>
          </div>
          
          <div class="report-subsection" style="margin-top: 1.5rem;">
            <h4>Trucks Overview</h4>
            <table class="report-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Capacity</th>
                  <th>Status</th>
                  <th>Last Trip Cost</th>
                </tr>
              </thead>
              <tbody>
                ${trucks.length > 0 ? trucks.map(truck => `
                  <tr>
                    <td>${truck.name}</td>
                    <td>${truck.capacityKg.toLocaleString()} kg</td>
                    <td><span class="status status-${(truck.status || 'Available').toLowerCase().replace(/\s+/g, '')}">${truck.status || 'Available'}</span></td>
                    <td>${truck.lastTripExpense ? formatCurrency(truck.lastTripExpense) : '₺0.00'}</td>
                  </tr>
                `).join('') : '<tr><td colspan="4" style="text-align: center;">No trucks in fleet</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    `;
  }

  function generateInventorySection(inventory) {
    const inventoryArray = Object.entries(inventory);
    const totalStock = inventoryArray.reduce((sum, [, data]) => sum + data.amount, 0);
    const lowStockItems = inventoryArray.filter(([, data]) => data.amount < data.minStock).length;
    
    return `
      <section class="report-section">
        <h3>📊 Inventory Status</h3>
        <div class="report-grid" style="margin-bottom: 1.5rem;">
          <div class="report-item">
            <span>Total Stock</span>
            <strong>${totalStock.toLocaleString()} kg</strong>
          </div>
          <div class="report-item">
            <span>Product Categories</span>
            <strong>${inventoryArray.length}</strong>
          </div>
          <div class="report-item">
            <span>Low Stock Items</span>
            <strong style="color: ${lowStockItems > 0 ? '#dc2626' : '#16a34a'};">${lowStockItems}</strong>
          </div>
          <div class="report-item">
            <span>Stock Status</span>
            <strong style="color: ${lowStockItems > 0 ? '#dc2626' : '#16a34a'};">${lowStockItems > 0 ? '⚠️ Warning' : '✓ Healthy'}</strong>
          </div>
        </div>
        
        <table class="report-table">
          <thead>
            <tr>
              <th>Product Type</th>
              <th>Current Stock</th>
              <th>Minimum Stock</th>
              <th>Status</th>
              <th>Stock Level</th>
            </tr>
          </thead>
          <tbody>
            ${inventoryArray.length > 0 ? inventoryArray.map(([type, data]) => {
              const percentage = (data.amount / data.minStock * 100).toFixed(0);
              const isLow = data.amount < data.minStock;
              return `
              <tr>
                <td><strong>${type}</strong></td>
                <td>${data.amount.toLocaleString()} kg</td>
                <td>${data.minStock.toLocaleString()} kg</td>
                <td>
                  <span class="stock-status ${isLow ? 'low' : 'ok'}">
                    ${isLow ? 'LOW' : 'OK'}
                  </span>
                </td>
                <td>
                  <div style="display: flex; align-items: center; gap: 0.5rem;">
                    <div style="flex: 1; height: 8px; background: #e2e8f0; border-radius: 4px; overflow: hidden;">
                      <div style="height: 100%; background: ${isLow ? '#dc2626' : '#16a34a'}; width: ${Math.min(percentage, 100)}%;"></div>
                    </div>
                    <span style="min-width: 45px; text-align: right; font-size: 0.875rem;">${percentage}%</span>
                  </div>
                </td>
              </tr>
            `}).join('') : '<tr><td colspan="5" style="text-align: center;">No inventory data</td></tr>'}
          </tbody>
        </table>
      </section>
    `;
  }

  function generateContainersSection(containers) {
    const totalContainers = containers.length;
    const inUse = containers.filter(c => c.status === 'In Use').length;
    const available = containers.filter(c => c.status === 'Available').length;
    
    return `
      <section class="report-section">
        <h3>📦 Container Status</h3>
        <div class="report-grid">
          <div class="report-item">
            <span>Total Containers</span>
            <strong>${totalContainers}</strong>
          </div>
          <div class="report-item">
            <span>In Use</span>
            <strong style="color: #2563eb;">${inUse}</strong>
          </div>
          <div class="report-item">
            <span>Available</span>
            <strong style="color: #16a34a;">${available}</strong>
          </div>
          <div class="report-item">
            <span>Utilization Rate</span>
            <strong>${totalContainers > 0 ? ((inUse / totalContainers) * 100).toFixed(1) : 0}%</strong>
          </div>
        </div>
      </section>
    `;
  }

  function exportToPDF() {
    window.print();
  }

  // Helper function to format currency
  function formatCurrency(amount) {
    return '₺' + amount.toLocaleString('tr-TR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }
});
