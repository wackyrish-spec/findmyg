// Quote check (C5). The comparison runs in the browser; the figures are saved for review only when the database is on.
const $ = (id) => document.getElementById(id);
const form = $("qcForm");
const SB_URL = import.meta.env.PUBLIC_SUPABASE_URL, SB_KEY = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fmt = (n) => Number(n).toLocaleString("en-US");
if (form) {
  let data = null;
  const load = () => data || (data = fetch("/quote-data.json").then((r) => r.json()).catch(() => ({ jobs: [], points: [] })));
  load();
  // Prefill from a known-issues link: ?make=&model=&job=other&note=
  const q = new URLSearchParams(location.search);
  // "What did you pay?" block (10 Dec): the page's own car is the prefill unless the saved car is the same make.
  const paid = form.dataset.mode === "paid";
  const pageCar = paid && form.dataset.make ? { make: form.dataset.make, model: form.dataset.model || "" } : null;
  const savedCar = (() => { try { return JSON.parse(localStorage.getItem("gg:car") || "null"); } catch { return null; } })();
  const paramCar = q.get("make") ? { make: q.get("make").slice(0, 40), model: (q.get("model") || "").slice(0, 60) }
    : pageCar && !(savedCar && savedCar.make === pageCar.make && (!pageCar.model || savedCar.model === pageCar.model)) ? pageCar : null;
  if (paramCar) $("qcIn").value = [paramCar.make, paramCar.model].filter(Boolean).join(" ");
  else try { const c = JSON.parse(localStorage.getItem("gg:car") || "null"); if (c) $("qcIn").value = [c.make, c.model, c.code].filter(Boolean).join(" "); } catch {}
  if (q.get("job")) $("qcJob").value = q.get("job");
  if (q.get("note")) $("qcNote").value = q.get("note").slice(0, 80);
  const showNote = () => { $("qcNoteWrap").hidden = $("qcJob").value !== "other"; };
  $("qcJob").addEventListener("change", showNote); showNote();
  const kind = () => (form.querySelector("input[name=qcKind]:checked") || { value: "quote" }).value;
  if (paid) {
    const box = form.closest(".paid");
    const open = () => { box.classList.add("open"); };
    box.querySelector(".paidopen")?.addEventListener("click", () => { open(); $("qcAed").focus({ preventScroll: true }); });
    document.querySelectorAll('a[href$="#paid"]').forEach((a) => a.addEventListener("click", open));
    if (location.hash === "#paid") open();
    form.querySelectorAll("input[name=qcKind]").forEach((r) => r.addEventListener("change", () => {
      form.querySelectorAll(".seg label").forEach((l) => l.classList.toggle("on", l.querySelector("input").checked));
      $("qcAedLab").textContent = kind() === "paid" ? "Price paid (AED, incl. VAT)" : "Price quoted (AED, incl. VAT)";
    }));
  }
  const m = new Date(); $("qcMonth").value = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, "0")}`;
  const carFromInput = () => {
    try { const c = JSON.parse(localStorage.getItem("gg:car") || "null"); if (c && $("qcIn").value.includes(c.make)) return c; } catch {}
    if (paramCar && $("qcIn").value.includes(paramCar.make)) return paramCar;
    return null;
  };
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const err = (t) => { $("qcErr").textContent = t; $("qcErr").hidden = !t; };
    const car = carFromInput(), job = $("qcJob").value, aed = Number($("qcAed").value.replace(/[,\s]/g, "")), side = $("qcSide").value, month = $("qcMonth").value || null;
    if (!car) return err("Pick your car from the list.");
    if (!job) return err("Choose the job.");
    const note = job === "other" ? $("qcNote").value.trim().slice(0, 80) : "";
    if (job === "other" && note.length < 3) return err("Say what the job is, in a few words.");
    if (!(aed > 0 && aed < 1e6)) return err(paid && kind() === "paid" ? "Enter the price you paid in AED, numbers only." : "Enter the quoted price in AED, numbers only.");
    err("");
    const d = await load(), name = (d.jobs.find((j) => j.k === job) || { n: "this job" }).n.toLowerCase();
    const mk = d.points.filter((p) => p.j === job && p.mk === car.make);
    const md = car.model ? mk.filter((p) => p.md && p.md.toLowerCase().includes(car.model.toLowerCase())) : [];
    const use = md.filter((p) => !p.d).length >= 3 ? md : mk, scope = use === md ? `${car.model}` : car.make;
    const ind = use.filter((p) => !p.d).map((p) => p.v).sort((a, b) => a - b), dl = use.filter((p) => p.d).map((p) => p.v);
    const out = $("qcOut");
    let html;
    if (job === "other" || ind.length < 3) {
      html = job === "other" ? `<h2>Thanks, that helps</h2><p>We don't compare prices for this job yet. Your figure goes into the price data for ${esc(note || "this job")} on the ${esc([car.make, car.model].filter(Boolean).join(" "))}, after a check.</p>` : `<h2>Not enough prices yet</h2><p>We have ${ind.length || "no"} independent ${ind.length === 1 ? "price" : "prices"} for ${esc(name)} on a ${esc(scope)} so far, and we only compare with 3 or more. Your figure helps the next owner.</p>`;
    } else {
      const below = ind.filter((v) => v < aed).length;
      html = `<h2>Your ${paid && kind() === "paid" ? "price" : "quote"}: AED ${fmt(aed)}</h2><p>It's above <b>${below} of ${ind.length}</b> independent prices we have for ${esc(name)} on a ${esc(scope)}. Independents range from AED ${fmt(ind[0])} to ${fmt(ind[ind.length - 1])}.</p>`
        + (dl.length ? `<p class="muted">Main dealer list price: from AED ${fmt(Math.min(...dl))}.</p>` : "")
        + `<p class="muted" style="font-size:13px">Prices come from owner reports and garages' published price lists. What's included varies, so ask what the quote covers.</p>`;
    }
    if (paid) html = `<h3>Thanks, that's in</h3><p>We review every price before it shows, usually within 2 days.</p>` + html.replace(/<h2>/g, "<p><b>").replace(/<\/h2>/g, "</b></p>");
    const page = (() => { try { return JSON.parse(document.getElementById("picker-data").textContent).pages[car.make]; } catch { return null; } })();
    if (page) html += `<p><a class="btn primary" href="${esc((car.model && page.models[car.model]) || page.url)}">See ${esc(car.model || car.make)} specialists</a></p>`;
    out.innerHTML = html; out.hidden = false;
    if (paid) form.hidden = true;
    out.scrollIntoView({ behavior: "smooth", block: "start" });
    if (SB_URL && SB_KEY) {
      // kind = paid or quote. Until migration 018 adds the kind column the insert is refused, so it is resent with
      // "paid" kept in job_note instead (Omar 10 Dec: ship on the fallback, switch when 018 runs). Quotes keep today's row.
      const k = paid ? kind() : "quote";
      const base = { make: car.make, model: car.model || null, job, aed: Math.round(aed), side, month };
      const post = (body) => fetch(`${SB_URL}/rest/v1/quote_checks`, { method: "POST", keepalive: true, headers: { apikey: SB_KEY, "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify(body) });
      const legacy = { ...base, job_note: k === "paid" ? (note ? `paid: ${note}` : "paid").slice(0, 80) : note || null };
      post({ ...base, job_note: note || null, kind: k }).then((res) => { if (!res.ok) return post(legacy); }).catch(() => {});
    }
  });
}
