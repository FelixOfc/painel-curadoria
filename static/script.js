// script.js
async function fetchExamples() {
  const res = await fetch("/api/examples");
  return await res.json();
}

async function fetchStats() {
  const res = await fetch("/api/stats");
  return await res.json();
}

function makeExampleElement(ex) {
  const div = document.createElement("div");
  div.className = "example";
  div.innerHTML = `
    <p><strong>P:</strong> ${escapeHtml(ex.question)}</p>
    <p><strong>R:</strong> ${escapeHtml(ex.answer)}</p>
    <div class="btns">
      <button class="small-btn correct" onclick="label(${ex.id},1)">Certa</button>
      <button class="small-btn partial" onclick="label(${ex.id},2)">Parcial</button>
      <button class="small-btn wrong" onclick="label(${ex.id},3)">Errada</button>
    </div>
  `;
  return div;
}

async function renderExamples(){
  const list = document.getElementById("examples-list");
  list.innerHTML = "Carregando...";
  const items = await fetchExamples();
  if(items.length === 0){
    list.innerHTML = "<p>Sem exemplos ainda.</p>";
    return;
  }
  list.innerHTML = "";
  items.forEach(it => list.appendChild(makeExampleElement(it)));
}

async function addExample(){
  const q = document.getElementById("input-question").value.trim();
  const a = document.getElementById("input-answer").value.trim();
  if(!q || !a){ alert("Preencha pergunta e resposta."); return; }
  await fetch("/api/examples", {
    method: "POST",
    headers: {"Content-Type":"application/json"},
    body: JSON.stringify({question: q, answer: a})
  });
  document.getElementById("input-question").value = "";
  document.getElementById("input-answer").value = "";
  await renderExamples();
  await renderStats();
}

async function label(id, labelValue){
  await fetch(`/api/examples/${id}`, {
    method: "PATCH",
    headers: {"Content-Type":"application/json"},
    body: JSON.stringify({label: labelValue, note: ""})
  });
  await renderExamples();
  await renderStats();
}

/* Chart */
let chart = null;
async function renderStats(){
  const s = await fetchStats();
  const data = [s.correct, s.partial, s.wrong, s.unlabeled];
  const labels = ["Certa","Parcial","Errada","Sem marcar"];
  const ctx = document.getElementById("pieChart").getContext("2d");
  if(chart) chart.destroy();
  chart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{
        data: data,
        backgroundColor: ['#116530','#805900','#7a1212','#2e3440']
      }]
    },
    options: {
      plugins: {
        legend: { display: false }
      }
    }
  });
  document.getElementById("legend").innerHTML = `Total: ${s.total}`;
}

function escapeHtml(unsafe) {
  return unsafe
       .replaceAll("&", "&amp;")
       .replaceAll("<", "&lt;")
       .replaceAll(">", "&gt;");
}

document.getElementById("btn-add").addEventListener("click", addExample);

// Inicializa
renderExamples();
renderStats();
