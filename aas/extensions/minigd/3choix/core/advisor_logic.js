// Logique et recommandations des conseillers pour 3 Choix (extensions/minigd/3choix/core/advisor_logic.js)
(function () {
  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function scoreChoiceForAdvisor(advisor, choice, stateValues, resources) {
    const eff = (choice && choice.effects) || {};
    const focus = advisor.focusResource || "balanced";
    const bias = advisor.bias || "pragmatic";
    let score = 0;
    let deathRisk = false;

    for (const r of resources) {
      const cur = Number(stateValues[r.id] !== undefined ? stateValues[r.id] : 50);
      const d = Number(eff[r.id] || 0);
      const next = cur + d;

      if (next <= 0 || next >= 100) {
        score -= 1000;
        deathRisk = true;
      } else if (next <= 14 || next >= 86) {
        score -= 60;
      }

      if (focus === r.id) {
        if (cur > 78 && d > 0) score -= d * 1.4;
        else if (cur < 22 && d < 0) score += d * 2.0;
        else score += d * 2.2;
      } else if (focus === "balanced") {
        const distBefore = Math.abs(50 - cur);
        const distAfter = Math.abs(50 - clamp(next, 0, 100));
        score += (distBefore - distAfter) * 1.6;
      } else {
        score += d * 0.45;
      }
    }

    const unlockCount = Array.isArray(choice.unlocks) ? choice.unlocks.length : 0;
    const blockCount = Array.isArray(choice.blocks) ? choice.blocks.length : 0;

    if (bias === "mystic") score += unlockCount * 8;
    if (bias === "hawk") score += (Number(eff.armee || 0) > 0 ? 10 : 0);
    if (bias === "populist") score += (Number(eff.peuple || 0) > 0 ? 10 : 0);
    if (bias === "pragmatic") score += (Number(eff.tresor || 0) > 0 ? 10 : 0);
    if (bias === "chaotic") {
      score += unlockCount * 6 + blockCount * 4;
      if (choice.mood === "mystic" || choice.mood === "positive") score += 4;
    }

    return { score, deathRisk };
  }

  function formatImpactPills(choice, resources) {
    const eff = (choice && choice.effects) || {};
    const list = [];
    for (const r of resources) {
      const d = Number(eff[r.id] || 0);
      if (d === 0) continue;
      const arrow = d > 0 ? (d >= 15 ? "↑↑" : "↑") : (d <= -15 ? "↓↓" : "↓");
      list.push({
        id: r.id,
        icon: r.icon,
        name: r.name,
        delta: d,
        arrow,
        color: d > 0 ? "#4ade80" : "#f87171",
      });
    }
    return list;
  }

  function buildFallbackQuote(advisor, recommendedChoice, choiceIdx, resources, deathWarning) {
    const letter = ["A", "B", "C"][choiceIdx] || "A";
    const eff = recommendedChoice.effects || {};
    const focusRes = resources.find((r) => r.id === advisor.focusResource);

    if (deathWarning) {
      return `Alerte ! Plusieurs options risquent de condamner l'Abri. La voie ${letter} (« ${recommendedChoice.label} ») reste la moins risquée.`;
    }
    if (advisor.bias === "chaotic") {
      return `Mon instinct de ferrailleur penche pour la voie ${letter} : « ${recommendedChoice.label} ». Quitte à survivre, autant improviser !`;
    }
    if (focusRes) {
      const d = Number(eff[focusRes.id] || 0);
      if (d > 0) {
        return `Pour préserver ${focusRes.icon} ${focusRes.name}, je recommande clairement l'option ${letter} (« ${recommendedChoice.label} »).`;
      }
      if (d < 0) {
        return `Même si ${focusRes.icon} ${focusRes.name} en souffre un peu, l'option ${letter} (« ${recommendedChoice.label} ») protège la survie de l'Abri.`;
      }
    }
    return `Tout bien pesé, l'option ${letter} (« ${recommendedChoice.label} ») me paraît le choix le plus lucide.`;
  }

  function evaluateAdvisor(advisor, question, stateValues, resources) {
    const choices = Array.isArray(question && question.choices) ? question.choices : [];
    let bestIdx = 0;
    let bestScore = -Infinity;
    let anyDeathRisk = false;

    choices.forEach((c, idx) => {
      const res = scoreChoiceForAdvisor(advisor, c, stateValues, resources);
      if (res.deathRisk) anyDeathRisk = true;
      if (res.score > bestScore) {
        bestScore = res.score;
        bestIdx = idx;
      }
    });

    const recChoice = choices[bestIdx] || choices[0] || { id: "a", label: "Choix A", effects: {} };
    const customQuote = question && question.advice && question.advice[advisor.id];
    const quote = (customQuote && String(customQuote).trim())
      ? String(customQuote).trim()
      : buildFallbackQuote(advisor, recChoice, bestIdx, resources, anyDeathRisk);

    const impacts = formatImpactPills(recChoice, resources);
    const hasBranch = (Array.isArray(recChoice.unlocks) && recChoice.unlocks.length > 0)
      || (Array.isArray(recChoice.blocks) && recChoice.blocks.length > 0);

    return {
      advisor,
      recommendedIndex: bestIdx,
      recommendedLetter: ["A", "B", "C"][bestIdx] || "A",
      recommendedChoice: recChoice,
      quote,
      impacts,
      anyDeathRisk,
      hasBranch,
    };
  }

  window.TroisChoixAdvisors = {
    evaluateAdvisor,
    formatImpactPills,
  };
})();
