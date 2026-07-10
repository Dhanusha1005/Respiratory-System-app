let beforeDone = false;
let afterDone = false;

let beforeIntensity = 0;
let afterIntensity = 0;

let beforePrediction = "";
let afterPrediction = "";

let chartInstance = null;

// UI Sync
document.getElementById('beforeIntensity').addEventListener('input', function (e) {
    document.getElementById('beforeVal').innerText = e.target.value;
});
document.getElementById('frequency').addEventListener('input', function (e) {
    document.getElementById('freqVal').innerText = e.target.value;
});
document.getElementById('afterIntensity').addEventListener('input', function (e) {
    document.getElementById('afterVal').innerText = e.target.value;
});

function classifyIntensity(v) {
    if (v <= 40) return "Mild";
    if (v <= 70) return "Moderate";
    return "Severe";
}

function calculateRisk(intensity, freq, wheeze) {
    let score = 0;
    if (intensity > 70) score += 3;
    else if (intensity > 40) score += 2;
    else score += 1;

    if (freq > 15) score += 3;
    else if (freq > 5) score += 2;
    else score += 1;

    if (wheeze === 'High') score += 3;
    else if (wheeze === 'Medium') score += 2;
    else score += 1;

    if (score >= 7) return "High Risk";
    if (score >= 5) return "Moderate Risk";
    return "Low Risk";
}

async function sendAudio(file) {
    let formData = new FormData();
    formData.append("audio", file);
    try {
        let response = await fetch("http://127.0.0.1:5000/predict", {
            method: "POST",
            body: formData
        });
        let data = await response.json();
        return data;
    } catch (e) {
        console.error(e);
        alert("Failed to connect to the backend model. Please check if the backend server is running.");
        return { prediction: "Backend Offline", confidence: 0 };
    }
}

async function runBefore() {
    let fileInput = document.getElementById("beforeAudio");
    let file = fileInput.files[0];

    if (!file) {
        alert("Please upload cough sound prior to analysis.");
        return;
    }

    // Indicate loading
    let btn = document.querySelector('.before-btn');
    let originalText = btn.innerText;
    btn.innerText = "Analyzing...";
    btn.disabled = true;

    let result = await sendAudio(file);
    beforePrediction = result.prediction;

    beforeIntensity = parseInt(document.getElementById("beforeIntensity").value);
    let freq = parseInt(document.getElementById("frequency").value);
    let wheeze = document.getElementById("wheeze").value;

    let severityClass = classifyIntensity(beforeIntensity);
    let riskLevel = calculateRisk(beforeIntensity, freq, wheeze);

    document.getElementById('resBeforeSeverity').innerText = beforePrediction;
    document.getElementById('resBeforeIntensityClass').innerText = severityClass;
    document.getElementById('resBeforeRisk').innerText = riskLevel;

    document.getElementById('beforeResult').classList.remove('hidden');

    beforeDone = true;

    // Restore button
    btn.innerText = "Re-run Before Analysis";
    btn.disabled = false;

    checkTrend();
}

async function runAfter() {
    let fileInput = document.getElementById("afterAudio");
    let file = fileInput.files[0];

    if (!file) {
        alert("Please upload cough sound prior to analysis.");
        return;
    }

    let btn = document.querySelector('.after-btn');
    let originalText = btn.innerText;
    btn.innerText = "Analyzing...";
    btn.disabled = true;

    let result = await sendAudio(file);
    afterPrediction = result.prediction;

    afterIntensity = parseInt(document.getElementById("afterIntensity").value);
    let severityClass = classifyIntensity(afterIntensity);

    document.getElementById('resAfterSeverity').innerText = afterPrediction;
    document.getElementById('resAfterIntensityClass').innerText = severityClass;

    document.getElementById('afterResult').classList.remove('hidden');

    afterDone = true;

    btn.innerText = "Re-run After Analysis";
    btn.disabled = false;

    checkTrend();
}

function checkTrend() {
    if (beforeDone && afterDone) {
        document.getElementById("trendSection").classList.remove('hidden');

        // Prevent division by zero
        let improvement = 0;
        if (beforeIntensity > 0) {
            improvement = ((beforeIntensity - afterIntensity) / beforeIntensity) * 100;
        } else if (beforeIntensity === 0 && afterIntensity === 0) {
            improvement = 0;
        } else if (beforeIntensity === 0 && afterIntensity > 0) {
            improvement = -100; // Got worse from zero
        }

        let responseText = "";
        let badgeClass = "";

        if (improvement > 40) {
            responseText = "Good Response";
            badgeClass = "good";
        } else if (improvement >= 20) {
            responseText = "Moderate Response";
            badgeClass = "moderate";
        } else {
            responseText = "Poor Response";
            badgeClass = "poor";
        }

        document.getElementById("trendImprovement").innerText = improvement.toFixed(1) + "%";

        let responseEl = document.getElementById("trendResponse");
        responseEl.innerText = responseText;
        responseEl.className = "badge " + badgeClass;

        drawChart();
    }
}

function drawChart() {
    let ctx = document.getElementById("trendChart").getContext('2d');

    if (chartInstance) {
        chartInstance.destroy();
    }

    // Chart.js global defaults
    Chart.defaults.font.family = "'Outfit', sans-serif";
    Chart.defaults.color = "#486581";

    chartInstance = new Chart(ctx, {
        type: "bar",
        data: {
            labels: ["Before Medication", "After Medication"],
            datasets: [{
                label: "Lung Intensity",
                data: [beforeIntensity, afterIntensity],
                backgroundColor: ["#3498db", "#1abc9c"],
                borderRadius: 8,
                barThickness: 60
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100,
                    grid: { color: "#e2e8f0" }
                },
                x: {
                    grid: { display: false }
                }
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(16, 42, 67, 0.9)',
                    padding: 12,
                    titleFont: { size: 14 },
                    bodyFont: { size: 14 },
                    displayColors: false
                }
            }
        }
    });
}