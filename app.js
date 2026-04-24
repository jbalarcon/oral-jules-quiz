/* ==========================================================================
   app.js — oral-prep quiz
   ========================================================================== */

(function () {
  "use strict";

  const STORE_KEY = "jules-oral-prep-v1";

  // ---------- Storage ----------

  const defaultStore = () => ({
    quizBest: 0,
    quizDone: 0,
    quizHistory: [],           // [{date, score, total}]
    flashMastered: [],         // list of mastered indices
    flashSeen: 0,              // cards flipped
    jurySeen: [],              // list of jury indices seen
    rehearseHistory: [],       // [{date, seconds}]
  });

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return defaultStore();
      return { ...defaultStore(), ...JSON.parse(raw) };
    } catch (e) {
      return defaultStore();
    }
  }

  function saveStore(s) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(s));
    } catch (e) {}
  }

  let store = loadStore();

  // ---------- Utils ----------

  function el(q) { return document.querySelector(q); }
  function els(q) { return Array.from(document.querySelectorAll(q)); }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function shuffleOptions(q) {
    const orig = q.options.map((o, i) => ({ o, i }));
    const shuffled = shuffle(orig);
    const newAnswer = shuffled.findIndex(x => x.i === q.answer);
    return {
      prompt: q.prompt,
      category: q.category,
      explain: q.explain,
      source: q.source,
      options: shuffled.map(x => x.o),
      answer: newAnswer,
    };
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function show(viewId) {
    els(".view").forEach(v => v.classList.add("hidden"));
    el(`#view-${viewId}`).classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ---------- Home ----------

  function renderHome() {
    el("#pill-quiz-count").textContent = QUIZ_QUESTIONS.length;
    el("#pill-flash-count").textContent = FLASHCARDS.length;
    el("#pill-jury-count").textContent = JURY_QUESTIONS.length;

    const target = el("#home-progress");
    const hist = store.quizHistory.slice(-3).reverse();
    const rehHist = store.rehearseHistory.slice(-3).reverse();
    target.innerHTML = `
      <h3>Ma progression</h3>
      <div class="progress-row">
        <span class="progress-label">Meilleur score QCM</span>
        <span class="progress-value">${store.quizBest ? store.quizBest + " %" : "—"}</span>
      </div>
      <div class="progress-row">
        <span class="progress-label">Quiz complétés</span>
        <span class="progress-value">${store.quizDone}</span>
      </div>
      <div class="progress-row">
        <span class="progress-label">Flashcards maîtrisées</span>
        <span class="progress-value">${store.flashMastered.length} / ${FLASHCARDS.length}</span>
      </div>
      <div class="progress-row">
        <span class="progress-label">Questions jury vues</span>
        <span class="progress-value">${store.jurySeen.length} / ${JURY_QUESTIONS.length}</span>
      </div>
      ${rehHist.length ? `
        <div class="progress-row">
          <span class="progress-label">Dernier temps de récitation</span>
          <span class="progress-value">${formatTime(rehHist[0].seconds)}</span>
        </div>
      ` : ""}
    `;
  }

  // ---------- Quiz mode ----------

  let quizState = null;

  function startQuiz() {
    quizState = {
      queue: shuffle(QUIZ_QUESTIONS).map(shuffleOptions),
      index: 0,
      correct: 0,
      answered: false,
      missed: [],
    };
    show("quiz");
    renderQuizCard();
  }

  function renderQuizCard() {
    const { queue, index, correct } = quizState;
    const card = el("#quiz-card");

    if (index >= queue.length) return renderQuizResults();

    const q = queue[index];
    el("#quiz-counter").textContent = `Q ${index + 1} / ${queue.length}`;
    el("#quiz-score").textContent = `Score : ${correct}`;

    card.innerHTML = `
      <span class="q-category">${q.category}</span>
      <div class="q-prompt">${q.prompt}</div>
      <div class="q-options" id="q-options"></div>
      <div id="q-feedback-slot"></div>
      <div class="q-footer">
        <span class="q-tag">${q.source}</span>
        <button class="btn btn-primary hidden" id="btn-next">Question suivante →</button>
      </div>
    `;

    const optsEl = el("#q-options");
    q.options.forEach((opt, i) => {
      const b = document.createElement("button");
      b.className = "q-opt";
      b.textContent = opt;
      b.addEventListener("click", () => pickAnswer(i, b));
      optsEl.appendChild(b);
    });

    const nextBtn = el("#btn-next");
    nextBtn.addEventListener("click", () => {
      quizState.index++;
      quizState.answered = false;
      renderQuizCard();
    });

    quizState.answered = false;
  }

  function pickAnswer(i, btn) {
    if (quizState.answered) return;
    quizState.answered = true;
    const q = quizState.queue[quizState.index];
    const optBtns = els(".q-opt");
    optBtns.forEach((b, bi) => {
      b.disabled = true;
      if (bi === q.answer) b.classList.add("correct");
      else if (bi === i) b.classList.add("incorrect");
    });
    const ok = i === q.answer;
    if (ok) quizState.correct++;
    else quizState.missed.push(q);

    const fb = el("#q-feedback-slot");
    fb.innerHTML = `
      <div class="q-feedback">
        <strong>${ok ? "✓ Exact." : "✗ Non."}</strong> ${q.explain}
        <span class="source">Source : ${q.source}</span>
      </div>
    `;
    el("#btn-next").classList.remove("hidden");
    el("#btn-next").focus();
    el("#quiz-score").textContent = `Score : ${quizState.correct}`;
  }

  function renderQuizResults() {
    const card = el("#quiz-card");
    const total = quizState.queue.length;
    const score = quizState.correct;
    const pct = Math.round((score / total) * 100);

    // Update store
    store.quizDone += 1;
    if (pct > store.quizBest) store.quizBest = pct;
    store.quizHistory.push({ date: new Date().toISOString(), score, total, pct });
    store.quizHistory = store.quizHistory.slice(-20);
    saveStore(store);

    let msg = "";
    if (pct >= 90) msg = "Prêt pour le jury. Garde la main en refaisant le quiz tous les 2 jours.";
    else if (pct >= 70) msg = "Solide. Concentre-toi sur les questions ratées — elles sont listées ci-dessous.";
    else if (pct >= 50) msg = "Base correcte. Relis le dossier de préparation et recommence demain.";
    else msg = "À retravailler. Relis oral-avec-pres.md, fais les flashcards, puis recommence.";

    card.innerHTML = `
      <div class="results">
        <h2>QCM terminé</h2>
        <div class="score">${score}<small>/${total}</small></div>
        <div class="msg">${pct} % · ${msg}</div>
        ${quizState.missed.length ? `
          <div class="results-breakdown">
            <h4>Questions à retravailler</h4>
            ${quizState.missed.map(m => `
              <div class="miss">
                <strong>${m.category}</strong> — ${m.prompt}<br>
                <span style="color: var(--gris)">Réponse juste : ${m.options[m.answer]}</span>
              </div>
            `).join("")}
          </div>
        ` : ""}
        <div class="results-actions">
          <button class="btn btn-primary" id="btn-quiz-again">Recommencer</button>
          ${quizState.missed.length ? `<button class="btn btn-ghost" id="btn-quiz-missed">Refaire uniquement les ratées</button>` : ""}
          <button class="btn btn-ghost" id="btn-quiz-home">Retour à l'accueil</button>
        </div>
      </div>
    `;
    el("#btn-quiz-again").addEventListener("click", startQuiz);
    const missedBtn = el("#btn-quiz-missed");
    if (missedBtn) missedBtn.addEventListener("click", () => {
      quizState = {
        queue: quizState.missed.map(shuffleOptions),
        index: 0,
        correct: 0,
        answered: false,
        missed: [],
      };
      renderQuizCard();
    });
    el("#btn-quiz-home").addEventListener("click", goHome);
  }

  // ---------- Flashcards mode ----------

  let flashState = null;

  function startFlash() {
    flashState = {
      queue: shuffle(FLASHCARDS.map((c, i) => ({ ...c, _idx: i }))),
      index: 0,
      flipped: false,
    };
    show("flash");
    renderFlashCard();
  }

  function renderFlashCard() {
    const { queue, index, flipped } = flashState;
    if (index >= queue.length) return renderFlashEnd();

    const c = queue[index];
    el("#flash-counter").textContent = `Carte ${index + 1} / ${queue.length}`;
    el("#flash-mastered").textContent = `Maîtrisées : ${store.flashMastered.length} / ${FLASHCARDS.length}`;

    const card = el("#flash-card");
    card.classList.toggle("flipped", flipped);
    if (!flipped) {
      card.innerHTML = `
        <div class="flash-front">${c.front}</div>
        <div class="flash-hint">Clique ou appuie sur Espace pour révéler</div>
      `;
    } else {
      const isMastered = store.flashMastered.includes(c._idx);
      card.innerHTML = `
        <div class="flash-front" style="font-size:14px;color:var(--gris);margin-bottom:10px;text-transform:uppercase;letter-spacing:0.08em;">${c.front}</div>
        <div class="flash-back">${escapeHtml(c.back)}</div>
        ${c.example ? `<div class="flash-example">${escapeHtml(c.example)}</div>` : ""}
        ${isMastered ? `<div class="flash-hint" style="color:var(--accent-vert);margin-top:14px;">Déjà marquée comme maîtrisée</div>` : ""}
      `;
    }

    const actions = el("#flash-actions");
    if (!flipped) {
      actions.innerHTML = `
        <button class="btn btn-ghost" id="flash-flip">Afficher la réponse</button>
      `;
      el("#flash-flip").addEventListener("click", flipFlash);
    } else {
      const isMastered = store.flashMastered.includes(c._idx);
      actions.innerHTML = `
        <button class="btn btn-danger" id="flash-again">À revoir</button>
        <button class="btn btn-warning" id="flash-hesitant">Hésitant</button>
        <button class="btn btn-success" id="flash-master">${isMastered ? "Confirmée" : "Maîtrisée"}</button>
      `;
      el("#flash-again").addEventListener("click", () => rateFlash("again"));
      el("#flash-hesitant").addEventListener("click", () => rateFlash("hesitant"));
      el("#flash-master").addEventListener("click", () => rateFlash("master"));
    }
  }

  function flipFlash() {
    flashState.flipped = true;
    store.flashSeen += 1;
    saveStore(store);
    renderFlashCard();
  }

  function rateFlash(rating) {
    const c = flashState.queue[flashState.index];
    const idx = c._idx;
    if (rating === "master") {
      if (!store.flashMastered.includes(idx)) store.flashMastered.push(idx);
    } else if (rating === "again") {
      // Keep a backlog: re-insert later in queue
      store.flashMastered = store.flashMastered.filter(i => i !== idx);
      flashState.queue.push(c);
    } else if (rating === "hesitant") {
      flashState.queue.push(c);
    }
    saveStore(store);
    flashState.index++;
    flashState.flipped = false;
    renderFlashCard();
  }

  function renderFlashEnd() {
    el("#flash-card").classList.remove("flipped");
    el("#flash-card").innerHTML = `
      <div class="results">
        <h2>Flashcards terminées</h2>
        <div class="score">${store.flashMastered.length}<small>/${FLASHCARDS.length}</small></div>
        <div class="msg">maîtrisées au total. Les cartes marquées « À revoir » ou « Hésitant » ont été rajoutées en fin de pile cette session.</div>
        <div class="results-actions">
          <button class="btn btn-primary" id="btn-flash-again">Recommencer</button>
          <button class="btn btn-ghost" id="btn-flash-home">Retour à l'accueil</button>
        </div>
      </div>
    `;
    el("#flash-actions").innerHTML = "";
    el("#btn-flash-again").addEventListener("click", startFlash);
    el("#btn-flash-home").addEventListener("click", goHome);
  }

  // ---------- Jury mode ----------

  let juryState = null;

  function startJury() {
    juryState = {
      current: null,
      timerId: null,
      elapsed: 0,
      revealed: false,
    };
    show("jury");
    pickJuryQuestion();
  }

  function pickJuryQuestion() {
    stopJuryTimer();
    // prefer unseen questions
    const unseen = JURY_QUESTIONS.map((q, i) => i).filter(i => !store.jurySeen.includes(i));
    const pool = unseen.length ? unseen : JURY_QUESTIONS.map((_, i) => i);
    const idx = pool[Math.floor(Math.random() * pool.length)];
    const q = JURY_QUESTIONS[idx];
    juryState.current = { ...q, _idx: idx };
    juryState.elapsed = 0;
    juryState.revealed = false;
    renderJury();
  }

  function renderJury() {
    const q = juryState.current;
    const card = el("#jury-card");

    if (!juryState.revealed) {
      card.innerHTML = `
        <span class="jury-category">${q.category}</span>
        <div class="jury-question">${escapeHtml(q.question)}</div>
        <p class="jury-prompt">Réponds à voix haute. Un bon oral se fait avant tout avec la bouche, pas les yeux.</p>
        <div class="jury-timer">
          <div class="timer-display" id="jury-timer-display">01:30</div>
        </div>
        <div class="jury-actions">
          <button class="btn btn-primary" id="jury-start">Démarrer le chrono</button>
          <button class="btn btn-ghost" id="jury-reveal">Montrer la réponse modèle</button>
          <button class="btn btn-ghost" id="jury-skip">Autre question</button>
        </div>
      `;
      el("#jury-start").addEventListener("click", startJuryTimer);
      el("#jury-reveal").addEventListener("click", revealJury);
      el("#jury-skip").addEventListener("click", pickJuryQuestion);
    } else {
      // mark as seen
      if (!store.jurySeen.includes(q._idx)) {
        store.jurySeen.push(q._idx);
        saveStore(store);
      }
      card.innerHTML = `
        <span class="jury-category">${q.category}</span>
        <div class="jury-question">${escapeHtml(q.question)}</div>
        <div class="jury-model">
          <h4>Réponse modèle</h4>
          ${q.model.map(p => `<p>${escapeHtml(p)}</p>`).join("")}
          <div class="jury-keyphrase">« ${escapeHtml(q.keyphrase)} »</div>
        </div>
        <div class="jury-actions">
          <button class="btn btn-primary" id="jury-next">Autre question</button>
          <button class="btn btn-ghost" id="jury-home">Retour à l'accueil</button>
        </div>
      `;
      el("#jury-next").addEventListener("click", pickJuryQuestion);
      el("#jury-home").addEventListener("click", goHome);
    }
  }

  function startJuryTimer() {
    stopJuryTimer();
    juryState.elapsed = 0;
    const display = el("#jury-timer-display");
    const btn = el("#jury-start");
    if (btn) {
      btn.textContent = "Chrono en cours…";
      btn.disabled = true;
    }
    juryState.timerId = setInterval(() => {
      juryState.elapsed += 1;
      const remaining = 90 - juryState.elapsed;
      const d = el("#jury-timer-display");
      if (!d) {
        stopJuryTimer();
        return;
      }
      if (remaining <= 0) {
        d.textContent = "00:00";
        d.classList.add("danger");
        stopJuryTimer();
        return;
      }
      d.textContent = formatTime(remaining);
      d.classList.toggle("warning", remaining <= 30 && remaining > 10);
      d.classList.toggle("danger", remaining <= 10);
    }, 1000);
  }

  function stopJuryTimer() {
    if (juryState && juryState.timerId) {
      clearInterval(juryState.timerId);
      juryState.timerId = null;
    }
  }

  function revealJury() {
    stopJuryTimer();
    juryState.revealed = true;
    renderJury();
  }

  // ---------- Rehearse mode ----------

  let rehearseState = null;

  function startRehearse() {
    rehearseState = {
      index: 0,
      startedAt: null,
      slideStartedAt: null,
      timerId: null,
      totalElapsed: 0,
      slideElapsed: 0,
      slideTimes: [],
    };
    show("rehearse");
    renderRehearseSlide();
  }

  function renderRehearseSlide() {
    const s = REHEARSE_SLIDES[rehearseState.index];
    el("#rehearse-slide-counter").textContent = `Slide ${s.num} / ${REHEARSE_SLIDES.length}`;
    el("#rehearse-target").textContent = `Cible : 10:00`;

    const card = el("#rehearse-card");
    card.innerHTML = `
      <div class="rehearse-slide-title">Slide ${s.num} — ${escapeHtml(s.title)}</div>
      <div class="rehearse-slide-heading">${escapeHtml(s.heading)}</div>
      <div class="rehearse-slide-sub">${escapeHtml(s.subtitle)}</div>
      <ul class="rehearse-bullets">
        ${s.bullets.map(b => `<li>${escapeHtml(b)}</li>`).join("")}
      </ul>
      <div class="rehearse-keyphrase">« ${escapeHtml(s.keyphrase)} »</div>
      <div class="rehearse-notes">
        <h5>Prompter</h5>
        ${escapeHtml(s.notes)}
      </div>
      <div class="rehearse-actions">
        <div>
          Cible de cette slide : <span class="rehearse-timing">${formatTime(s.targetSec)}</span>
          · temps sur cette slide : <span id="rehearse-slide-time" class="rehearse-timing">00:00</span>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${rehearseState.index === 0 && !rehearseState.startedAt
            ? `<button class="btn btn-primary" id="rehearse-start">Démarrer le chrono</button>`
            : ""}
          ${rehearseState.startedAt
            ? `<button class="btn btn-ghost" id="rehearse-prev" ${rehearseState.index === 0 ? "disabled" : ""}>← slide précédente</button>
               <button class="btn btn-primary" id="rehearse-next">${rehearseState.index === REHEARSE_SLIDES.length - 1 ? "Terminer ⏹" : "slide suivante →"}</button>`
            : ""}
          <button class="btn btn-ghost" id="rehearse-reset">Réinitialiser</button>
        </div>
      </div>
    `;

    const startBtn = el("#rehearse-start");
    if (startBtn) startBtn.addEventListener("click", beginRehearse);
    const prevBtn = el("#rehearse-prev");
    if (prevBtn) prevBtn.addEventListener("click", prevRehearse);
    const nextBtn = el("#rehearse-next");
    if (nextBtn) nextBtn.addEventListener("click", nextRehearse);
    el("#rehearse-reset").addEventListener("click", startRehearse);

    updateRehearseSlideTiming();
  }

  function beginRehearse() {
    rehearseState.startedAt = Date.now();
    rehearseState.slideStartedAt = Date.now();
    startRehearseTimer();
    renderRehearseSlide();
  }

  function startRehearseTimer() {
    if (rehearseState.timerId) return;
    rehearseState.timerId = setInterval(tickRehearse, 1000);
  }

  function stopRehearseTimer() {
    if (rehearseState && rehearseState.timerId) {
      clearInterval(rehearseState.timerId);
      rehearseState.timerId = null;
    }
  }

  function tickRehearse() {
    if (!rehearseState.startedAt) return;
    rehearseState.totalElapsed = Math.floor((Date.now() - rehearseState.startedAt) / 1000);
    rehearseState.slideElapsed = Math.floor((Date.now() - rehearseState.slideStartedAt) / 1000);
    const tEl = el("#rehearse-timer");
    if (tEl) tEl.textContent = formatTime(rehearseState.totalElapsed);
    const targetOver = rehearseState.totalElapsed > 600;
    if (tEl) tEl.style.color = targetOver ? "var(--accent-rouge)" : "";
    updateRehearseSlideTiming();
  }

  function updateRehearseSlideTiming() {
    const slide = REHEARSE_SLIDES[rehearseState.index];
    const disp = el("#rehearse-slide-time");
    if (!disp) return;
    const t = rehearseState.slideElapsed || 0;
    disp.textContent = formatTime(t);
    disp.classList.remove("over", "under");
    if (t > slide.targetSec + 15) disp.classList.add("over");
    else if (t > 0 && t < slide.targetSec - 15) disp.classList.add("under");
  }

  function nextRehearse() {
    rehearseState.slideTimes.push({
      slide: REHEARSE_SLIDES[rehearseState.index].num,
      seconds: rehearseState.slideElapsed,
    });
    if (rehearseState.index >= REHEARSE_SLIDES.length - 1) {
      finishRehearse();
      return;
    }
    rehearseState.index++;
    rehearseState.slideStartedAt = Date.now();
    rehearseState.slideElapsed = 0;
    renderRehearseSlide();
  }

  function prevRehearse() {
    if (rehearseState.index === 0) return;
    rehearseState.index--;
    rehearseState.slideStartedAt = Date.now();
    rehearseState.slideElapsed = 0;
    renderRehearseSlide();
  }

  function finishRehearse() {
    stopRehearseTimer();
    const total = rehearseState.totalElapsed;
    store.rehearseHistory.push({ date: new Date().toISOString(), seconds: total });
    store.rehearseHistory = store.rehearseHistory.slice(-20);
    saveStore(store);

    let verdict = "";
    if (total < 8 * 60) verdict = "Trop court. Ajoute un exemple ou développe la slide 3 (liquid biopsy) et la slide 4 (opportunity cost).";
    else if (total > 11 * 60) verdict = "Trop long. Enlève des mots. Sois plus sec sur la slide 3 et 4. La slide 7 doit rester brève.";
    else verdict = "Bien calibré. Entre 8 et 11 minutes tu es dans la bonne fenêtre.";

    const card = el("#rehearse-card");
    card.innerHTML = `
      <div class="results">
        <h2>Présentation terminée</h2>
        <div class="score">${formatTime(total)}</div>
        <div class="msg">${verdict}</div>
        <div class="results-breakdown">
          <h4>Temps par slide</h4>
          ${rehearseState.slideTimes.map(st => {
            const slide = REHEARSE_SLIDES.find(s => s.num === st.slide);
            const diff = st.seconds - slide.targetSec;
            const color = Math.abs(diff) <= 15 ? "var(--accent-vert)" : "var(--accent-rouge)";
            return `<div class="miss" style="border-left-color:${color};">
              <strong>Slide ${st.slide}</strong> — ${slide.title}<br>
              <span style="color:var(--gris)">Temps : ${formatTime(st.seconds)} · cible : ${formatTime(slide.targetSec)} · écart : ${diff >= 0 ? "+" : ""}${diff}s</span>
            </div>`;
          }).join("")}
        </div>
        <div class="results-actions">
          <button class="btn btn-primary" id="btn-rehearse-again">Recommencer</button>
          <button class="btn btn-ghost" id="btn-rehearse-home">Retour à l'accueil</button>
        </div>
      </div>
    `;
    el("#btn-rehearse-again").addEventListener("click", startRehearse);
    el("#btn-rehearse-home").addEventListener("click", goHome);
  }

  // ---------- Nav & wiring ----------

  function goHome() {
    stopJuryTimer();
    stopRehearseTimer();
    renderHome();
    show("home");
  }

  function setupNav() {
    els(".mode-card").forEach(c => {
      c.addEventListener("click", () => {
        const m = c.dataset.mode;
        if (m === "quiz") startQuiz();
        else if (m === "flash") startFlash();
        else if (m === "jury") startJury();
        else if (m === "rehearse") startRehearse();
      });
    });
    els('[data-nav="home"]').forEach(b => b.addEventListener("click", goHome));
    el("#btn-reset").addEventListener("click", () => {
      if (confirm("Réinitialiser toute la progression (scores, cartes maîtrisées, historique) ?")) {
        store = defaultStore();
        saveStore(store);
        renderHome();
      }
    });

    // Flashcards: keyboard shortcuts
    document.addEventListener("keydown", e => {
      if (el("#view-flash").classList.contains("hidden")) return;
      if (!flashState || flashState.index >= flashState.queue.length) return;
      if (e.code === "Space" && !flashState.flipped) {
        e.preventDefault();
        flipFlash();
      } else if (flashState.flipped) {
        if (e.key === "1") rateFlash("again");
        else if (e.key === "2") rateFlash("hesitant");
        else if (e.key === "3") rateFlash("master");
      }
    });

    // Flash card click to flip
    el("#flash-card").addEventListener("click", () => {
      if (!flashState) return;
      if (flashState.index >= flashState.queue.length) return;
      if (!flashState.flipped) flipFlash();
    });

    // Global ESC returns to home when not already there
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && el("#view-home").classList.contains("hidden")) {
        goHome();
      }
    });
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // ---------- Boot ----------

  function openFromHash() {
    const h = (location.hash || "").replace("#", "").toLowerCase();
    if (h === "quiz") startQuiz();
    else if (h === "flash") startFlash();
    else if (h === "jury") startJury();
    else if (h === "rehearse") startRehearse();
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderHome();
    setupNav();
    openFromHash();
  });

  window.addEventListener("hashchange", openFromHash);
})();
