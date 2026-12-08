const schema = [
  ["Age", "Age", 18, 64, 1],
  ["Occupation", "Occupation", ["Artist","Athlete","Chef","Doctor","Engineer","Freelancer","Lawyer","Musician","Nurse","Other","Scientist","Student","Teacher"]],
  ["Stress Level (1-10)", "Stress level (1–10)", 1, 10, 1],
  ["Sleep Hours", "Sleep (hours)", 2.5, 11.3, "any"],
  ["Caffeine Intake (mg/day)", "Caffeine (mg/day)", 0, 599, 1],
  ["Alcohol Consumption (drinks/week)", "Alcohol (drinks/week)", 0, 19, 1],
  ["Diet Quality (1-10)", "Diet quality (1–10)", 1, 10, 1],
  ["Physical Activity (hrs/week)", "Activity (hours/week)", 0, 10.1, "any"],
  ["Family History of Anxiety", "Family history of anxiety", ["No","Yes"]],
  ["Recent Major Life Event", "Recent major life event", ["No","Yes"]]
];
const form = document.getElementById("form");
const fields = document.getElementById("fields");
const button = document.getElementById("predict");
const result = document.getElementById("result");
const label = document.getElementById("result-label");
const detail = document.getElementById("result-detail");
const icon = document.getElementById("result-icon");
const portrait = document.getElementById("result-portrait");
const portraitFiles = {
  lower: "portraits/low.webp",
  moderate: "portraits/moderate.webp",
  higher: "portraits/high.webp"
};
let portraitVersion = 0;
for (const [index, field] of schema.entries()) {
  const [name, caption, options, max, step] = field;
  const wrapper = document.createElement("div");
  wrapper.className = "field";
  const title = document.createElement("label");
  title.textContent = caption;
  title.htmlFor = "field-" + index;
  let control;
  if (Array.isArray(options)) {
    control = document.createElement("select");
    const empty = new Option("Select", "", true, true);
    empty.disabled = true;
    control.add(empty);
    options.forEach(value => control.add(new Option(value, value)));
  } else {
    control = document.createElement("input");
    control.type = "number";
    control.min = options;
    control.max = max;
    control.step = step;
    control.placeholder = options + " – " + max;
    control.inputMode = step === 1 ? "numeric" : "decimal";
  }
  control.id = title.htmlFor;
  control.name = name;
  control.required = true;
  wrapper.append(title, control);
  fields.append(wrapper);
}
let currentRequest = null;
function show(state, message, extra = "") {
  result.className = "result" + (state ? " " + state : "");
  label.textContent = message;
  detail.textContent = extra;
  icon.textContent = {lower:"↓", moderate:"–", higher:"↑", error:"!", loading:"…"}[state] || "—";
  const version = ++portraitVersion;
  portrait.hidden = true;
  icon.hidden = false;
  portrait.removeAttribute("src");
  if (portraitFiles[state]) {
    const image = new Image();
    image.onload = () => {
      if (version !== portraitVersion) return;
      portrait.src = portraitFiles[state];
      portrait.hidden = false;
      icon.hidden = true;
      result.classList.add("with-portrait");
    };
    image.src = portraitFiles[state];
  }
}
function clearResult() {
  if (currentRequest) currentRequest.abort();
  currentRequest = null;
  button.disabled = false;
  button.innerHTML = 'Predict <span aria-hidden="true">→</span>';
  show("", "No prediction yet");
}
form.addEventListener("reset", clearResult);
form.addEventListener("input", clearResult);
form.addEventListener("submit", async event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  if (currentRequest) currentRequest.abort();
  const request = new AbortController();
  currentRequest = request;
  const payload = {};
  for (const [name, , options] of schema) {
    const value = form.elements.namedItem(name).value;
    payload[name] = Array.isArray(options) ? value : Number(value);
  }
  button.disabled = true;
  button.textContent = "Predicting…";
  show("loading", "Predicting…");
  const timeout = setTimeout(() => request.abort(), 120000);
  try {
    const api = window.API_BASE_URL;
    if (!api) throw new Error("API URL is not configured.");
    if (new URL(api).hostname.endsWith(".onrender.com")) {
      show("loading", "Connecting to model…");
      // Wake the public health endpoint even if Render's startup page lacks CORS headers.
      // No form data is sent during this check.
      try {
        await fetch(api + "/health", {
          mode: "no-cors", signal: request.signal, cache: "no-store"
        });
      } catch (error) {
        if (request.signal.aborted) throw error;
        throw new Error("Cannot reach the model API. Check API_BASE_URL and Render status.");
      }
      let healthy = false;
      for (let attempt = 0; attempt < 6; attempt++) {
        if (request.signal.aborted) throw new DOMException("Request aborted", "AbortError");
        let health;
        try {
          health = await fetch(api + "/health", {
            signal: request.signal, cache: "no-store"
          });
        } catch (error) {
          if (request.signal.aborted) throw error;
          if (attempt === 5) throw new Error("API connection blocked. Check Render CORS and API_BASE_URL.");
        }
        if (health) {
          if (health.ok) {
            const status = await health.json().catch(() => null);
            if (status?.status !== "ok") throw new Error("Unexpected health response. Check API_BASE_URL.");
            healthy = true;
            break;
          }
          if (![502, 503, 504].includes(health.status)) {
            throw new Error("Model health check failed (HTTP " + health.status + ").");
          }
        }
        if (attempt < 5) await new Promise(resolve => setTimeout(resolve, 3000));
      }
      if (!healthy) throw new Error("Model service is unavailable. Check Render deployment logs.");
      show("loading", "Predicting…");
    }
    const response = await fetch(api + "/predict", {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify(payload),
      signal: request.signal,
      cache: "no-store"
    });
    const data = await response.json().catch(() => null);
    if (!data) throw new Error("API returned an unexpected response (HTTP " + response.status + ").");
    if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Invalid input.");
    const classes = ["Low anxiety score", "Moderate anxiety score", "High anxiety score"];
    const states = ["lower", "moderate", "higher"];
    if (data.model_version !== "multiclass-v1") throw new Error("Backend is still using an older model. Deploy the latest Render commit.");
    if (![0, 1, 2].includes(data.prediction) || data.classification !== classes[data.prediction]) throw new Error("Invalid API response.");
    if (currentRequest === request) show(states[data.prediction], data.classification);
  } catch (error) {
    if (currentRequest === request) show("error", "Prediction unavailable", error.name === "AbortError" ? "Model connection timed out. Check the API and try again." : error instanceof TypeError ? "API connection blocked. Check Render CORS and API_BASE_URL." : error.message);
  } finally {
    clearTimeout(timeout);
    if (currentRequest === request) {
      currentRequest = null;
      button.disabled = false;
      button.innerHTML = 'Predict <span aria-hidden="true">→</span>';
    }
  }
});
