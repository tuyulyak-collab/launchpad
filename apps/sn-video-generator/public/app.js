(function () {
  "use strict";

  const form = document.getElementById("video-form");
  const submitBtn = document.getElementById("submit");
  const resultBox = document.getElementById("result");
  const resultMessage = document.getElementById("result-message");
  const resultCommands = document.getElementById("result-commands");
  const errorBox = document.getElementById("error");
  const errorMessage = document.getElementById("error-message");

  function hide(el) {
    el.setAttribute("hidden", "");
  }
  function show(el) {
    el.removeAttribute("hidden");
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    hide(resultBox);
    hide(errorBox);
    submitBtn.disabled = true;
    submitBtn.textContent = "Creating…";

    const data = new FormData(form);
    const payload = {
      projectName: data.get("projectName"),
      aspect: data.get("aspect"),
      title: data.get("title"),
      subtitle: data.get("subtitle"),
      feature1: data.get("feature1"),
      feature2: data.get("feature2"),
      feature3: data.get("feature3"),
      cta: data.get("cta"),
      duration: Number(data.get("duration")),
    };

    try {
      const response = await fetch("/api/create-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await response.json();

      if (!response.ok || !body.ok) {
        errorMessage.textContent = body.error || "Request failed";
        show(errorBox);
        return;
      }

      const p = body.project;
      const c = body.commands;
      resultMessage.textContent =
        `Created ${p.displayName} at ${p.videoDir} (${p.width}×${p.height} @ ${p.fps}fps).`;
      resultCommands.textContent =
        `# 1. Install dependencies (monorepo root)\n${c.install}\n\n` +
        `# 2. Preview in Remotion Studio\n${c.preview}\n\n` +
        `# 3. Or preview with the Next.js player\n${c.devServer}\n\n` +
        `# 4. Render to MP4\n${c.render}\n`;
      show(resultBox);
    } catch (err) {
      errorMessage.textContent = String((err && err.message) || err);
      show(errorBox);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Create Video";
    }
  });
})();
