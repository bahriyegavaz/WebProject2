async function runOptimization() {
  const shipments = await fetch("./data/shipment.json").then(r => r.json());
  const containers = await fetch("./data/containers.json").then(r => r.json());

  shipments.sort((a, b) => b.weight - a.weight);

  for (const s of shipments) {
    for (const c of containers) {
      if (c.used + s.weight <= c.capacity) {
        c.used += s.weight;
        c.shipments.push(s.id);
        break;
      }
    }
  }

  const tbody = document.querySelector("#optTable tbody");
  tbody.innerHTML = "";
  containers.forEach(c => {
    tbody.innerHTML += `
      <tr>
        <td>${c.id}</td>
        <td>${c.capacity}</td>
        <td>${c.used}</td>
        <td>${c.shipments.join(", ")}</td>
        <td>${c.used >= c.capacity ? "Full" : "Available"}</td>
      </tr>`;
  });
}

document.getElementById("optimizeBtn").addEventListener("click", runOptimization);
